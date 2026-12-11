// Placeholder home screen — replace with the real app.
// Build mobile-first: style for phones by default, add sm:/md:/lg: for bigger screens.
export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 p-6">
      <header className="pt-8">
        <p className="text-sm font-medium text-neutral-500">Hackathon Dec 26</p>
        <h1 className="text-3xl font-bold tracking-tight">Project name</h1>
      </header>

      <section className="rounded-2xl border border-neutral-200 p-5 dark:border-neutral-800">
        <h2 className="font-semibold">Get started</h2>
        <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
          Edit <code className="font-mono">src/app/page.tsx</code>. Open{" "}
          <a href="/preview" className="underline">
            /preview
          </a>{" "}
          to see this page in phone frames.
        </p>
      </section>

      <button className="mt-auto rounded-xl bg-black py-3 font-medium text-white dark:bg-white dark:text-black">
        Primary action
      </button>
    </main>
  );
}
