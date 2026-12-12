// There's no public home page. src/proxy.ts sends "/" to the login page for guests
// and to the dashboard for signed-in users, so this never shows.
export default function Home() {
  return null;
}
