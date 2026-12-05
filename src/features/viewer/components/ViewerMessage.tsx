import Link from 'next/link';
import { AlertCircle } from 'lucide-react';
import Logo from '@/components/common/Logo';

/** Full-page message for invalid or paused codes. */
export function ViewerMessage({ title, text }: { title: string; text: string }) {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: 24, textAlign: 'center' }}>
      <Logo />
      <AlertCircle size={40} color="#B42318" aria-hidden />
      <h1 style={{ margin: 0, fontSize: 24 }}>{title}</h1>
      <p className="muted" style={{ margin: 0, maxWidth: 420 }}>{text}</p>
      <Link href="/open">Open a different project</Link>
    </div>
  );
}

export default ViewerMessage;
