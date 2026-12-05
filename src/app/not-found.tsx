import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, textAlign: 'center' }}>
      <h1 style={{ margin: 0 }}>Page not found</h1>
      <p className="muted" style={{ margin: 0 }}>The link may be wrong or the page has moved.</p>
      <Link href="/open">Open a Scanova project</Link>
    </div>
  );
}
