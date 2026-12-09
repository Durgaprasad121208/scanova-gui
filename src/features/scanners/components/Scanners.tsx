'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Button, Segmented, Skeleton, Tooltip } from 'antd';
import { QRCodeSVG } from 'qrcode.react';
import { Copy, ExternalLink, Pause, Play, Plus } from 'lucide-react';
import StatCard from '@/components/common/StatCard';
import StatusPill from '@/components/common/StatusPill';
import { errorMessage } from '@/lib/api';
import { getShareUrl, timeAgo } from '@/lib/format';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { scannerService } from '../services/scannerService';
import type { Scanner } from '../types/scanner.types';

type Filter = 'all' | 'live' | 'paused';

export function Scanners() {
  const [scanners, setScanners] = useState<Scanner[] | null>(null);
  const [filter, setFilter] = useState<Filter>('all');

  const load = async () => {
    try {
      setScanners(await scannerService.list());
    } catch (e) {
      notify.error(errorMessage(e));
      setScanners([]);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stats = useMemo(() => {
    const list = scanners ?? [];
    return {
      total: list.length,
      live: list.filter((s) => s.status === 'LIVE').length,
      paused: list.filter((s) => s.status === 'PAUSED').length,
      scans: list.reduce((sum, s) => sum + s.scans, 0),
    };
  }, [scanners]);

  const toggle = async (s: Scanner) => {
    try {
      const updated = await scannerService.update(s.projectId, { status: s.status === 'LIVE' ? 'PAUSED' : 'LIVE' });
      setScanners((list) => (list ?? []).map((x) => (x.id === updated.id ? updated : x)));
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const copy = async (s: Scanner) => {
    await navigator.clipboard.writeText(getShareUrl(s.slug));
    notify.success('Link copied');
  };

  const visible = (scanners ?? []).filter((s) => filter === 'all' || s.status === filter.toUpperCase());

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Scanners</h1>
          <p className="page-subtitle">Every QR scanner you’ve generated, across all projects.</p>
        </div>
        <Link href="/projects">
          <Button type="primary" icon={<Plus size={15} color={colors.lime} />}>
            Generate for a project
          </Button>
        </Link>
      </div>

      <div className="stat-grid">
        <StatCard label="Scanners" value={stats.total} loading={scanners === null} />
        <StatCard label="Live" value={stats.live} loading={scanners === null} />
        <StatCard label="Paused" value={stats.paused} loading={scanners === null} />
        <StatCard label="Total scans" value={stats.scans} loading={scanners === null} />
      </div>

      <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
        <Segmented<Filter>
          size="small"
          value={filter}
          onChange={setFilter}
          style={{ alignSelf: 'flex-start' }}
          options={[
            { value: 'all', label: `All · ${stats.total}` },
            { value: 'live', label: `Live · ${stats.live}` },
            { value: 'paused', label: `Paused · ${stats.paused}` },
          ]}
        />
      </div>

      {scanners === null ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {[1, 2, 3].map((k) => (
            <div
              key={k}
              style={{
                background: '#fff',
                border: `1px solid ${colors.border}`,
                borderRadius: 12,
                padding: 14,
              }}
            >
              <Skeleton active avatar={{ shape: 'square', size: 68 }} paragraph={{ rows: 2 }} />
            </div>
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="muted" style={{ padding: 28, textAlign: 'center', background: '#fff', borderRadius: 12 }}>
          No scanners yet. Encrypt a project, then generate its scanner.
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
          {visible.map((s) => (
            <article
              key={s.id}
              style={{
                background: '#fff',
                border: `1px solid ${colors.border}`,
                borderRadius: 12,
                padding: 12,
                display: 'flex',
                gap: 12,
                alignItems: 'flex-start',
              }}
            >
              <Link
                href={`/projects/${s.projectId}/scanner`}
                aria-label={`Open scanner for ${s.projectName}`}
                style={{
                  width: 88,
                  height: 88,
                  flexShrink: 0,
                  borderRadius: 12,
                  background: colors.bg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  opacity: s.status === 'LIVE' ? 1 : 0.45,
                }}
              >
                <QRCodeSVG value={getShareUrl(s.slug)} size={68} fgColor={s.color} bgColor="transparent" />
              </Link>
              <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                <Link
                  href={`/projects/${s.projectId}/scanner`}
                  style={{ color: colors.graphite, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                >
                  {s.projectName}
                </Link>
                <span>
                  <StatusPill state={s.status === 'LIVE' ? 'live' : 'paused'} label={s.status === 'LIVE' ? 'Live' : 'Paused'} />
                </span>
                <span className="muted" style={{ fontSize: 13 }}>
                  {s.scans} scans · last {s.lastScannedAt ? timeAgo(s.lastScannedAt) : 'never'}
                </span>
                <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                  <Tooltip title="Copy link">
                    <Button size="small" aria-label="Copy link" icon={<Copy size={14} />} onClick={() => copy(s)} />
                  </Tooltip>
                  <Tooltip title="Open as viewer">
                    <a href={getShareUrl(s.slug)} target="_blank" rel="noreferrer">
                      <Button size="small" aria-label="Open as viewer" icon={<ExternalLink size={14} />} />
                    </a>
                  </Tooltip>
                  <Button
                    size="small"
                    icon={s.status === 'LIVE' ? <Pause size={14} /> : <Play size={14} />}
                    onClick={() => toggle(s)}
                  >
                    {s.status === 'LIVE' ? 'Pause' : 'Resume'}
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default Scanners;
