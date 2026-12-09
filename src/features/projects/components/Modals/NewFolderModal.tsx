'use client';

import { Form, Input, Modal } from 'antd';

interface Props {
  open: boolean;
  parentPath: string;
  existingNames: string[];
  onClose: () => void;
  onCreate: (folderName: string) => void;
}

export function NewFolderModal({ open, parentPath, existingNames, onClose, onCreate }: Props) {
  const [form] = Form.useForm<{ name: string }>();

  const submit = async () => {
    const { name } = await form.validateFields();
    onCreate(name.trim());
    form.resetFields();
  };

  return (
    <Modal
      open={open}
      title={parentPath ? `New subfolder in "${parentPath}"` : 'New folder'}
      okText="Create folder"
      onOk={submit}
      onCancel={() => {
        form.resetFields();
        onClose();
      }}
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
      </Form>
    </Modal>
  );
}

export default NewFolderModal;
