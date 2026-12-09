'use client';

import React from 'react';
import { Avatar, Badge, Button, Dropdown, Input, Layout, Menu, Skeleton } from 'antd';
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
      <Layout style={{ height: '100vh', overflow: 'hidden' }}>
        <Sider width={224} breakpoint="lg" collapsedWidth={0} style={{ padding: '12px 10px 6px', height: '100vh', overflow: 'auto' }}>
          <div style={{ padding: '0 6px 18px' }}>
            <Skeleton.Input active size="small" style={{ width: 120, background: colors.graphite2 }} />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: '0 6px' }}>
            <Skeleton.Button active block size="small" style={{ background: colors.graphite2 }} />
            <Skeleton.Button active block size="small" style={{ background: colors.graphite2 }} />
          </div>
        </Sider>
        <Layout style={{ height: '100vh', overflow: 'hidden' }}>
          <Header
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '0 20px',
              borderBottom: `1px solid ${colors.border}`,
              height: 54,
              flexShrink: 0,
            }}
          >
            <Skeleton.Input active size="small" style={{ width: 280 }} />
            <Skeleton.Avatar active size="small" />
          </Header>
          <Content style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 20px 24px' }}>
            <Skeleton active paragraph={{ rows: 6 }} />
          </Content>
        </Layout>
      </Layout>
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
    <Layout style={{ height: '100vh', overflow: 'hidden' }}>
      <Sider width={224} breakpoint="lg" collapsedWidth={0} style={{ padding: '12px 10px 6px', height: '100vh', overflow: 'auto' }}>
        <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '0 6px 16px' }}>
            <Link href="/projects" aria-label="Scanova home">
              <Logo dark />
            </Link>
          </div>
          <Menu
            theme="dark"
            mode="inline"
            selectedKeys={[selected]}
            style={{ borderInlineEnd: 0, flex: 1 }}
            items={adminMenuItems}
          />
          <div style={{ paddingTop: 4, borderTop: `1px solid ${colors.graphite2}` }}>
            <Button
              type="text"
              block
              size="small"
              aria-label="Help & Support"
              icon={<HelpCircle size={14} />}
              style={{
                color: '#D4D4D8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-start',
                gap: 6,
                padding: '0 6px',
                height: 26,
                fontSize: 12,
              }}
            >
              Help &amp; Support
            </Button>
          </div>
        </div>
      </Sider>

      <Layout style={{ height: '100vh', overflow: 'hidden' }}>
        <Header
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '0 20px',
            borderBottom: `1px solid ${colors.border}`,
            height: 54,
            flexShrink: 0,
          }}
        >
          <Input
            type="search"
            name="global-project-search"
            autoComplete="off"
            readOnly
            onFocus={(e) => e.currentTarget.removeAttribute('readonly')}
            prefix={<Search size={15} color={colors.muted} />}
            placeholder="Search projects and files"
            aria-label="Search projects and files"
            style={{ maxWidth: 380, background: colors.bg, border: 0 }}
            onPressEnter={(e) => {
              const q = (e.target as HTMLInputElement).value.trim();
              router.push(q ? `/projects?q=${encodeURIComponent(q)}` : '/projects');
            }}
          />
          <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 2 }}>
            <Badge dot offset={[-6, 6]}>
              <Button type="text" size="small" aria-label="Notifications" icon={<Bell size={18} />} />
            </Badge>
            <span style={{ width: 1, height: 22, background: colors.border, margin: '0 6px' }} />
            <Dropdown
              trigger={['click']}
              menu={{
                items: [
                  { key: 'email', label: user?.email ?? '', disabled: true },
                  { type: 'divider' },
                  { key: 'logout', icon: <LogOut size={15} />, label: 'Log out' },
                ],
                onClick: ({ key }) => {
                  if (key === 'logout') {
                    authService.logout();
                    router.replace('/login');
                  }
                },
              }}
            >
              <Button type="text" style={{ height: 40, padding: '0 8px', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Avatar size={28} style={{ background: colors.graphite, fontSize: 12 }}>{initials}</Avatar>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', lineHeight: 1.15 }}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{user?.name ?? 'Admin'}</span>
                  <span className="muted" style={{ fontSize: 11, fontWeight: 400 }}>
                    Workspace owner
                  </span>
                </span>
                <ChevronDown size={14} color={colors.muted} />
              </Button>
            </Dropdown>
          </div>
        </Header>
        <Content style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '16px 20px 24px' }}>{children}</Content>
      </Layout>
    </Layout>
  );
}

export default MainLayout;
