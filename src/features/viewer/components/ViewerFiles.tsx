'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button, Grid, Input, Modal, Segmented, Skeleton, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { ArrowLeft, ChevronRight, Download, Folder, Home, Lock, Search } from 'lucide-react';
import FileTypeBadge from '@/components/common/FileTypeBadge';
import Logo from '@/components/common/Logo';
import { ApiError, errorMessage } from '@/lib/api';
import { fileGroup, formatBytes } from '@/lib/format';
import { clearViewerToken } from '@/lib/session';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { useViewerSession } from '../hooks/useViewerSession';
import { viewerService } from '../services/viewerService';
import type { ViewerFile } from '../types/viewer.types';
import { ViewerMessage } from './ViewerMessage';

type Filter = 'all' | 'documents' | 'drawings' | 'media';

type ExplorerRow =
  | { kind: 'folder'; id: string; name: string; fullPath: string; itemCount: number }
  | { kind: 'file'; id: string; file: ViewerFile; folderPath: string };

export function ViewerFiles() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const screens = Grid.useBreakpoint();
  const { token, project } = useViewerSession(slug);
  const [files, setFiles] = useState<ViewerFile[] | null>(null);
  const [backendFolders, setBackendFolders] = useState<string[]>([]);
  const [lockedFolders, setLockedFolders] = useState<Record<string, boolean>>({});
  const [unlockedFolders, setUnlockedFolders] = useState<Record<string, boolean>>({});
  const [unlockingFolder, setUnlockingFolder] = useState<string | null>(null);
  const [folderPassword, setFolderPassword] = useState('');
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [currentPath, setCurrentPath] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');

  useEffect(() => {
    if (!token) return;
    Promise.all([viewerService.files(slug, token), viewerService.folders(slug, token)])
      .then(([fileList, folderData]) => {
        setPaused(false);
        setFiles(fileList);
        setBackendFolders(folderData.folders ?? []);
        const locked: Record<string, boolean> = {};
        (folderData.lockedFolders ?? []).forEach((p) => {
          locked[p.replace(/^\/+|\/+$/g, '')] = true;
        });
        setLockedFolders(locked);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          clearViewerToken(slug);
          router.replace(`/s/${slug}`);
        } else if (e instanceof ApiError && e.code === 'SCANNER_PAUSED') {
          setPaused(true);
        } else {
          notify.error(errorMessage(e));
          setFiles([]);
        }
      });
  }, [slug, token, router]);

  const normalizedFiles = useMemo(
    () =>
      (files ?? []).map((f) => ({
        ...f,
        resolvedFolder: (f.folderPath ?? '').replace(/^\/+|\/+$/g, ''),
      })),
    [files],
  );

  const allFolders = useMemo(() => {
    const set = new Set<string>(
      backendFolders.map((f) => f.replace(/^\/+|\/+$/g, '')).filter(Boolean),
    );
    normalizedFiles.forEach((f) => {
      if (f.resolvedFolder) {
        const parts = f.resolvedFolder.split('/');
        parts.forEach((_, idx) => set.add(parts.slice(0, idx + 1).join('/')));
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [backendFolders, normalizedFiles]);

  const hasFolders = allFolders.length > 0;
  const isSearchingOrFiltering = query.trim().length > 0 || filter !== 'all';

  const isFolderLocked = (folderPath: string) => {
    if (!folderPath) return false;
    const parts = folderPath.split('/');
    for (let i = 1; i <= parts.length; i++) {
      const ancestor = parts.slice(0, i).join('/');
      if (lockedFolders[ancestor] && !unlockedFolders[ancestor]) {
        return true;
      }
    }
    return false;
  };

  const rows = useMemo<ExplorerRow[]>(() => {
    if (isSearchingOrFiltering) {
      const q = query.trim().toLowerCase();
      return normalizedFiles
        .filter(
          (f) =>
            !isFolderLocked(f.resolvedFolder) &&
            (!q || f.name.toLowerCase().includes(q) || f.resolvedFolder.toLowerCase().includes(q)) &&
            (filter === 'all' || fileGroup(f.name, f.contentType) === filter),
        )
        .map((f) => ({ kind: 'file', id: f.id, file: f, folderPath: f.resolvedFolder }));
    }

    const prefix = currentPath ? `${currentPath}/` : '';
    const folderRows: ExplorerRow[] = [];
    allFolders.forEach((folder) => {
      if (!folder.startsWith(prefix)) return;
      const rest = folder.slice(prefix.length);
      if (!rest || rest.includes('/')) return;
      const itemCount = normalizedFiles.filter(
        (f) => f.resolvedFolder === folder || f.resolvedFolder.startsWith(`${folder}/`),
      ).length;
      folderRows.push({
        kind: 'folder',
        id: `folder:${folder}`,
        name: rest,
        fullPath: folder,
        itemCount,
      });
    });

    const fileRows: ExplorerRow[] = isFolderLocked(currentPath)
      ? []
      : normalizedFiles
          .filter((f) => f.resolvedFolder === currentPath)
          .map((f) => ({ kind: 'file', id: f.id, file: f, folderPath: f.resolvedFolder }));

    return [...folderRows, ...fileRows];
  }, [isSearchingOrFiltering, normalizedFiles, query, filter, currentPath, allFolders, lockedFolders, unlockedFolders]);

  const breadcrumbs = useMemo(() => (currentPath ? currentPath.split('/') : []), [currentPath]);

  const openFolder = (fullPath: string) => {
    if (lockedFolders[fullPath] && !unlockedFolders[fullPath]) {
      setFolderPassword('');
      setUnlockingFolder(fullPath);
      return;
    }
    setCurrentPath(fullPath);
  };

  const handleUnlockFolder = async () => {
    if (!unlockingFolder || !folderPassword.trim() || !token) return;
    setUnlockBusy(true);
    try {
      await viewerService.unlockFolder(slug, token, unlockingFolder, folderPassword.trim());
      setUnlockedFolders((prev) => ({ ...prev, [unlockingFolder]: true }));
      const target = unlockingFolder;
      setUnlockingFolder(null);
      setFolderPassword('');
      setCurrentPath(target);
    } catch (e) {
      notify.error(errorMessage(e, 'Incorrect folder password'));
    } finally {
      setUnlockBusy(false);
    }
  };

  if (paused) {
    return (
      <ViewerMessage
        title="This project is paused"
        text="The owner has paused this code for now. Ask them when it will be available again."
      />
    );
  }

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
      <Button icon={<Download size={15} />} style={label ? { background: colors.limeTint, color: colors.limeDeep, border: 0 } : undefined}>
        {label}
      </Button>
    </a>
  );

  const columns: TableColumnsType<ExplorerRow> = [
    {
      title: 'Name',
      key: 'name',
      render: (_, row) =>
        row.kind === 'folder' ? (
          <button
            type="button"
            onClick={() => openFolder(row.fullPath)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              background: 'none',
              border: 0,
              padding: 0,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            <span
              style={{
                width: 34,
                height: 34,
                borderRadius: 8,
                background: '#FEF3C7',
                color: '#B45309',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Folder size={17} />
            </span>
            <span style={{ color: colors.graphite, fontWeight: 600 }}>{row.name}</span>
            {lockedFolders[row.fullPath] && !unlockedFolders[row.fullPath] && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 3,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: colors.limeTint,
                  color: colors.limeDeep,
                  fontSize: 11,
                  fontWeight: 600,
                }}
              >
                <Lock size={10} /> Protected
              </span>
            )}
          </button>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FileTypeBadge name={row.file.name} />
            <div style={{ minWidth: 0 }}>
              <Link href={`/s/${slug}/files/${row.file.id}`} style={{ color: colors.graphite, fontWeight: 500 }}>
                {row.file.name}
              </Link>
              {isSearchingOrFiltering && row.folderPath && (
                <div className="muted" style={{ fontSize: 11 }}>
                  {row.folderPath}
                </div>
              )}
            </div>
          </div>
        ),
    },
    {
      title: 'Size',
      key: 'size',
      render: (_, row) =>
        row.kind === 'folder' ? (
          <span className="muted">
            {row.itemCount} {row.itemCount === 1 ? 'file' : 'files'}
          </span>
        ) : (
          <span className="muted">{formatBytes(row.file.sizeBytes)}</span>
        ),
    },
    {
      title: 'Actions',
      key: 'actions',
      align: 'right',
      render: (_, row) =>
        row.kind === 'folder' ? (
          <Button size="small" onClick={() => openFolder(row.fullPath)}>
            {lockedFolders[row.fullPath] && !unlockedFolders[row.fullPath] ? 'Unlock' : 'Open'}
          </Button>
        ) : (
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <Link href={`/s/${slug}/files/${row.file.id}`}>
              <Button>Preview</Button>
            </Link>
            {downloadButton(row.file, 'Download')}
          </div>
        ),
    },
  ];

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: colors.bg }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '10px clamp(14px, 3vw, 28px)', background: colors.graphite }}>
        <Logo dark />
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

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
          <Input
            type="search"
            name="viewer-file-search"
            autoComplete="off"
            readOnly
            onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
            prefix={<Search size={15} color={colors.muted} />}
            placeholder="Search files"
            aria-label="Search files"
            allowClear
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 340, flex: '1 1 220px' }}
          />
          <Segmented<Filter>
            size="small"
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

        {hasFolders && !isSearchingOrFiltering && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            {currentPath && (
              <Button
                size="small"
                type="text"
                icon={<ArrowLeft size={14} />}
                aria-label="Go up one folder"
                onClick={() => {
                  const parts = currentPath.split('/');
                  parts.pop();
                  setCurrentPath(parts.join('/'));
                }}
              />
            )}
            <button
              type="button"
              onClick={() => setCurrentPath('')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                background: 'none',
                border: 0,
                cursor: 'pointer',
                padding: '2px 6px',
                borderRadius: 6,
                fontSize: 13,
                fontWeight: currentPath === '' ? 600 : 500,
                color: currentPath === '' ? colors.graphite : colors.muted,
              }}
            >
              <Home size={14} />
              All files
            </button>
            {breadcrumbs.map((segment, idx) => {
              const target = breadcrumbs.slice(0, idx + 1).join('/');
              const isLast = idx === breadcrumbs.length - 1;
              return (
                <span key={target} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <ChevronRight size={13} color={colors.muted} />
                  <button
                    type="button"
                    onClick={() => setCurrentPath(target)}
                    style={{
                      background: 'none',
                      border: 0,
                      cursor: 'pointer',
                      padding: '2px 6px',
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: isLast ? 600 : 500,
                      color: isLast ? colors.graphite : colors.muted,
                    }}
                  >
                    {segment}
                  </button>
                </span>
              );
            })}
          </div>
        )}

        {screens.md ? (
          <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <Table<ExplorerRow> rowKey="id" columns={columns} dataSource={rows} pagination={false} locale={{ emptyText: 'No files match' }} />
          </div>
        ) : (
          <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 14 }}>
            {rows.length === 0 && <div className="muted" style={{ padding: 16 }}>No files match</div>}
            {rows.map((row) =>
              row.kind === 'folder' ? (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => openFolder(row.fullPath)}
                  style={{
                    width: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    border: 0,
                    borderBottom: '1px solid #F1F1F3',
                    background: 'transparent',
                    cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 10,
                      background: '#FEF3C7',
                      color: '#B45309',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Folder size={18} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 600, color: colors.graphite }}>{row.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {row.itemCount} {row.itemCount === 1 ? 'file' : 'files'}
                    </div>
                  </div>
                  <ChevronRight size={16} color={colors.muted} />
                </button>
              ) : (
                <div key={row.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', borderBottom: '1px solid #F1F1F3' }}>
                  <FileTypeBadge name={row.file.name} size={38} />
                  <Link href={`/s/${slug}/files/${row.file.id}`} style={{ flex: 1, minWidth: 0, color: colors.graphite }}>
                    <div style={{ fontSize: 14, fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{row.file.name}</div>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {formatBytes(row.file.sizeBytes)}
                      {isSearchingOrFiltering && row.folderPath ? ` · ${row.folderPath}` : ''}
                    </div>
                  </Link>
                  {downloadButton(row.file)}
                </div>
              ),
            )}
          </div>
        )}
      </main>

      <Modal
        open={!!unlockingFolder}
        title={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Lock size={16} color={colors.limeDark} />
            Unlock folder
          </span>
        }
        okText="Unlock"
        confirmLoading={unlockBusy}
        okButtonProps={{ disabled: !folderPassword.trim() }}
        onOk={handleUnlockFolder}
        onCancel={() => {
          setFolderPassword('');
          setUnlockingFolder(null);
        }}
        width={380}
        destroyOnHidden
      >
        <p className="muted" style={{ marginTop: 4, marginBottom: 12, fontSize: 13 }}>
          Enter the password for <strong>{unlockingFolder?.split('/').pop()}</strong> to view its files.
        </p>
        <Input.Password
          autoFocus
          placeholder="Enter folder password"
          value={folderPassword}
          onChange={(e) => setFolderPassword(e.target.value)}
          onPressEnter={handleUnlockFolder}
        />
      </Modal>
    </div>
  );
}

export default ViewerFiles;
