'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button, Modal, Skeleton } from 'antd';
import { Copy, Eye, EyeOff, Folder, KeyRound, Lock, Trash2 } from 'lucide-react';
import { errorMessage } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { projectService } from '../../services/projectService';
import type { ProjectPasswords } from '../../types/project.types';

interface Props {
  projectId: string;
  open: boolean;
  onClose: () => void;
  onChanged?: () => void;
}

export function ProjectPasswordsModal({ projectId, open, onClose, onChanged }: Props) {
  const [data, setData] = useState<ProjectPasswords | null>(null);
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await projectService.getPasswords(projectId));
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (open) {
      setRevealed({});
      load();
    }
  }, [open, load]);

  const copy = async (value: string, label: string) => {
    await navigator.clipboard.writeText(value);
    notify.success(`${label} copied`);
  };

  const removeFolderPw = async (folderPath: string) => {
    try {
      const updated = await projectService.removeFolderPassword(projectId, folderPath);
      setData(updated);
      notify.success(`Removed password for "${folderPath}"`);
      onChanged?.();
    } catch (e) {
      notify.error(errorMessage(e));
    }
  };

  const toggleReveal = (key: string) => {
    setRevealed((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={
        <Button onClick={onClose}>Close</Button>
      }
      width={500}
      destroyOnHidden
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <KeyRound size={16} color={colors.limeDark} />
          Project passwords
        </span>
      }
    >
      {loading && !data ? (
        <Skeleton active paragraph={{ rows: 3 }} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 8 }}>
          {/* Project-level password */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 10,
              background: colors.bg,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Lock size={12} color={colors.limeDark} /> Project password
              </div>
              <div className="muted" style={{ fontSize: 12, marginTop: 2, fontFamily: 'monospace' }}>
                {data?.projectPassword
                  ? revealed.__project
                    ? data.projectPassword
                    : '••••••••••••'
                  : 'Not set yet'}
              </div>
            </div>
            {data?.projectPassword && (
              <div style={{ display: 'flex', gap: 4 }}>
                <Button
                  size="small"
                  type="text"
                  aria-label="Toggle project password visibility"
                  icon={revealed.__project ? <EyeOff size={14} /> : <Eye size={14} />}
                  onClick={() => toggleReveal('__project')}
                />
                <Button
                  size="small"
                  type="text"
                  aria-label="Copy project password"
                  icon={<Copy size={14} />}
                  onClick={() => copy(data.projectPassword!, 'Project password')}
                />
              </div>
            )}
          </div>

          {/* Folder-level passwords */}
          <div>
            <div className="muted" style={{ fontSize: 12, fontWeight: 600, marginBottom: 6 }}>
              Folder passwords ({data?.folderPasswords.length ?? 0})
            </div>
            {!data || data.folderPasswords.length === 0 ? (
              <div className="muted" style={{ padding: '14px 12px', borderRadius: 10, border: `1px dashed ${colors.border}`, fontSize: 12, textAlign: 'center' }}>
                No folder passwords set. Use the lock icon on any folder to protect it optionally.
              </div>
            ) : (
              <div style={{ border: `1px solid ${colors.border}`, borderRadius: 10, overflow: 'hidden' }}>
                {data.folderPasswords.map((item) => (
                  <div
                    key={item.folderPath}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 12px',
                      borderBottom: '1px solid #F1F1F3',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                        <Folder size={13} color="#B45309" />
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {item.folderPath}
                        </span>
                      </div>
                      <div className="muted" style={{ fontSize: 12, marginTop: 1, fontFamily: 'monospace' }}>
                        {revealed[item.folderPath] ? item.password : '••••••••'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 2, flexShrink: 0 }}>
                      <Button
                        size="small"
                        type="text"
                        aria-label={`Toggle password for ${item.folderPath}`}
                        icon={revealed[item.folderPath] ? <EyeOff size={14} /> : <Eye size={14} />}
                        onClick={() => toggleReveal(item.folderPath)}
                      />
                      <Button
                        size="small"
                        type="text"
                        aria-label={`Copy password for ${item.folderPath}`}
                        icon={<Copy size={14} />}
                        onClick={() => copy(item.password, item.folderPath)}
                      />
                      <Button
                        size="small"
                        type="text"
                        danger
                        aria-label={`Remove password for ${item.folderPath}`}
                        icon={<Trash2 size={14} />}
                        onClick={() => removeFolderPw(item.folderPath)}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}

export default ProjectPasswordsModal;
