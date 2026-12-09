'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Breadcrumb, Button, Form, Input, Skeleton, Steps } from 'antd';
import { KeyRound, Lock, QrCode } from 'lucide-react';
import StatusPill, { projectState } from '@/components/common/StatusPill';
import { errorMessage } from '@/lib/api';
import { formatBytes, formatDate } from '@/lib/format';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { projectService } from '../services/projectService';
import type { ProjectDetail, ProjectInput } from '../types/project.types';
import { FileExplorer } from './FileExplorer';
import { ChangePasswordModal } from './Modals/ChangePasswordModal';
import { EncryptModal } from './Modals/EncryptModal';
import { PasswordPromptModal } from './Modals/PasswordPromptModal';
import { ProjectPasswordsModal } from './Modals/ProjectPasswordsModal';

export function ProjectDetailView() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [form] = Form.useForm<ProjectInput>();

  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [protectedFolders, setProtectedFolders] = useState<string[]>([]);
  const [encryptOpen, setEncryptOpen] = useState(false);
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [passwordsOpen, setPasswordsOpen] = useState(false);
  const [askPassword, setAskPassword] = useState(false);
  const [uploadPassword, setUploadPassword] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [selectedStep, setSelectedStep] = useState<number | null>(null);

  const load = useCallback(async () => {
    try {
      const [p, pw] = await Promise.all([
        projectService.get(id),
        projectService.getPasswords(id).catch(() => null),
      ]);
      setProject(p);
      setProtectedFolders(pw?.folderPasswords.map((f) => f.folderPath) ?? []);
    } catch (e) {
      notify.error(errorMessage(e));
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (project) {
      form.setFieldsValue({
        name: project.name,
        clientName: project.clientName ?? '',
        description: project.description ?? '',
      });
    }
  }, [project, form]);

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
  const computedStep = !encrypted ? 1 : project.scanner ? 3 : 2;
  const currentStep = selectedStep ?? computedStep;

  const handleStepChange = (step: number) => {
    setSelectedStep(step);
    if (step === 2) {
      if (!encrypted) {
        if (project.files.length === 0) {
          notify.info('Upload at least one file before encrypting the project.');
          setSelectedStep(1);
          return;
        }
        setEncryptOpen(true);
      } else {
        setChangePwOpen(true);
      }
    } else if (step === 3) {
      if (!encrypted) {
        notify.info('Encrypt the project first to generate a scanner.');
        setSelectedStep(1);
        return;
      }
      router.push(`/projects/${project.id}/scanner`);
    }
  };

  const saveDetails = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      setProject(await projectService.update(project.id, values));
      notify.success('Details saved');
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const deleteFile = async (fileId: string) => {
    try {
      await projectService.deleteFile(project.id, fileId);
      notify.success('File removed');
      load();
    } catch (e) {
      notify.error(errorMessage(e));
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
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
          <Button icon={<KeyRound size={14} />} onClick={() => setPasswordsOpen(true)}>
            Passwords
          </Button>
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
      </div>

      <div style={{ background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 12, padding: '12px 16px', overflowX: 'auto' }}>
        <Steps
          current={currentStep}
          onChange={handleStepChange}
          size="small"
          items={[
            { title: 'Create project', style: { cursor: 'pointer' } },
            { title: 'Upload files', style: { cursor: 'pointer' } },
            { title: 'Encrypt & password', style: { cursor: 'pointer' } },
            { title: 'Generate scanner', style: { cursor: 'pointer' } },
          ]}
        />
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' }}>
        <section style={{ flex: '999 1 480px', width: '100%', minWidth: 0 }}>
          <FileExplorer
            projectId={project.id}
            files={project.files}
            folders={project.folders}
            protectedFolders={protectedFolders}
            totalBytes={project.totalBytes}
            encrypted={encrypted}
            canUpload={canUpload}
            uploadPassword={uploadPassword}
            onRequestPassword={() => setAskPassword(true)}
            onPasswordInvalid={() => setUploadPassword(null)}
            onRefresh={load}
            onDeleteFile={deleteFile}
          />
        </section>

        <aside
          style={{
            flex: '1 1 280px',
            width: '100%',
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
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingTop: 10, borderTop: '1px solid #EFEFF1', fontSize: 13 }}>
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
            <div style={{ padding: '10px 12px', borderRadius: 8, background: '#FFF6E5', color: '#6B4100', fontSize: 12, lineHeight: 1.45 }}>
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
      <ChangePasswordModal projectId={project.id} open={changePwOpen} onClose={() => setChangePwOpen(false)} />
      <ProjectPasswordsModal
        projectId={project.id}
        open={passwordsOpen}
        onClose={() => setPasswordsOpen(false)}
        onChanged={load}
      />
      <PasswordPromptModal
        open={askPassword}
        title="Unlock uploads for this project"
        description="Enter the project password once to upload files into any folder. New files are encrypted automatically."
        okText="Unlock uploads"
        onClose={() => setAskPassword(false)}
        onSubmit={(pw) => {
          setUploadPassword(pw);
          setAskPassword(false);
          notify.success('Uploads unlocked — you can now upload files into any folder');
        }}
      />
    </div>
  );
}

export default ProjectDetailView;
