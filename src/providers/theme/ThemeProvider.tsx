'use client';

import React from 'react';
import { AntdRegistry } from '@ant-design/nextjs-registry';
import { App, ConfigProvider } from 'antd';
import { NotificationProvider } from '@/lib/utils/notification';
import theme from './themeConfig';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <AntdRegistry>
      <ConfigProvider theme={theme}>
        <App message={{ maxCount: 3, duration: 3 }} notification={{ placement: 'bottomRight', maxCount: 3 }}>
          <NotificationProvider>{children}</NotificationProvider>
        </App>
      </ConfigProvider>
    </AntdRegistry>
  );
}

export default ThemeProvider;
