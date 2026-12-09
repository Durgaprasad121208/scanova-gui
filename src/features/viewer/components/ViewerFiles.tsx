'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { App, Button, Grid, Input, Segmented, Skeleton, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { Download, Lock, Search } from 'lucide-react';
import FileTypeBadge from '@/components/common/FileTypeBadge';
import Logo from '@/components/common/Logo';
import { ApiError, errorMessage } from '@/lib/api';
import { fileGroup, formatBytes } from '@/lib/format';
import { clearViewerToken, getViewerSession } from '@/lib/session';
import { colors } from '@/providers/theme/themeConfig';
import { useViewerSession } from '../hooks/useViewerSession';
import { viewerService } from '../services/viewerService';
import type { ViewerFile } from '../types/viewer.types';

type Filter = 'all' | 'documents' | 'drawings' | 'media';

function useCountdown(slug: string) {
  const [left, setLeft] = useState('');
  useEffect(() => {
    const tick = () => {
      const s = getViewerSession(slug);
      if (!s) return setLeft('');
      const ms = new Date(s.expiresAt).getTime() - Date.now();
      const h = Math.floor(ms / 3_600_000);
      const m = Math.floor((ms % 3_600_000) / 60_000);
      setLeft(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    };
    tick();
    const t = setInterval(tick, 30_000);
    return () => clearInterval(t);
  }, [slug]);
  return left;
}

export function ViewerFiles() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { message } = App.useApp();
  const screens = Grid.useBreakpoint();
  const { token, project } = useViewerSession(slug);
  const [files, setFiles] = useState<ViewerFile[] | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const countdown = useCountdown(slug);

  useEffect(() => {
    if (!token) return;
    viewerService
      .files(slug, token)
      .then(setFiles)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          clearViewerToken(slug);
          router.replace(`/s/${slug}`);
        } else {
          message.error(errorMessage(e));
          setFiles([]);
        }
      });
  }, [slug, token, router, message]);

  const visible = useMemo(
    () =>
      (files ?? []).filter(
        (f) =>
          f.name.toLowerCase().includes(query.toLowerCase()) &&
          (filter === 'all' || fileGroup(f.name, f.contentType) === filter),
      ),
    [files, query, filter],
  );

  const lock = async () => {
    if (token) await viewerService.lock(slug, token).catch(() => undefined);
    clearViewerToken(slug);
    router.replace(`/s/${slug}`);
  };

  if (!token || files === null) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: colors.bg }}>
        <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px clamp(14px, 3vw, 28px)', background: colors.graphite }}>
          <Skeleton.Input active size="small" style={{ width: 120, background: colors.graphite2 }} />
          <Skeleton.Button active size="small" style={{ width: 96, background: colors.graphite2 }} />
        </header>
        <main style={{ flex: 1, width: '100%', maxWidth: 1180, margin: '0 auto', padding: '16px clamp(14px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Skeleton active title={{ width: 220 }} paragraph={{ rows: 1, width: 160 }} />
          <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
            <Skeleton active paragraph={{ rows: 5 }} />
          </div>
        </main>
      </div>
    );
  }

  const totalBytes = files.reduce((s, f) => s + f.sizeBytes, 0);
  const downloadButton = (f: ViewerFile, label?: string) => (
    <a href={viewerService.contentUrl(slug, f.id, token, true)} aria-label={`Download ${f.name}`}>
      <Button icon={<Download size={16} />} style={label ? { background: colors.limeTint, color: colors.limeDeep, border: 0 } : undefined}>
        {label}
      </Button>
    </a>
  );

  const columns: TableColumnsType<ViewerFile> = [
    {
      title: 'Name',
      key: 'name',
      render: (_, f) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <FileTypeBadge name={f.name} />
          <Link href={`/s/${slug}/files/${f.id}`} style={{ color: colors.graphite, fontWeight: 500 }}>
            {f.name}
          </Link>
        </div>
      ),
    },
    { title: 'Size', key: 'size', render: (_, f) => <span className="muted">{formatBytes(f.sizeBytes)}</span> },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, f) => (
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
          <Link href={`/s/${slug}/files/${f.id}`}>
            <Button>Preview</Button>
          </Link>
          {downloadButton(f, 'Download')}
        </div>
      ),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: colors.bg }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px clamp(14px, 3vw, 28px)', background: colors.graphite }}>
        <Logo dark />
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {countdown && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '4px 10px', borderRadius: 999, background: colors.graphite2, color: '#BEF264', fontSize: 12, fontWeight: 600 }}>
              Unlocked · auto-locks in {countdown}
            </span>
          )}
          <Button ghost size="small" icon={<Lock size={14} />} onClick={lock}>
            Lock now
          </Button>
        </div>
      </header>

      <main style={{ flex: 1, width: '100%', maxWidth: 1180, margin: '0 auto', padding: '16px clamp(14px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
          <div>
            <h1 style={{ margin: 0, fontSize: 'clamp(18px, 2.5vw, 24px)', fontWeight: 600 }}>{project?.name ?? 'Project files'}</h1>
            <p className="muted" style={{ margin: '2px 0 0', fontSize: 12 }}>
              {files.length} files · {formatBytes(totalBytes)}
              {project ? ` · shared by ${project.sharedBy}` : ''}
            </p>
          </div>
          <a href={viewerService.downloadAllUrl(slug, token)}>
            <Button type="primary" icon={<Download size={15} color={colors.lime} />}>
              Download all · ZIP
            </Button>
          </a>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
          <Input
            prefix={<Search size={16} color={colors.muted} />}
            placeholder="Search files"
            aria-label="Search files"
            allowClear
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 380, flex: '1 1 240px' }}
          />
          <Segmented<Filter>
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: 'All' },
              { value: 'documents', label: 'Documents' },
              { value: 'drawings', label: 'Drawings' },
              { value: 'media', label: 'Media' },
            ]}
          />
        </div>

        {screens.md ? (
          <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 16, overflow: 'hidden' }}>
            <Table<ViewerFile> rowKey="id" columns={columns} dataSource={visible} pagination={false} locale={{ emptyText: 'No files match' }} />
          </div>
        ) : (
          <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 18 }}>
            {visible.length === 0 && <div className="muted" style={{ padding: 20 }}>No files match</div>}
            {visible.map((f) => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: '1px solid #F1F1F3' }}>
                <FileTypeBadge name={f.name} size={44} />
                <Link href={`/s/${slug}/files/${f.id}`} style={{ flex: 1, minWidth: 0, color: colors.graphite }}>
                  <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{f.name}</div>
                  <div className="muted" style={{ fontSize: 12 }}>{formatBytes(f.sizeBytes)}</div>
                </Link>
                {downloadButton(f)}
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export default ViewerFiles;
