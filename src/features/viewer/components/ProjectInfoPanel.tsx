import { ShieldCheck } from 'lucide-react';
import Logo from '@/components/common/Logo';
import { formatBytes, timeAgo } from '@/lib/format';
import { colors } from '@/providers/theme/themeConfig';
import type { ViewerProject } from '../types/viewer.types';

/** Dark panel with the project's public details (left side on desktop, top on phones). */
export function ProjectInfoPanel({ project }: { project: ViewerProject }) {
  const stats = [
    { value: project.fileCount, label: 'Files' },
    { value: formatBytes(project.totalBytes), label: 'Total size' },
    { value: project.fileTypes, label: 'File types' },
  ];
  return (
    <section className="viewer-info">
      <Logo dark />
      <div style={{ margin: 'auto 0', display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 540 }}>
        <span
          style={{
            alignSelf: 'flex-start',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 12px',
            borderRadius: 999,
            background: colors.graphite2,
            color: '#BEF264',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          <ShieldCheck size={14} /> AES-256 encrypted
        </span>
        <h1 style={{ margin: 0, fontSize: 'clamp(26px, 4vw, 44px)', lineHeight: 1.1, fontWeight: 600 }}>{project.name}</h1>
        {project.description && (
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: '#D4D4D8' }}>{project.description}</p>
        )}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 10, marginTop: 4 }}>
          {stats.map((s) => (
            <div key={s.label} style={{ padding: 14, borderRadius: 14, background: colors.graphite2 }}>
              <div className="display" style={{ fontSize: 22, fontWeight: 600 }}>{s.value}</div>
              <div style={{ fontSize: 12, color: '#A1A1AA', marginTop: 2 }}>{s.label}</div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 4 }}>
          <div
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              background: colors.lime,
              color: colors.graphite,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 700,
            }}
          >
            {project.sharedBy.charAt(0).toUpperCase()}
          </div>
          <div style={{ fontSize: 14 }}>
            <div style={{ fontWeight: 600 }}>Shared by {project.sharedBy}</div>
            <div style={{ color: '#A1A1AA', fontSize: 13 }}>Updated {timeAgo(project.updatedAt)}</div>
          </div>
        </div>
      </div>
      <div style={{ fontSize: 13, color: '#A1A1AA' }}>Secured by Scanova</div>
    </section>
  );
}

export default ProjectInfoPanel;
