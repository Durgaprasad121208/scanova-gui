'use client';

import { useState } from 'react';
import { Button, Form, Input, Modal } from 'antd';
import { Lock, Unlock } from 'lucide-react';
import { errorMessage } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { projectService } from '../../services/projectService';

interface Props {
  projectId: string;
  open: boolean;
  onClose: () => void;
  onRemoved?: () => void;
}

function ChangePasswordBody({ projectId, onClose, onRemoved }: Omit<Props, 'open'>) {
  const [form] = Form.useForm<{ newPassword: string; confirm: string }>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try {
      await projectService.changePassword(projectId, '', v.newPassword);
      notify.success('Password updated. Share the new password with your viewers.');
      form.resetFields();
      onClose();
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = () => {
    notify.success('Project password removed');
    form.resetFields();
    onRemoved?.();
    onClose();
  };

  return (
    <>
      <p className="muted" style={{ marginTop: 4, marginBottom: 14, fontSize: 13 }}>
        Set a new password for viewers, or remove password protection from this project.
      </p>
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="newPassword"
          label="New password"
          rules={[
            { required: true, message: 'Enter a new password' },
            { min: 8, message: 'Use at least 8 characters' },
          ]}
          style={{ marginBottom: 12 }}
        >
          <Input.Password autoFocus autoComplete="new-password" placeholder="Enter new password" />
        </Form.Item>
        <Form.Item
          name="confirm"
          label="Confirm new password"
          dependencies={['newPassword']}
          rules={[
            { required: true, message: 'Confirm the new password' },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || value === getFieldValue('newPassword')
                  ? Promise.resolve()
                  : Promise.reject(new Error('Passwords don’t match')),
            }),
          ]}
          style={{ marginBottom: 16 }}
        >
          <Input.Password autoComplete="new-password" placeholder="Re-enter new password" />
        </Form.Item>
      </Form>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <Button danger type="text" size="small" icon={<Unlock size={14} />} onClick={handleRemove} disabled={busy}>
          Remove password
        </Button>
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
          <Button onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="primary" icon={<Lock size={14} color={colors.lime} />} loading={busy} onClick={submit}>
            Update password
          </Button>
        </div>
      </div>
    </>
  );
}

export function ChangePasswordModal({ projectId, open, onClose, onRemoved }: Props) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={480}
      destroyOnHidden
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Lock size={16} color={colors.limeDark} />
          Manage project password
        </span>
      }
    >
      <ChangePasswordBody projectId={projectId} onClose={onClose} onRemoved={onRemoved} />
    </Modal>
  );
}

export default ChangePasswordModal;
