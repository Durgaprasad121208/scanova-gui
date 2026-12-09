'use client';

import { useState } from 'react';
import { Checkbox, Form, Input, Modal } from 'antd';
import { Lock } from 'lucide-react';
import { colors } from '@/providers/theme/themeConfig';

interface Props {
  open: boolean;
  parentPath: string;
  existingNames: string[];
  onClose: () => void;
  onCreate: (folderName: string, password?: string) => void;
}

export function NewFolderModal({ open, parentPath, existingNames, onClose, onCreate }: Props) {
  const [form] = Form.useForm<{ name: string; password?: string }>();
  const [protect, setProtect] = useState(false);

  const resetAndClose = () => {
    setProtect(false);
    form.resetFields();
    onClose();
  };

  const submit = async () => {
    const values = await form.validateFields();
    const pw = protect ? values.password?.trim() : undefined;
    onCreate(values.name.trim(), pw || undefined);
    setProtect(false);
    form.resetFields();
  };

  return (
    <Modal
      open={open}
      title={parentPath ? `New subfolder in "${parentPath}"` : 'New folder'}
      okText="Create folder"
      onOk={submit}
      onCancel={resetAndClose}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 12 }}>
        <Form.Item
          name="name"
          label="Folder name"
          rules={[
            { required: true, message: 'Enter a folder name' },
            {
              validator: (_, value: string) => {
                const trimmed = (value ?? '').trim();
                if (!trimmed) return Promise.resolve();
                if (trimmed.includes('/') || trimmed.includes('\\')) {
                  return Promise.reject(new Error('Folder name cannot contain / or \\'));
                }
                if (existingNames.some((n) => n.toLowerCase() === trimmed.toLowerCase())) {
                  return Promise.reject(new Error('A folder with this name already exists here'));
                }
                return Promise.resolve();
              },
            },
          ]}
        >
          <Input autoFocus placeholder="e.g. Electrical Drawings" maxLength={80} onPressEnter={submit} />
        </Form.Item>

        <Checkbox
          checked={protect}
          onChange={(e) => {
            setProtect(e.target.checked);
            if (!e.target.checked) form.setFieldValue('password', undefined);
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
            <Lock size={13} color={colors.limeDark} />
            Protect this folder with a password (optional)
          </span>
        </Checkbox>

        {protect && (
          <Form.Item
            name="password"
            label="Folder password"
            style={{ marginTop: 12, marginBottom: 0 }}
            rules={[
              { required: true, message: 'Enter a folder password' },
              { min: 6, message: 'Use at least 6 characters' },
            ]}
          >
            <Input.Password placeholder="Enter password for this folder" autoComplete="new-password" />
          </Form.Item>
        )}
      </Form>
    </Modal>
  );
}

export default NewFolderModal;
