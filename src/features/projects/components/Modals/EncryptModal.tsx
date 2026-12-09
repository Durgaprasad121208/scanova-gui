'use client';

import { useState } from 'react';
import { Button, Form, Input, Modal } from 'antd';
import { Info, Lock } from 'lucide-react';
import { errorMessage } from '@/lib/api';
import { generatePassword, passwordStrength } from '@/lib/password';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { projectService } from '../../services/projectService';
import type { ProjectDetail } from '../../types/project.types';

interface Props {
  project: ProjectDetail;
  open: boolean;
  onClose: () => void;
  onEncrypted: (project: ProjectDetail) => void;
}

function EncryptModalBody({ project, onClose, onEncrypted }: Omit<Props, 'open'>) {
  const [form] = Form.useForm<{ password: string; confirm: string }>();
  const password = Form.useWatch('password', form) ?? '';
  const [saving, setSaving] = useState(false);
  const strength = passwordStrength(password);

  const submit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const updated = await projectService.encrypt(project.id, values.password);
      notify.success('Project encrypted');
      form.resetFields();
      onEncrypted(updated);
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const fillGenerated = () => {
    const pw = generatePassword();
    form.setFieldsValue({ password: pw, confirm: pw });
  };

  return (
    <>
      <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 20 }}>
        <Form.Item
          name="password"
          label="Project password"
          rules={[
            { required: true, message: 'Enter a password' },
            { min: 8, message: 'Use at least 8 characters' },
          ]}
          style={{ marginBottom: 8 }}
        >
          <Input.Password size="large" autoComplete="new-password" />
        </Form.Item>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20 }}>
          <div style={{ flex: 1, display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 4 }}>
            {[1, 2, 3, 4].map((i) => (
              <span
                key={i}
                style={{ height: 5, borderRadius: 3, background: i <= strength.score ? strength.color : colors.border }}
              />
            ))}
          </div>
          <span style={{ fontSize: 12, fontWeight: 600, color: strength.color, minWidth: 70 }}>
            {password ? strength.label : ''}
          </span>
          <Button size="small" onClick={fillGenerated}>
            Generate
          </Button>
        </div>
        <Form.Item
          name="confirm"
          label="Confirm password"
          dependencies={['password']}
          rules={[
            { required: true, message: 'Type the password again' },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || value === getFieldValue('password')
                  ? Promise.resolve()
                  : Promise.reject(new Error('Passwords don’t match')),
            }),
          ]}
        >
          <Input.Password size="large" autoComplete="new-password" />
        </Form.Item>
      </Form>
      <div
        style={{
          display: 'flex',
          gap: 10,
          padding: '12px 14px',
          borderRadius: 10,
          background: colors.bg,
          fontSize: 13,
          lineHeight: 1.5,
        }}
      >
        <Info size={18} style={{ flexShrink: 0, marginTop: 1 }} />
        Files are encrypted with AES-256. Scanova can’t recover the password — store it somewhere safe and share it
        only with people who should see these files.
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8, marginTop: 20 }}>
        <Button onClick={onClose}>Cancel</Button>
        <Button type="primary" icon={<Lock size={16} color={colors.lime} />} loading={saving} onClick={submit}>
          Encrypt &amp; continue
        </Button>
      </div>
    </>
  );
}

export function EncryptModal({ project, open, onClose, onEncrypted }: Props) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      width={560}
      destroyOnHidden
      footer={null}
      title={
        <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start' }}>
          <span
            style={{
              width: 44,
              height: 44,
              borderRadius: 12,
              background: colors.limeTint,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Lock size={22} color={colors.limeDeep} />
          </span>
          <div>
            <div style={{ fontSize: 18 }}>Encrypt “{project.name}”</div>
            <div className="muted" style={{ fontSize: 14, fontWeight: 400, marginTop: 4 }}>
              All {project.files.length} files are encrypted with this password. Viewers need it to open the project
              after scanning.
            </div>
          </div>
        </div>
      }
    >
      <EncryptModalBody project={project} onClose={onClose} onEncrypted={onEncrypted} />
    </Modal>
  );
}

export default EncryptModal;
