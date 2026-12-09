'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Form, Input } from 'antd';
import { ArrowRight, FolderLock, Lock, Mail, QrCode, ShieldCheck } from 'lucide-react';
import Logo from '@/components/common/Logo';
import { errorMessage } from '@/lib/api';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';
import { authService } from '../services/authService';
import './Login.css';

const FEATURES = [
  {
    icon: ShieldCheck,
    title: 'AES-256 encrypted projects',
    desc: 'Files stay locked until viewers enter your password.',
  },
  {
    icon: FolderLock,
    title: 'Structured folders & subfolders',
    desc: 'Organize drawings, manuals, and media cleanly.',
  },
  {
    icon: QrCode,
    title: 'Instant QR scanners',
    desc: 'Share printable codes or links with scan analytics.',
  },
];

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
    <div className="login-shell">
      {/* Desktop / Tablet Brand Panel */}
      <aside className="login-brand">
        <div style={{ position: 'relative', zIndex: 1 }}>
          <Logo dark />
        </div>

        <div className="login-brand-body">
          <span className="login-badge">
            <ShieldCheck size={12} /> Admin Console
          </span>
          <h1 className="login-headline">
            Secure file sharing,
            <br />
            <span style={{ color: colors.lime }}>unlocked by QR.</span>
          </h1>
          <p className="login-lead">
            Create password-protected project rooms, organize files in folders, and distribute access with custom QR
            scanners.
          </p>
          <div className="login-features">
            {FEATURES.map((f) => {
              const Icon = f.icon;
              return (
                <div key={f.title} className="login-feature-item">
                  <span className="login-feature-icon">
                    <Icon size={15} />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: '#FFFFFF' }}>{f.title}</div>
                    <div style={{ fontSize: 11.5, color: '#A1A1AA' }}>{f.desc}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ position: 'relative', zIndex: 1, fontSize: 11.5, color: '#71717A' }}>
          Scanova · Encrypted project distribution
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="login-mobile-header">
        <Logo dark />
        <span className="login-badge" style={{ margin: 0 }}>
          <ShieldCheck size={12} /> Admin
        </span>
      </header>

      {/* Form Panel */}
      <main className="login-form-pane">
        <div className="login-card">
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: colors.graphite }}>Sign in</h2>
            <p className="muted" style={{ margin: '4px 0 0', fontSize: 12.5 }}>
              Enter your workspace credentials to manage projects and scanners.
            </p>
          </div>

          <Form layout="vertical" onFinish={onFinish} requiredMark={false}>
            <Form.Item
              name="email"
              label="Email"
              rules={[{ required: true, type: 'email', message: 'Enter a valid email' }]}
              style={{ marginBottom: 12 }}
            >
              <Input
                autoComplete="email"
                placeholder="admin@scanova.local"
                prefix={<Mail size={14} color={colors.muted} />}
              />
            </Form.Item>

            <Form.Item
              name="password"
              label="Password"
              rules={[{ required: true, message: 'Enter your password' }]}
              style={{ marginBottom: 16 }}
            >
              <Input.Password
                autoComplete="current-password"
                placeholder="••••••••"
                prefix={<Lock size={14} color={colors.muted} />}
              />
            </Form.Item>

            <Button type="primary" htmlType="submit" block loading={loading}>
              Sign in
            </Button>
          </Form>

          <div className="login-footer-link">
            <span className="muted">Have a scanner code?</span>
            <Link
              href="/open"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontWeight: 600,
                color: colors.limeDark,
              }}
            >
              Open project <ArrowRight size={13} />
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}

export default Login;
