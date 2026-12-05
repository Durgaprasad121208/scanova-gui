'use client';

import React from 'react';
import { Avatar, Badge, Button, Dropdown, Input, Layout, Menu, Spin } from 'antd';
import { Bell, ChevronDown, HelpCircle, LogOut, Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import Logo from '@/components/common/Logo';
import { adminMenuItems } from '@/data/menuConfig';
import { authService } from '@/features/auth';
import { useAdminGuard } from '@/hooks/useAdminGuard';
import { colors } from '@/providers/theme/themeConfig';

const { Sider, Header, Content } = Layout;

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { ready, user } = useAdminGuard();
  const pathname = usePathname();
  const router = useRouter();

  if (!ready) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Spin size="large" />
      </div>
    );
  }

  const selected = pathname.startsWith('/scanners') ? 'scanners' : 'projects';
  const initials = (user?.name ?? 'Admin')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider width={248} breakpoint="lg" collapsedWidth={0} style={{ padding: '20px 12px' }}>
        <div style={{ padding: '0 8px 24px' }}>
          <Link href="/projects" aria-label="Scanova home">
            <Logo dark />
          </Link>
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[selected]}
          style={{ borderInlineEnd: 0 }}
          items={adminMenuItems}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            padding: '0 32px',
            borderBottom: `1px solid ${colors.border}`,
            height: 68,
          }}
        >
          <Input
            prefix={<Search size={16} color={colors.muted} />}
            placeholder="Search projects and files"
            aria-label="Search projects and files"
            style={{ maxWidth: 420, background: colors.bg, border: 0 }}
            onPressEnter={(e) => {
              const q = (e.target as HTMLInputElement).value.trim();
              router.push(q ? `/projects?q=${encodeURIComponent(q)}` : '/projects');
            }}
          />
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4 }}>
            <Button type="text" aria-label="Help" icon={<HelpCircle size={20} />} />
            <Badge dot offset={[-8, 8]}>
              <Button type="text" aria-label="Notifications" icon={<Bell size={20} />} />
            </Badge>
            <span style={{ width: 1, height: 28, background: colors.border, margin: '0 8px' }} />
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'email', label: user?.email ?? '', disabled: true },
                  { type: 'divider' },
                  { key: 'logout', icon: <LogOut size={16} />, label: 'Log out' },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') {
                    authService.logout();
                    router.replace('/login');
                  }
                },
              }}
            >
              <Button type="text" style={{ height: 48, display: 'flex', alignItems: 'center', gap: 10 }}>
                <Avatar style={{ background: colors.graphite }}>{initials}</Avatar>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.2 }}>
                  <span style={{ fontWeight: 600 }}>{user?.name ?? 'Admin'}</span>
                  <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
                    Workspace owner
                  </span>
                </span>
                <ChevronDown size={16} color={colors.muted} />
              </Button>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ padding: '28px 32px 48px' }}>{children}</Content>
      </Layout>
    </Layout>
  );
}

export default MainLayout;
