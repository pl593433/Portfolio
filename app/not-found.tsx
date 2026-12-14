import Link from "next/link";
export default function Missing() {
  return (
    <main className="wrap inner">
      <div className="mono">Σ / 404</div>
      <h1>Page not found</h1>
      <Link href="/">Return to Vedant’s portfolio ↗</Link>
    </main>
  );
}
