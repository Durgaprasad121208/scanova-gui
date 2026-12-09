'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Form, Input } from 'antd';
import Logo from '@/components/common/Logo';
import { errorMessage } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import { authService } from '../services/authService';

export function Login() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  const onFinish = async (values: { email: string; password: string }) => {
    setLoading(true);
    try {
      await authService.login(values.email, values.password);
      router.replace('/projects');
    } catch (e) {
      notify.error(errorMessage(e, 'Could not sign in'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ width: '100%', maxWidth: 360, background: '#fff', borderRadius: 14, padding: 24, border: '1px solid #E4E4E7' }}>
        <Logo />
        <h1 style={{ margin: '20px 0 4px', fontSize: 20 }}>Sign in</h1>
        <p className="muted" style={{ margin: '0 0 18px', fontSize: 13 }}>
          Admin console for projects and scanners.
        </p>
        <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
          <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Enter your email' }]}>
            <Input autoComplete="email" />
          </Form.Item>
          <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter your password' }]}>
            <Input.Password autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" block loading={loading}>
            Sign in
          </Button>
        </Form>
      </div>
    </div>
  );
}

export default Login;
