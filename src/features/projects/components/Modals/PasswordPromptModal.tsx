'use client';

import { useState } from 'react';
import { Form, Input, Modal } from 'antd';

interface Props {
  open: boolean;
  title: string;
  description: string;
  okText: string;
  onClose: () => void;
  onSubmit: (password: string) => Promise<void> | void;
}

/** Asks for the current project password (e.g. before adding files to an encrypted project). */
export function PasswordPromptModal({ open, title, description, okText, onClose, onSubmit }: Props) {
  const [form] = Form.useForm<{ password: string }>();
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const { password } = await form.validateFields();
    setBusy(true);
    try {
      await onSubmit(password);
      form.resetFields();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open={open} title={title} okText={okText} onOk={submit} onCancel={onClose} confirmLoading={busy} destroyOnHidden>
      <p className="muted" style={{ marginTop: 0 }}>
        {description}
      </p>
      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item name="password" label="Project password" rules={[{ required: true, message: 'Enter the password' }]}>
          <Input.Password autoFocus autoComplete="current-password" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default PasswordPromptModal;
