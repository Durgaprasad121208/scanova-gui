'use client';

import { Button, Form, Input, Modal } from 'antd';
import { Lock, Unlock } from 'lucide-react';
import { colors } from '@/providers/theme/themeConfig';

interface Props {
  open: boolean;
  folderPath: string | null;
  isEncrypted: boolean;
  onClose: () => void;
  onSavePassword: (folderPath: string, password: string) => void;
  onRemoveLock: (folderPath: string) => void;
}

function FolderEncryptBody({
  folderPath,
  isEncrypted,
  onClose,
  onSavePassword,
  onRemoveLock,
}: Omit<Props, 'open'>) {
  const [form] = Form.useForm<{ password: string }>();
  const folderName = folderPath ? folderPath.split('/').pop() : '';

  const submit = async () => {
    if (!folderPath) return;
    const { password } = await form.validateFields();
    onSavePassword(folderPath, password.trim());
    form.resetFields();
  };

  return (
    <>
      <p className="muted" style={{ marginTop: 4, marginBottom: 14, fontSize: 13 }}>
        {isEncrypted
          ? `Set a new password for "${folderName}", or remove the folder lock.`
          : `Add an optional password to "${folderName}". Viewers will need it to open this folder.`}
      </p>

      <Form form={form} layout="vertical" requiredMark={false}>
        <Form.Item
          name="password"
          label={isEncrypted ? 'New folder password' : 'Folder password'}
          rules={[
            { required: true, message: 'Enter a folder password' },
            { min: 6, message: 'Use at least 6 characters' },
          ]}
          style={{ marginBottom: 16 }}
        >
          <Input.Password autoFocus placeholder="Enter password" autoComplete="new-password" />
        </Form.Item>
      </Form>

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div>
          {isEncrypted && folderPath && (
            <Button
              danger
              type="text"
              size="small"
              icon={<Unlock size={14} />}
              onClick={() => {
                onRemoveLock(folderPath);
                form.resetFields();
              }}
            >
              Remove lock
            </Button>
          )}
        </div>
        <div style={{ display: 'flex', gap: 8, marginLeft: 'auto' }}>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="primary" icon={<Lock size={14} color={colors.lime} />} onClick={submit}>
            {isEncrypted ? 'Update password' : 'Lock folder'}
          </Button>
        </div>
      </div>
    </>
  );
}

export function FolderEncryptModal({
  open,
  folderPath,
  isEncrypted,
  onClose,
  onSavePassword,
  onRemoveLock,
}: Props) {
  return (
    <Modal
      open={open}
      onCancel={onClose}
      footer={null}
      width={460}
      destroyOnHidden
      title={
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
          <Lock size={16} color={colors.limeDark} />
          {isEncrypted ? 'Folder protection' : 'Protect folder'}
        </span>
      }
    >
      <FolderEncryptBody
        folderPath={folderPath}
        isEncrypted={isEncrypted}
        onClose={onClose}
        onSavePassword={onSavePassword}
        onRemoveLock={onRemoveLock}
      />
    </Modal>
  );
}

export default FolderEncryptModal;
