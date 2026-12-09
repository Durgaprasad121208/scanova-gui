'use client';

import React, { useEffect } from 'react';
import { App } from 'antd';
import type { MessageInstance } from 'antd/es/message/interface';
import type { NotificationInstance } from 'antd/es/notification/interface';

let messageApi: MessageInstance | null = null;
let notificationApi: NotificationInstance | null = null;

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const { message, notification } = App.useApp();

  useEffect(() => {
    messageApi = message;
    notificationApi = notification;
  }, [message, notification]);

  return React.createElement(React.Fragment, null, children);
}

export const notify = {
  success: (content: string, duration = 3) => messageApi?.success(content, duration),
  error: (content: string, duration = 4) => messageApi?.error(content, duration),
  info: (content: string, duration = 3) => messageApi?.info(content, duration),
  warning: (content: string, duration = 3.5) => messageApi?.warning(content, duration),
  toast: {
    success: (title: string, description?: string) =>
      notificationApi?.success({ title, description, placement: 'bottomRight', duration: 3.5 }),
    error: (title: string, description?: string) =>
      notificationApi?.error({ title, description, placement: 'bottomRight', duration: 4.5 }),
    info: (title: string, description?: string) =>
      notificationApi?.info({ title, description, placement: 'bottomRight', duration: 3.5 }),
    warning: (title: string, description?: string) =>
      notificationApi?.warning({ title, description, placement: 'bottomRight', duration: 4 }),
  },
};

export default notify;
