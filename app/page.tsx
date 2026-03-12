import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] items-center justify-center">
      <main className="text-center max-w-2xl px-4">
        <h1 className="text-5xl font-bold tracking-tight">Moodle Layer</h1>
        <p className="mt-4 text-xl text-gray-600 dark:text-gray-400">
          No student left behind because of language.
        </p>
        <p className="mt-2 text-gray-500 dark:text-gray-400">
          Collaboratively annotate course PDFs with text and audio explanations,
          and translate them across languages in real time.
        </p>
        <Link
          href="/auth"
          className="mt-8 inline-block rounded-lg bg-black px-6 py-3 text-white font-medium hover:bg-gray-800 transition-colors"
        >
          Get Started
        </Link>
      </main>
    </div>
  );
}
