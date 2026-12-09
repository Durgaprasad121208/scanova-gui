'use client';

import { useState } from 'react';
import { Form, Input, Modal } from 'antd';
import { errorMessage } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import { projectService } from '../../services/projectService';
import type { ProjectDetail, ProjectInput } from '../../types/project.types';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (project: ProjectDetail) => void;
}

export function NewProjectModal({ open, onClose, onCreated }: Props) {
  const [form] = Form.useForm<ProjectInput>();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const values = await form.validateFields();
    setSaving(true);
    try {
      const project = await projectService.create(values);
      form.resetFields();
      onCreated(project);
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      title="New project"
      open={open}
      onCancel={onClose}
      onOk={submit}
      okText="Create project"
      confirmLoading={saving}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" requiredMark={false} style={{ marginTop: 16 }}>
        <Form.Item name="name" label="Project name" rules={[{ required: true, message: 'Give the project a name' }]}>
          <Input placeholder="e.g. Plant 4 — Electrical drawings" maxLength={200} />
        </Form.Item>
        <Form.Item name="clientName" label="Shared by (shown to viewers)">
          <Input placeholder="e.g. Nexsys Automations" maxLength={200} />
        </Form.Item>
        <Form.Item name="description" label="Description shown to viewers">
          <Input.TextArea rows={3} maxLength={2000} />
        </Form.Item>
      </Form>
    </Modal>
  );
}

export default NewProjectModal;
