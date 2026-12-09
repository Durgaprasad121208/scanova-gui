'use client';

import { useMemo, useRef, useState } from 'react';
import { Button, Dropdown, Input, Modal, Popconfirm, Select, Tooltip, Upload } from 'antd';
import type { UploadFile } from 'antd';
import {
  ArrowLeft,
  ChevronRight,
  Folder,
  FolderPlus,
  Home,
  Lock,
  MoreHorizontal,
  Search,
  Trash2,
  Upload as UploadIcon,
} from 'lucide-react';
import FileTypeBadge from '@/components/common/FileTypeBadge';
import { ApiError, errorMessage } from '@/lib/api';
import { formatBytes, timeAgo } from '@/lib/format';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { projectService } from '../services/projectService';
import type { ProjectFile } from '../types/project.types';
import { FolderEncryptModal } from './Modals/FolderEncryptModal';
import { NewFolderModal } from './Modals/NewFolderModal';

interface Props {
  projectId: string;
  files: ProjectFile[];
  folders?: string[];
  protectedFolders?: string[];
  totalBytes: number;
  encrypted: boolean;
  canUpload: boolean;
  uploadPassword: string | null;
  onRequestPassword: () => void;
  onPasswordInvalid: () => void;
  onRefresh: () => void;
  onDeleteFile: (fileId: string) => Promise<void>;
}

export function FileExplorer({
  projectId,
  files,
  folders = [],
  protectedFolders = [],
  totalBytes,
  encrypted,
  uploadPassword,
  onRequestPassword,
  onPasswordInvalid,
  onRefresh,
  onDeleteFile,
}: Props) {
  const [currentPath, setCurrentPath] = useState('');
  const [query, setQuery] = useState('');
  const [uploads, setUploads] = useState<UploadFile[]>([]);
  const [newFolderOpen, setNewFolderOpen] = useState(false);
  const [encryptFolderPath, setEncryptFolderPath] = useState<string | null>(null);
  const [movingFile, setMovingFile] = useState<ProjectFile | null>(null);
  const [moveTarget, setMoveTarget] = useState('');
  const [busyMove, setBusyMove] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const encryptedFolders = useMemo(() => {
    const map: Record<string, boolean> = {};
    protectedFolders.forEach((p) => {
      map[p.replace(/^\/+|\/+$/g, '')] = true;
    });
    return map;
  }, [protectedFolders]);

  // Resolve folder path for each file from backend
  const resolvedFiles = useMemo(
    () =>
      files.map((f) => ({
        ...f,
        resolvedFolder: (f.folderPath ?? '').replace(/^\/+|\/+$/g, ''),
      })),
    [files],
  );

  // All unique folder paths (from backend folders + file folderPaths)
  const allFolders = useMemo(() => {
    const set = new Set<string>(folders.map((f) => f.replace(/^\/+|\/+$/g, '')).filter(Boolean));
    resolvedFiles.forEach((f) => {
      if (f.resolvedFolder) {
        const parts = f.resolvedFolder.split('/');
        parts.forEach((_, idx) => set.add(parts.slice(0, idx + 1).join('/')));
      }
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [folders, resolvedFiles]);

  // Direct child folders of currentPath
  const childFolders = useMemo(() => {
    const prefix = currentPath ? `${currentPath}/` : '';
    const map = new Map<string, { name: string; fullPath: string; itemCount: number }>();

    allFolders.forEach((folder) => {
      if (!folder.startsWith(prefix)) return;
      const rest = folder.slice(prefix.length);
      if (!rest || rest.includes('/')) return;
      const itemCount =
        resolvedFiles.filter((f) => f.resolvedFolder === folder || f.resolvedFolder.startsWith(`${folder}/`)).length +
        allFolders.filter((sub) => sub.startsWith(`${folder}/`)).length;
      map.set(folder, { name: rest, fullPath: folder, itemCount });
    });

    const list = Array.from(map.values());
    if (!query.trim()) return list;
    const q = query.trim().toLowerCase();
    return list.filter((f) => f.name.toLowerCase().includes(q));
  }, [allFolders, currentPath, resolvedFiles, query]);

  // Direct files in currentPath
  const visibleFiles = useMemo(() => {
    const list = resolvedFiles.filter((f) => f.resolvedFolder === currentPath);
    if (!query.trim()) return list;
    const q = query.trim().toLowerCase();
    return list.filter((f) => f.name.toLowerCase().includes(q));
  }, [resolvedFiles, currentPath, query]);

  const breadcrumbs = useMemo(() => (currentPath ? currentPath.split('/') : []), [currentPath]);

  const handleCreateFolder = async (name: string, password?: string) => {
    const fullPath = currentPath ? `${currentPath}/${name}` : name;
    try {
      await projectService.createFolder(projectId, fullPath);
      if (password) {
        await projectService.setFolderPassword(projectId, fullPath, password);
      }
      setNewFolderOpen(false);
      notify.success(password ? `Protected folder "${name}" created` : `Folder "${name}" created`);
      onRefresh();
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const handleSaveFolderPassword = async (folderPath: string, password: string) => {
    try {
      await projectService.setFolderPassword(projectId, folderPath, password);
      setEncryptFolderPath(null);
      notify.success('Folder password updated');
      onRefresh();
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const handleRemoveFolderLock = async (folderPath: string) => {
    try {
      await projectService.removeFolderPassword(projectId, folderPath);
      setEncryptFolderPath(null);
      notify.success('Folder lock removed');
      onRefresh();
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const handleDeleteFolder = async (folderPath: string) => {
    try {
      await projectService.deleteFolder(projectId, folderPath);
      notify.success('Folder deleted');
      onRefresh();
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const handleUploadSingle = async (file: File) => {
    try {
      const uploaded = await projectService.uploadFiles(
        projectId,
        [file],
        () => undefined,
        uploadPassword ?? undefined,
        currentPath || undefined,
      );
      onRefresh();
      return uploaded;
    } catch (e) {
      if (e instanceof ApiError && e.code === 'WRONG_PASSWORD') onPasswordInvalid();
      notify.error(errorMessage(e));
      throw e;
    }
  };

  const handleQuickInputFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const arr = Array.from(fileList);
    for (const f of arr) {
      await handleUploadSingle(f).catch(() => undefined);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleMoveFile = async () => {
    if (!movingFile) return;
    setBusyMove(true);
    try {
      await projectService.moveFile(projectId, movingFile.id, moveTarget);
      notify.success(`Moved "${movingFile.name}"`);
      setMovingFile(null);
      onRefresh();
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setBusyMove(false);
    }
  };

  const triggerUpload = () => {
    fileInputRef.current?.click();
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {/* Hidden input for instant 1-click multi-file upload */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => handleQuickInputFiles(e.target.files)}
      />

      {/* Explorer Card */}
      <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, overflow: 'hidden' }}>
        {/* Toolbar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
            padding: '10px 14px',
            borderBottom: `1px solid ${colors.border}`,
            background: '#FAFAFA',
          }}
        >
          {/* Breadcrumb navigation */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', minWidth: 0 }}>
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

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Input
              size="small"
              type="search"
              name="explorer-folder-search"
              autoComplete="off"
              readOnly
              onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
              allowClear
              prefix={<Search size={13} color={colors.muted} />}
              placeholder="Search in folder"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ width: 170 }}
            />
            <Button size="small" icon={<FolderPlus size={14} />} onClick={() => setNewFolderOpen(true)}>
              New folder
            </Button>
            <Button
              size="small"
              type="primary"
              icon={<UploadIcon size={14} color={colors.lime} />}
              onClick={triggerUpload}
            >
              Upload files
            </Button>
          </div>
        </div>

        {/* Upload Dropzone */}
        <div style={{ padding: '10px 14px', borderBottom: `1px solid ${colors.border}`, background: '#FCFEFA' }}>
          <Upload.Dragger
            multiple
            fileList={uploads}
            onChange={({ fileList }) => setUploads(fileList.filter((f) => f.status !== 'done'))}
            customRequest={async ({ file, onProgress, onSuccess, onError }) => {
              try {
                onProgress?.({ percent: 40 });
                const res = await handleUploadSingle(file as File);
                onProgress?.({ percent: 100 });
                onSuccess?.(res);
              } catch (e) {
                if (e instanceof ApiError && e.code === 'WRONG_PASSWORD') {
                  onRequestPassword();
                }
                onError?.(e as Error);
              }
            }}
            style={{
              background: '#F7FEE7',
              borderColor: '#BEF264',
              borderRadius: 10,
              padding: '6px 12px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '6px 0' }}>
              <UploadIcon size={16} color={colors.limeDark} />
              <span style={{ fontSize: 13, fontWeight: 500 }}>
                Drop files here to upload into{' '}
                <strong style={{ color: colors.graphite }}>{currentPath || 'All files'}</strong>, or{' '}
                <span style={{ color: colors.limeDark, fontWeight: 600 }}>browse</span>
              </span>
              {encrypted && (
                <span style={{ fontSize: 11, color: colors.limeDeep, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                  <Lock size={11} /> Auto-encrypted
                </span>
              )}
            </div>
          </Upload.Dragger>
        </div>

        {/* Table Header */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(0, 1fr) 90px 110px 64px',
            gap: 8,
            padding: '8px 14px',
            fontSize: 11,
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.03em',
            color: colors.muted,
            borderBottom: `1px solid ${colors.border}`,
            background: '#FAFAFA',
          }}
        >
          <span>Name</span>
          <span>Size</span>
          <span>Modified</span>
          <span style={{ textAlign: 'right' }}>Actions</span>
        </div>

        {/* Empty State */}
        {childFolders.length === 0 && visibleFiles.length === 0 && (
          <div style={{ padding: '28px 16px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <Folder size={28} color="#A1A1AA" />
            <div style={{ fontWeight: 500, fontSize: 13 }}>
              {query ? 'No matching files or folders' : currentPath ? `Folder "${currentPath}" is empty` : 'No files or folders yet'}
            </div>
          </div>
        )}

        {/* Folders */}
        {childFolders.map((folder) => (
          <div
            key={folder.fullPath}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 90px 110px 64px',
              gap: 8,
              alignItems: 'center',
              padding: '9px 14px',
              borderBottom: '1px solid #F1F1F3',
            }}
          >
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setCurrentPath(folder.fullPath);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                background: 'none',
                border: 0,
                padding: 0,
                cursor: 'pointer',
                textAlign: 'left',
                minWidth: 0,
              }}
            >
              <span
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: '#FEF3C7',
                  color: '#B45309',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Folder size={16} />
              </span>
              <span style={{ fontWeight: 600, fontSize: 13, color: colors.graphite, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {folder.name}
              </span>
              {encryptedFolders[folder.fullPath] && (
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
                    flexShrink: 0,
                  }}
                >
                  <Lock size={10} /> Protected
                </span>
              )}
            </button>
            <span className="muted" style={{ fontSize: 12 }}>
              {folder.itemCount} {folder.itemCount === 1 ? 'item' : 'items'}
            </span>
            <span className="muted" style={{ fontSize: 12 }}>
              Folder
            </span>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 2 }}>
              <Tooltip title={encryptedFolders[folder.fullPath] ? 'Manage folder password' : 'Protect folder (optional)'}>
                <Button
                  size="small"
                  type="text"
                  aria-label={`Protect folder ${folder.name}`}
                  icon={<Lock size={14} color={encryptedFolders[folder.fullPath] ? colors.limeDark : undefined} />}
                  onClick={() => setEncryptFolderPath(folder.fullPath)}
                />
              </Tooltip>
              <Popconfirm
                title={`Delete folder "${folder.name}"?`}
                okText="Delete"
                okButtonProps={{ danger: true }}
                onConfirm={() => handleDeleteFolder(folder.fullPath)}
              >
                <Button size="small" type="text" aria-label={`Delete folder ${folder.name}`} icon={<Trash2 size={14} />} />
              </Popconfirm>
            </div>
          </div>
        ))}

        {/* Files */}
        {visibleFiles.map((f) => (
          <div
            key={f.id}
            style={{
              display: 'grid',
              gridTemplateColumns: 'minmax(0, 1fr) 90px 110px 64px',
              gap: 8,
              alignItems: 'center',
              padding: '9px 14px',
              borderBottom: '1px solid #F1F1F3',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <FileTypeBadge name={f.name} size={32} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 500, fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {f.name}
                </div>
                {f.encrypted && (
                  <span style={{ fontSize: 11, color: colors.limeDeep, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                    <Lock size={10} /> Encrypted
                  </span>
                )}
              </div>
            </div>
            <span className="muted" style={{ fontSize: 12 }}>
              {formatBytes(f.sizeBytes)}
            </span>
            <span className="muted" style={{ fontSize: 12 }}>
              {timeAgo(f.createdAt)}
            </span>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Dropdown
                trigger={['click']}
                menu={{
                  items: [
                    {
                      key: 'move',
                      label: 'Move to folder',
                      onClick: () => {
                        setMoveTarget(f.resolvedFolder);
                        setMovingFile(f);
                      },
                    },
                    { type: 'divider' },
                    {
                      key: 'delete',
                      label: 'Remove file',
                      danger: true,
                      onClick: () => onDeleteFile(f.id),
                    },
                  ],
                }}
              >
                <Button size="small" type="text" aria-label={`Actions for ${f.name}`} icon={<MoreHorizontal size={15} />} />
              </Dropdown>
            </div>
          </div>
        ))}

        {/* Footer summary */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '8px 14px',
            background: '#FAFAFA',
            fontSize: 12,
            color: colors.muted,
          }}
        >
          <span>
            {childFolders.length} {childFolders.length === 1 ? 'folder' : 'folders'} · {visibleFiles.length}{' '}
            {visibleFiles.length === 1 ? 'file' : 'files'} here
          </span>
          <span>
            {files.length} total {files.length === 1 ? 'file' : 'files'} · {formatBytes(totalBytes)}
          </span>
        </div>
      </div>

      {/* Create Folder Modal */}
      <NewFolderModal
        open={newFolderOpen}
        parentPath={currentPath}
        existingNames={childFolders.map((f) => f.name)}
        onClose={() => setNewFolderOpen(false)}
        onCreate={handleCreateFolder}
      />

      {/* Protect Folder Modal */}
      <FolderEncryptModal
        open={!!encryptFolderPath}
        folderPath={encryptFolderPath}
        isEncrypted={!!(encryptFolderPath && encryptedFolders[encryptFolderPath])}
        onClose={() => setEncryptFolderPath(null)}
        onSavePassword={handleSaveFolderPassword}
        onRemoveLock={handleRemoveFolderLock}
      />

      {/* Move File Modal */}
      <Modal
        open={!!movingFile}
        title={movingFile ? `Move "${movingFile.name}"` : 'Move file'}
        okText="Move"
        confirmLoading={busyMove}
        onOk={handleMoveFile}
        onCancel={() => setMovingFile(null)}
        destroyOnHidden
      >
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 8 }}>
          <span className="muted" style={{ fontSize: 12 }}>
            Destination folder
          </span>
          <Select
            value={moveTarget}
            onChange={setMoveTarget}
            style={{ width: '100%' }}
            options={[
              { value: '', label: 'All files (Root)' },
              ...allFolders.map((folder) => ({ value: folder, label: folder })),
            ]}
          />
        </div>
      </Modal>
    </div>
  );
}

export default FileExplorer;
