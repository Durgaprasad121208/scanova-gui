import { ScanLine } from 'lucide-react';
import { colors } from '@/providers/theme/themeConfig';

export default function Logo({ dark = false, size = 32 }: { dark?: boolean; size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: 9,
          background: colors.lime,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ScanLine size={size * 0.56} color={colors.graphite} strokeWidth={2.2} aria-hidden />
      </div>
      <span className="display" style={{ fontWeight: 700, fontSize: 19, color: dark ? '#fff' : colors.graphite }}>
        Scanova
      </span>
    </div>
  );
}
