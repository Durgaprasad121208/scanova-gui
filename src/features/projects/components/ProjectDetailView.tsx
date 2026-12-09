'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { App, Breadcrumb, Button, Form, Input, Popconfirm, Skeleton, Steps, Upload } from 'antd';
import type { UploadFile } from 'antd';
import { KeyRound, Lock, QrCode, Trash2, Upload as UploadIcon } from 'lucide-react';
import FileTypeBadge from '@/components/common/FileTypeBadge';
import StatusPill, { projectState } from '@/components/common/StatusPill';
import { ApiError, errorMessage } from '@/lib/api';
import { formatBytes, formatDate, timeAgo } from '@/lib/format';
import { colors } from '@/providers/theme/themeConfig';
import { projectService } from '../services/projectService';
import type { ProjectDetail, ProjectInput } from '../types/project.types';
import { EncryptModal } from './Modals/EncryptModal';
import { PasswordPromptModal } from './Modals/PasswordPromptModal';

export function ProjectDetailView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { message } = App.useApp();
  const [form] = Form.useForm<ProjectInput>();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [uploads, setUploads] = useState<UploadFile[]>([]);
  const [encryptOpen, setEncryptOpen] = useState(false);
  const [askPassword, setAskPassword] = useState(false);
  const [uploadPassword, setUploadPassword] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    try {
      const p = await projectService.get(id);
      setProject(p);
      form.setFieldsValue({ name: p.name, clientName: p.clientName ?? '', description: p.description ?? '' });
    } catch (e) {
      message.error(errorMessage(e));
    }
  }, [id, form, message]);

  useEffect(() => {
    load();
  }, [load]);

  if (!project) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <Skeleton.Input active size="small" style={{ width: 180 }} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Skeleton active title={{ width: 240 }} paragraph={{ rows: 1, width: 160 }} />
          <Skeleton.Button active />
        </div>
        <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 14 }}>
          <Skeleton active title={false} paragraph={{ rows: 1 }} />
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ flex: '999 1 480px', background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
            <Skeleton active paragraph={{ rows: 5 }} />
          </div>
          <div style={{ flex: '1 1 280px', background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: 16 }}>
            <Skeleton active paragraph={{ rows: 4 }} />
          </div>
        </div>
      </div>
    );
  }

  const encrypted = project.status === 'ENCRYPTED';
  const canUpload = !encrypted || uploadPassword !== null;
  const currentStep = !encrypted ? 1 : project.scanner ? 4 : 3;

  const saveDetails = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      setProject(await projectService.update(project.id, values));
      message.success('Details saved');
    } catch (e) {
      message.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      await projectService.deleteFile(project.id, fileId);
      load();
    } catch (e) {
      message.error(errorMessage(e));
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <Breadcrumb items={[{ title: <Link href="/projects">Projects</Link> }, { title: project.name }]} />

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">{project.name}</h1>
          <p className="page-subtitle">
            {project.clientName ? `${project.clientName} · ` : ''}created {formatDate(project.createdAt)}
          </p>
        </div>
        {!encrypted ? (
          <Button
            type="primary"
            icon={<Lock size={15} color={colors.lime} />}
            disabled={project.files.length === 0}
            onClick={() => setEncryptOpen(true)}
          >
            Next: Encrypt project
          </Button>
        ) : (
          <Button
            type="primary"
            icon={<QrCode size={15} color={colors.lime} />}
            onClick={() => router.push(`/projects/${project.id}/scanner`)}
          >
            {project.scanner ? 'Open scanner' : 'Generate scanner'}
          </Button>
        )}
      </div>

      <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: '12px 16px' }}>
        <Steps
          current={currentStep}
          size="small"
          items={[
            { title: 'Create project' },
            { title: 'Upload files' },
            { title: 'Encrypt & password' },
            { title: 'Generate scanner' },
          ]}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 480px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {canUpload ? (
            <Upload.Dragger
              multiple
              fileList={uploads}
              onChange={({ fileList }) => setUploads(fileList.filter((f) => f.status !== 'done'))}
              customRequest={async ({ file, onProgress, onSuccess, onError }) => {
                try {
                  const result = await projectService.uploadFiles(
                    project.id,
                    [file as File],
                    (percent) => onProgress?.({ percent }),
                    uploadPassword ?? undefined,
                  );
                  onSuccess?.(result);
                  load();
                } catch (e) {
                  if (e instanceof ApiError && e.code === 'WRONG_PASSWORD') setUploadPassword(null);
                  message.error(errorMessage(e));
                  onError?.(e as Error);
                }
              }}
              style={{ background: '#F7FEE7', borderColor: '#84CC16', borderRadius: 16 }}
            >
              <div style={{ padding: '20px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <span
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: 14,
                    background: colors.graphite,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <UploadIcon size={24} color={colors.lime} />
                </span>
                <span style={{ fontWeight: 600, fontSize: 16 }}>
                  Drop files here or <span style={{ color: colors.limeDark }}>browse</span>
                </span>
                <span className="muted" style={{ fontSize: 13 }}>
                  Any file type — PDF, DWG, XLSX, images, video, ZIP · up to 2 GB per file
                </span>
                {encrypted && (
                  <span style={{ fontSize: 12, color: colors.limeDeep }}>New files are encrypted as they upload</span>
                )}
              </div>
            </Upload.Dragger>
          ) : (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: 20,
                borderRadius: 16,
                border: `1px dashed ${colors.border}`,
                background: '#fff',
              }}
            >
              <span className="muted">This project is encrypted. Enter its password to add more files.</span>
              <Button icon={<KeyRound size={16} />} onClick={() => setAskPassword(true)}>
                Add files
              </Button>
            </div>
          )}

          <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px' }}>
              <h2 style={{ margin: 0, fontSize: 14 }}>Files · {project.files.length}</h2>
              <span className="muted" style={{ fontSize: 12 }}>
                {formatBytes(project.totalBytes)} total
              </span>
            </div>
            {project.files.length === 0 && (
              <div className="muted" style={{ padding: '16px', borderTop: '1px solid #F1F1F3' }}>
                No files yet. Upload the files you want to share.
              </div>
            )}
            {project.files.map((f) => (
              <div
                key={f.id}
                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px', borderTop: '1px solid #F1F1F3' }}
              >
                <FileTypeBadge name={f.name} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {f.name}
                  </div>
                  <div className="muted" style={{ fontSize: 13 }}>
                    {formatBytes(f.sizeBytes)} · {timeAgo(f.createdAt)}
                    {f.encrypted ? ' · encrypted' : ''}
                  </div>
                </div>
                <Popconfirm title="Remove this file?" okText="Remove" okButtonProps={{ danger: true }} onConfirm={() => deleteFile(f.id)}>
                  <Button aria-label={`Remove ${f.name}`} icon={<Trash2 size={16} />} />
                </Popconfirm>
              </div>
            ))}
          </div>
        </section>

        <aside
          style={{
            flex: '1 1 280px',
            background: '#fff',
            border: `1px solid ${colors.border}`,
            borderRadius: 12,
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 14 }}>Project details</h2>
          <Form form={form} layout="vertical" requiredMark={false}>
            <Form.Item name="name" label="Project name" rules={[{ required: true }]}>
              <Input maxLength={200} />
            </Form.Item>
            <Form.Item name="clientName" label="Shared by (shown to viewers)">
              <Input maxLength={200} />
            </Form.Item>
            <Form.Item name="description" label="Description shown to viewers">
              <Input.TextArea rows={3} maxLength={2000} />
            </Form.Item>
            <Button onClick={saveDetails} loading={saving}>
              Save details
            </Button>
          </Form>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 12, borderTop: '1px solid #EFEFF1', fontSize: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Status</span>
              <StatusPill state={projectState(project.status, project.scanner?.status ?? null)} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Created by</span>
              <span>{project.createdBy ?? '—'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">Storage</span>
              <span>{formatBytes(project.totalBytes)}</span>
            </div>
          </div>
          {!encrypted && (
            <div style={{ padding: '12px 14px', borderRadius: 10, background: '#FFF6E5', color: '#6B4100', fontSize: 13, lineHeight: 1.5 }}>
              Viewers can’t open this project until you encrypt it and generate a scanner.
            </div>
          )}
        </aside>
      </div>

      <EncryptModal
        project={project}
        open={encryptOpen}
        onClose={() => setEncryptOpen(false)}
        onEncrypted={() => {
          setEncryptOpen(false);
          router.push(`/projects/${project.id}/scanner`);
        }}
      />
      <PasswordPromptModal
        open={askPassword}
        title="Add files to an encrypted project"
        description="New files are encrypted with the project password as they upload."
        okText="Continue"
        onClose={() => setAskPassword(false)}
        onSubmit={(pw) => {
          setUploadPassword(pw);
          setAskPassword(false);
        }}
      />
    </div>
  );
}

export default ProjectDetailView;
