// A small database for working on this computer, so `npm run dev` needs no Supabase keys.
// It answers the requests the Supabase client sends and keeps everything in data/local-db.json (git-ignored).
// Only lib/server/supabase.ts uses it, and only on a dev server without keys. Delete the file to start over.
// It knows just the filters repo.ts uses, and throws on any other so a new one gets noticed.
import { randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Row = Record<string, unknown>;
type Tables = Record<string, Row[]>;

const g = globalThis as unknown as { __cmLocalDb?: Tables };
const folder = () => join(/* turbopackIgnore: true */ process.cwd(), "data");
const file = () => join(folder(), "local-db.json");

const uuid = () => randomUUID();
const now = () => new Date().toISOString();

// Column defaults and unique columns, as in supabase/schema.sql.
const DEFAULTS: Record<string, Row> = {
  users: { creator_id: null, created_at: now },
  creators: { user_id: null, listed: false, country: "Romania", photo: null },
  campaigns: { creator_ids: [], created_at: now, revenue: null, demo: false },
  offers: { note: "", created_at: now, answered_at: null, seen_by_creator: false, seen_by_business: true, post: null, demo: false },
  brief_submissions: { id: uuid, created_at: now },
  ticket_orders: { user_id: null, created_at: now },
  verified_artists: { spotify_listeners: 0, fee: 400, bio: "", created_at: now },
  scout_applications: { id: uuid, scout_notes: [], counter_note: null, created_at: now },
  slot_sponsorships: { id: uuid, perk_code: "", created_at: now },
  opener_votes: { id: uuid, created_at: now },
  verification_requests: { status: "pending", created_at: now, reviewed_at: null },
};
const UNIQUE: Record<string, string[][]> = {
  app_meta: [["key"]],
  users: [["id"], ["username"]],
  sessions: [["token_hash"]],
  verified_artists: [["user_id"]],
  scout_applications: [["id"], ["user_id", "event_id"]],
  slot_sponsorships: [["id"], ["event_id"]],
  opener_votes: [["id"], ["ticket_id"]],
};
const NOT_FILTERS = new Set(["select", "order", "on_conflict", "columns"]);

function tables(): Tables {
  if (g.__cmLocalDb) return g.__cmLocalDb;
  let saved: Tables = {};
  try {
    saved = JSON.parse(readFileSync(file(), "utf8")) as Tables;
  } catch (err) {
    // No file yet is normal. A broken one is not: say so instead of quietly replacing it.
    if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("data/local-db.json can't be read. Delete it to start over.");
  }
  return (g.__cmLocalDb = saved);
}

function save(db: Tables) {
  mkdirSync(folder(), { recursive: true });
  // Written next to it first, so stopping the server halfway never leaves half a file.
  writeFileSync(`${file()}.tmp`, JSON.stringify(db));
  renameSync(`${file()}.tmp`, file());
}

/** One filter in the form the client sends it: "eq.5", "not.is.null", "in.(a,b)". */
function matches(value: unknown, filter: string): boolean {
  if (filter.startsWith("not.")) return !matches(value, filter.slice(4));
  const dot = filter.indexOf(".");
  const op = filter.slice(0, dot);
  const wanted = filter.slice(dot + 1);
  if (op === "is") return wanted === "null" ? value == null : String(value) === wanted;
  if (!["eq", "neq", "lt", "in"].includes(op)) {
    throw new Error(`The local database doesn't know the filter "${op}". Add it in src/lib/server/local-db.ts.`);
  }
  if (value == null) return false;
  const text = String(value);
  if (op === "eq") return text === wanted;
  if (op === "neq") return text !== wanted;
  if (op === "lt") return text < wanted;
  // What's left is "in".
  const list = [...wanted.slice(1, -1).matchAll(/"((?:[^"\\]|\\.)*)"|([^,]+)/g)].map((m) => m[1]?.replace(/\\(.)/g, "$1") ?? m[2]);
  return list.includes(text);
}

const reply = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  new Response(body === null ? null : JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...headers } });

/** Stands in for fetch() in the Supabase client. */
export async function localFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const request = new Request(input, init);
  const url = new URL(request.url);
  const body = request.method === "POST" || request.method === "PATCH" ? ((await request.json()) as Row | Row[]) : null;
  // From here on nothing waits, so two requests never mix.
  const db = tables();
  const table = url.pathname.split("/").pop()!;
  const rows = (db[table] ??= []);
  const prefer = request.headers.get("prefer") ?? "";
  const filters = [...url.searchParams].filter(([key]) => !NOT_FILTERS.has(key));
  const hit = (row: Row) => filters.every(([column, filter]) => matches(row[column], filter));

  const answer = (found: Row[], status = 200) => {
    const range = { "Content-Range": `0-${found.length}/${found.length}` };
    if (request.method === "HEAD") return reply(status, null, range);
    if ((request.headers.get("accept") ?? "").includes("vnd.pgrst.object")) {
      if (found.length !== 1) {
        return reply(406, { code: "PGRST116", message: "JSON object requested, multiple (or no) rows returned", details: `The result contains ${found.length} rows` });
      }
      return reply(status, found[0], range);
    }
    return reply(status, found, range);
  };

  if (request.method === "GET" || request.method === "HEAD") {
    const found = rows.filter(hit);
    const [column, direction] = (url.searchParams.get("order") ?? "").split(".");
    if (column) {
      const sign = direction === "desc" ? -1 : 1;
      found.sort((a, b) => sign * String(a[column]).localeCompare(String(b[column])));
    }
    return answer(found);
  }

  if (request.method === "POST") {
    const unique = UNIQUE[table] ?? [["id"]];
    const target = url.searchParams.get("on_conflict")?.split(",");
    const same = (a: Row, b: Row, columns: string[]) => columns.every((c) => b[c] != null && a[c] === b[c]);
    const next = [...rows];
    const out: Row[] = [];
    for (const item of [body ?? []].flat()) {
      const at = target ? next.findIndex((row) => same(row, item, target)) : -1;
      if (at >= 0 && prefer.includes("ignore-duplicates")) continue;
      if (at >= 0 && prefer.includes("merge-duplicates")) {
        next[at] = { ...next[at], ...item };
        out.push(next[at]);
        continue;
      }
      if (next.some((row) => unique.some((columns) => same(row, item, columns)))) {
        return reply(409, { code: "23505", message: `duplicate key value in ${table}` });
      }
      const defaults = Object.entries(DEFAULTS[table] ?? {}).map(([key, value]) => [key, typeof value === "function" ? value() : value]);
      const row = { ...Object.fromEntries(defaults), ...item };
      next.push(row);
      out.push(row);
    }
    db[table] = next;
    save(db);
    return answer(prefer.includes("return=representation") ? out : [], 201);
  }

  if (request.method === "PATCH") {
    const changed: Row[] = [];
    db[table] = rows.map((row) => {
      if (!hit(row)) return row;
      const updated = { ...row, ...(body as Row) };
      changed.push(updated);
      return updated;
    });
    if (changed.length > 0) save(db);
    return answer(changed);
  }

  if (request.method === "DELETE") {
    db[table] = rows.filter((row) => !hit(row));
    if (db[table].length !== rows.length) save(db);
    return answer([]);
  }
  throw new Error(`The local database doesn't support ${request.method}.`);
}
