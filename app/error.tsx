"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main className="wrap inner">
      <h1>Something went wrong</h1>
      <button className="btn" onClick={reset}>
        Try again
      </button>
    </main>
  );
}
