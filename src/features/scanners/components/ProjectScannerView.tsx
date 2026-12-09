'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { App, Breadcrumb, Button, Checkbox, Input, Skeleton } from 'antd';
import { QRCodeCanvas, QRCodeSVG } from 'qrcode.react';
import { Copy, Pause, Play, RefreshCw, ScanLine } from 'lucide-react';
import StatusPill from '@/components/common/StatusPill';
import { ChangePasswordModal, projectService } from '@/features/projects';
import type { ProjectDetail, ScanEvent, ScanResult } from '@/features/projects';
import { errorMessage } from '@/lib/api';
import { formatDate, getShareUrl, timeAgo } from '@/lib/format';
import { downloadDataUrl, framedPng, lockBadge, printPng, safeFileName } from '@/lib/qr';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { scannerService } from '../services/scannerService';
import type { Scanner } from '../types/scanner.types';

const SWATCHES = [
  { color: '#18181B', label: 'Graphite' },
  { color: '#4D7C0F', label: 'Lime' },
  { color: '#0F6B43', label: 'Green' },
  { color: '#6B21A8', label: 'Plum' },
];

const RESULT_LABEL: Record<ScanResult, { text: string; ok: boolean }> = {
  OPENED: { text: 'Opened', ok: true },
  UNLOCKED: { text: 'Unlocked', ok: true },
  DOWNLOADED: { text: 'Downloaded', ok: true },
  WRONG_PASSWORD: { text: 'Wrong password', ok: false },
  RATE_LIMITED: { text: 'Blocked: too many tries', ok: false },
};

export function ProjectScannerView() {
  const { id } = useParams<{ id: string }>();
  const { modal } = App.useApp();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [scanner, setScanner] = useState<Scanner | null>(null);
  const [events, setEvents] = useState<ScanEvent[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [withLock, setWithLock] = useState(true);
  const [withFrame, setWithFrame] = useState(true);
  const [pwOpen, setPwOpen] = useState(false);
  const canvasWrap = useRef<HTMLDivElement>(null);
  const svgWrap = useRef<HTMLDivElement>(null);

  const load = useCallback(async () => {
    try {
      const [p, s, ev] = await Promise.all([
        projectService.get(id),
        scannerService.getOrCreate(id),
        projectService.scanEvents(id, 8),
      ]);
      setProject(p);
      setScanner(s);
      setEvents(ev);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (error) {
    return (
      <div style={{ padding: 40, textAlign: 'center' }}>
        <p>{error}</p>
        <Link href={`/projects/${id}`}>Back to project</Link>
      </div>
    );
  }
  if (!project || !scanner) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Skeleton.Input active size="small" style={{ width: 220 }} />
        <Skeleton active title={{ width: 260 }} paragraph={{ rows: 1 }} />
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ flex: '1 1 340px', maxWidth: 420, background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 14, padding: 18 }}>
            <Skeleton.Node active style={{ width: '100%', height: 240 }} />
          </div>
          <div style={{ flex: '999 1 380px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
              <Skeleton active paragraph={{ rows: 2 }} />
            </div>
            <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
              <Skeleton active paragraph={{ rows: 3 }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  const live = scanner.status === 'LIVE';
  const shareUrl = getShareUrl(scanner.slug);
  const imageSettings = withLock
    ? { src: lockBadge(scanner.color), height: 48, width: 48, excavate: true }
    : undefined;
  const fileBase = safeFileName(project.name);

  const pngDataUrl = () => {
    const canvas = canvasWrap.current?.querySelector('canvas');
    if (!canvas) return null;
    return withFrame ? framedPng(canvas, scanner.color, project.name) : canvas.toDataURL('image/png');
  };

  const downloadPng = () => {
    const url = pngDataUrl();
    if (url) downloadDataUrl(url, `${fileBase}-scanner.png`);
  };

  const downloadSvg = () => {
    const svg = svgWrap.current?.querySelector('svg');
    if (!svg) return;
    const xml = new XMLSerializer().serializeToString(svg);
    downloadDataUrl(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`, `${fileBase}-scanner.svg`);
  };

  const update = async (changes: { status?: 'LIVE' | 'PAUSED'; color?: string }) => {
    try {
      setScanner(await scannerService.update(project.id, changes));
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const regenerate = () =>
    modal.confirm({
      title: 'Regenerate scanner?',
      content: 'A new code and link are created. The old printed or shared code will stop working.',
      okText: 'Regenerate',
      onOk: async () => {
        try {
          setScanner(await scannerService.regenerate(project.id));
          notify.success('New scanner generated');
        } catch (e) {
          notify.error(errorMessage(e));
        }
      },
    });

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    notify.success('Link copied');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Breadcrumb
        items={[
          { title: <Link href="/projects">Projects</Link> },
          { title: <Link href={`/projects/${project.id}`}>{project.name}</Link> },
          { title: 'Scanner' },
        ]}
      />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">{live ? 'Your scanner is ready' : 'Scanner paused'}</h1>
          <p className="page-subtitle">
            Project encrypted with AES-256 · anyone who scans this code will be asked for the password.
          </p>
        </div>
        <StatusPill state={live ? 'live' : 'paused'} />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <section
          style={{
            flex: '1 1 300px',
            width: '100%',
            maxWidth: 420,
            background: '#fff',
            border: `1px solid ${colors.border}`,
            borderRadius: 14,
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div
            ref={svgWrap}
            className="qr-svg-wrap"
            style={{
              width: '100%',
              padding: withFrame ? 18 : 0,
              borderRadius: 16,
              background: withFrame ? scanner.color : 'transparent',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 14,
              opacity: live ? 1 : 0.5,
            }}
          >
            <div style={{ background: '#fff', padding: 12, borderRadius: 12, maxWidth: '100%' }}>
              <QRCodeSVG
                value={shareUrl}
                size={240}
                level="H"
                fgColor={scanner.color}
                imageSettings={imageSettings}
                title={`Scanner for ${project.name}`}
              />
            </div>
            {withFrame && (
              <div className="display" style={{ color: '#fff', fontWeight: 600, fontSize: 20, textAlign: 'center', wordBreak: 'break-word' }}>
                {project.name}
              </div>
            )}
          </div>
          {/* High-resolution copy used for PNG / print export */}
          <div ref={canvasWrap} style={{ display: 'none' }} aria-hidden>
            <QRCodeCanvas value={shareUrl} size={1024} level="H" fgColor={scanner.color} marginSize={0}
              imageSettings={withLock ? { src: lockBadge(scanner.color), height: 186, width: 186, excavate: true } : undefined} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, width: '100%' }}>
            <Button type="primary" onClick={downloadPng}>PNG</Button>
            <Button onClick={downloadSvg}>SVG</Button>
            <Button onClick={() => { const url = pngDataUrl(); if (url) printPng(url, project.name); }}>Print PDF</Button>
          </div>
          <div style={{ display: 'flex', gap: 10, width: '100%', padding: '12px 14px', borderRadius: 10, background: colors.bg, fontSize: 13, lineHeight: 1.5 }}>
            <ScanLine size={18} color={colors.limeDark} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>Works with the phone camera, Google Lens or any QR scanner app — viewers don’t need to install anything.</span>
          </div>
        </section>

        <div style={{ flex: '999 1 320px', width: '100%', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <section style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 14 }}>Share link</h2>
            <div style={{ display: 'flex', gap: 8 }}>
              <Input readOnly value={shareUrl} aria-label="Share link" />
              <Button icon={<Copy size={15} />} onClick={copyLink}>Copy</Button>
            </div>
            <div className="muted" style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 12 }}>
              <span>Encrypted <strong style={{ color: colors.graphite }}>{formatDate(project.encryptedAt)}</strong></span>
              <span>Files <strong style={{ color: colors.graphite }}>{project.files.length}</strong></span>
              <span>Opens in <strong style={{ color: colors.graphite }}>any mobile or desktop browser</strong></span>
            </div>
          </section>

          <section style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h2 style={{ margin: 0, fontSize: 14 }}>Scanner style</h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'center' }}>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <span className="muted" style={{ fontSize: 13 }}>Colour</span>
                {SWATCHES.map((s) => (
                  <button
                    key={s.color}
                    type="button"
                    aria-label={s.label}
                    aria-pressed={scanner.color === s.color}
                    onClick={() => update({ color: s.color })}
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: 16,
                      background: s.color,
                      cursor: 'pointer',
                      border: scanner.color === s.color ? '3px solid #fff' : 0,
                      boxShadow: scanner.color === s.color ? `0 0 0 2px ${s.color}` : 'none',
                    }}
                  />
                ))}
              </div>
              <Checkbox checked={withLock} onChange={(e) => setWithLock(e.target.checked)}>Lock icon in centre</Checkbox>
              <Checkbox checked={withFrame} onChange={(e) => setWithFrame(e.target.checked)}>Caption frame</Checkbox>
            </div>
          </section>

          <section style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16, overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <h2 style={{ margin: 0, fontSize: 14 }}>Recent scans</h2>
              <Link href="/scanners" style={{ fontSize: 12, fontWeight: 500 }}>All scanners</Link>
            </div>
            <div style={{ height: 185, overflowY: 'auto', paddingRight: 4 }}>
              {events.length === 0 && (
                <div className="muted" style={{ paddingTop: 10, borderTop: '1px solid #F1F1F3' }}>No scans yet.</div>
              )}
              {events.map((ev) => {
                const r = RESULT_LABEL[ev.result];
                const color = r.ok ? colors.success : colors.danger;
                return (
                  <div key={ev.id} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '8px 0', borderTop: '1px solid #F1F1F3', fontSize: 13 }}>
                    <span style={{ width: 8, height: 8, borderRadius: 4, background: color, flexShrink: 0 }} />
                    <span style={{ flex: '1 1 140px', minWidth: 0 }}>{ev.device ?? 'Unknown device'}</span>
                    <span style={{ color, fontWeight: 500 }}>
                      {r.text}{ev.detail ? ` · ${ev.detail}` : ''}
                    </span>
                    <span className="muted" style={{ marginLeft: 'auto', fontSize: 12 }}>{timeAgo(ev.createdAt)}</span>
                  </div>
                );
              })}
            </div>
          </section>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            <Button onClick={() => setPwOpen(true)}>Change password</Button>
            <Button icon={<RefreshCw size={16} />} onClick={regenerate}>Regenerate scanner</Button>
            {live ? (
              <Button danger icon={<Pause size={16} />} onClick={() => update({ status: 'PAUSED' })}>Pause scanner</Button>
            ) : (
              <Button icon={<Play size={16} />} onClick={() => update({ status: 'LIVE' })}>Resume scanner</Button>
            )}
          </div>
        </div>
      </div>
      <ChangePasswordModal projectId={project.id} open={pwOpen} onClose={() => setPwOpen(false)} />
    </div>
  );
}

export default ProjectScannerView;
