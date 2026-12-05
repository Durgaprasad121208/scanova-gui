import type { ProjectStatus, ScannerStatus } from '@/types';

const STYLES = {
  live: { label: 'Scanner live', bg: '#E3F5EC', fg: '#0F6B43' },
  paused: { label: 'Scanner paused', bg: '#F4F4F5', fg: '#52525B' },
  encrypted: { label: 'Encrypted', bg: '#ECFCCB', fg: '#3F6212' },
  draft: { label: 'Draft', bg: '#FFF1D6', fg: '#7A4A00' },
};

export function projectState(status: ProjectStatus, scanner: ScannerStatus | null) {
  if (status === 'DRAFT') return 'draft' as const;
  if (scanner === 'LIVE') return 'live' as const;
  if (scanner === 'PAUSED') return 'paused' as const;
  return 'encrypted' as const;
}

export default function StatusPill({ state, label }: { state: keyof typeof STYLES; label?: string }) {
  const s = STYLES[state];
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '4px 10px',
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        background: s.bg,
        color: s.fg,
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ width: 6, height: 6, borderRadius: 3, background: s.fg }} />
      {label ?? s.label}
    </span>
  );
}
