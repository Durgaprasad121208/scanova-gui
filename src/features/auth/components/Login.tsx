'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { App, Button, Form, Input } from 'antd';
import Logo from '@/components/common/Logo';
import { errorMessage } from '@/lib/api';
import { authService } from '../services/authService';

export function Login() {
  const router = useRouter();
  const { message } = App.useApp();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      await authService.login(values.email, values.password);
      router.replace('/projects');
    } catch (e) {
      message.error(errorMessage(e, 'Could not sign in'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
      <div style={{ width: '100%', maxWidth: 400, background: '#fff', borderRadius: 20, padding: 32, border: '1px solid #E4E4E7' }}>
        <Logo />
        <h1 style={{ margin: '28px 0 4px', fontSize: 26 }}>Sign in</h1>
        <p className="muted" style={{ margin: '0 0 24px' }}>
          Admin console for projects and scanners.
        </p>
        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Enter your email' }]}>
            <Input autoComplete="email" size="large" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter your password' }]}>
            <Input.Password autoComplete="current-password" size="large" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={loading}>
            Sign in
          </Button>
        </Form>
      </div>
    </div>
  );
}

export default Login;
