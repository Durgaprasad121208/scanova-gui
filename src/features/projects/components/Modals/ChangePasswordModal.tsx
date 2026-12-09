'use client';

import { useState } from 'react';
import { Form, Input, Modal } from 'antd';
import { errorMessage } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import { projectService } from '../../services/projectService';

export function ChangePasswordModal({
  projectId,
  open,
  onClose,
}: {
  projectId: string;
  open: boolean;
  onClose: () => void;
}) {
  const [form] = Form.useForm<{ currentPassword: string; newPassword: string; confirm: string }>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const v = await form.validateFields();
    setBusy(true);
    try {
      await projectService.changePassword(projectId, v.currentPassword, v.newPassword);
      notify.success('Password changed. Share the new password with your viewers.');
      form.resetFields();
      onClose();
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title="Change project password" okText="Change password" onOk={submit} onCancel={onClose} confirmLoading={busy} destroyOnHidden>
      <p className="muted" style={{ marginTop: 0 }}>
        Files stay encrypted; only the password that unlocks them changes. Viewers will need the new one.
      </p>
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item name="currentPassword" label="Current password" rules={[{ required: true }]}>
          <Input.Password autoComplete="current-password" />
        </Form.Item>
        <Form.Item name="newPassword" label="New password" rules={[{ required: true }, { min: 8, message: 'Use at least 8 characters' }]}>
          <Input.Password autoComplete="new-password" />
        </Form.Item>
        <Form.Item
          name="confirm"
          label="Confirm new password"
          dependencies={['newPassword']}
          rules={[
            { required: true },
            ({ getFieldValue }) => ({
              validator: (_, value) =>
                !value || value === getFieldValue('newPassword') ? Promise.resolve() : Promise.reject(new Error('Passwords don’t match')),
            }),
          ]}
        >
          <Input.Password autoComplete="new-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default ChangePasswordModal;
