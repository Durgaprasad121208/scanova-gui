'use client';

import { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { App, Button, Dropdown, Segmented, Skeleton, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import { MoreHorizontal, Plus } from 'lucide-react';
import StatCard from '@/components/common/StatCard';
import StatusPill, { projectState } from '@/components/common/StatusPill';
import { errorMessage } from '@/lib/api';
import { formatBytes, timeAgo } from '@/lib/format';
import { notify } from '@/lib/utils/notification';
import { projectService } from '../services/projectService';
import type { DashboardSummary, ProjectSummary } from '../types/project.types';
import { NewProjectModal } from './Modals/NewProjectModal';

type Filter = 'all' | 'draft' | 'encrypted' | 'live';

function ProjectsView() {
  const router = useRouter();
  const query = (useSearchParams().get('q') ?? '').toLowerCase();
  const { modal } = App.useApp();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>('all');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [list, dash] = await Promise.all([projectService.list(), projectService.dashboard()]);
      setProjects(list);
      setSummary(dash);
    } catch (e) {
      notify.error(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const counts = useMemo(
    () => ({
      draft: projects.filter((p) => p.status === 'DRAFT').length,
      encrypted: projects.filter((p) => p.status === 'ENCRYPTED' && p.scannerStatus !== 'LIVE').length,
      live: projects.filter((p) => p.scannerStatus === 'LIVE').length,
    }),
    [projects],
  );

  const visible = projects.filter((p) => {
    if (query && !`${p.name} ${p.clientName ?? ''}`.toLowerCase().includes(query)) return false;
    if (filter === 'draft') return p.status === 'DRAFT';
    if (filter === 'encrypted') return p.status === 'ENCRYPTED' && p.scannerStatus !== 'LIVE';
    if (filter === 'live') return p.scannerStatus === 'LIVE';
    return true;
  });

  const remove = (p: ProjectSummary) =>
    modal.confirm({
      title: `Delete “${p.name}”?`,
      content: 'All its files and its scanner will be deleted. People with the code will no longer be able to open it.',
      okText: 'Delete project',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await projectService.remove(p.id);
          notify.success('Project deleted');
          load();
        } catch (e) {
          notify.error(errorMessage(e));
        }
      },
    });

  const columns: TableColumnsType<ProjectSummary> = [
    {
      title: 'Project',
      key: 'name',
      render: (_, p) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div
            style={{
              width: 38,
              height: 38,
              borderRadius: 9,
              background: '#ECFCCB',
              color: '#3F6212',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 600,
            }}
          >
            {p.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <Link href={`/projects/${p.id}`} style={{ color: '#18181B', fontWeight: 600 }}>
              {p.name}
            </Link>
            {p.clientName && (
              <div className="muted" style={{ fontSize: 13 }}>
                {p.clientName}
              </div>
            )}
          </div>
        </div>
      ),
    },
    { title: 'Files', key: 'files', render: (_, p) => `${p.fileCount} · ${formatBytes(p.totalBytes)}` },
    { title: 'Status', key: 'status', render: (_, p) => <StatusPill state={projectState(p.status, p.scannerStatus)} /> },
    { title: 'Scans', dataIndex: 'scans', render: (v: number) => v || '—' },
    { title: 'Updated', dataIndex: 'updatedAt', render: (v: string) => <span className="muted">{timeAgo(v)}</span> },
    {
      title: <span style={{ position: 'absolute', left: -9999 }}>Actions</span>,
      key: 'actions',
      align: 'right',
      render: (_, p) => (
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'open', label: 'Open' },
              ...(p.status === 'ENCRYPTED' ? [{ key: 'scanner', label: 'Scanner' }] : []),
              { type: 'divider' as const },
              { key: 'delete', label: 'Delete', danger: true },
            ],
            onClick: ({ key }) => {
              if (key === 'open') router.push(`/projects/${p.id}`);
              if (key === 'scanner') router.push(`/projects/${p.id}/scanner`);
              if (key === 'delete') remove(p);
            },
          }}
        >
          <Button aria-label="More actions" icon={<MoreHorizontal size={16} />} />
        </Dropdown>
      ),
    },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">
            Create a project, add files, lock it with a password, then share it as a scanner.
          </p>
        </div>
        <Button type="primary" icon={<Plus size={15} color="#A3E635" />} onClick={() => setCreating(true)}>
          New project
        </Button>
      </div>

      <div className="stat-grid">
        <StatCard label="Projects" value={summary?.projects ?? '—'} loading={loading && !summary} />
        <StatCard label="Encrypted" value={summary?.encryptedProjects ?? '—'} loading={loading && !summary} />
        <StatCard label="Live scanners" value={summary?.liveScanners ?? '—'} loading={loading && !summary} />
        <StatCard label="Scans · last 7 days" value={summary?.scansLast7Days ?? '—'} loading={loading && !summary} />
      </div>

      <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
        <Segmented<Filter>
          size="small"
          value={filter}
          onChange={setFilter}
          style={{ alignSelf: 'flex-start' }}
          options={[
            { value: 'all', label: `All · ${projects.length}` },
            { value: 'draft', label: `Draft · ${counts.draft}` },
            { value: 'encrypted', label: `Encrypted · ${counts.encrypted}` },
            { value: 'live', label: `Scanner live · ${counts.live}` },
          ]}
        />
      </div>

      <div style={{ background: '#fff', border: '1px solid #E4E4E7', borderRadius: 12, overflow: 'hidden' }}>
        {loading && projects.length === 0 ? (
          <div style={{ padding: 16 }}>
            <Skeleton active paragraph={{ rows: 5 }} />
          </div>
        ) : (
          <Table<ProjectSummary>
            rowKey="id"
            columns={columns}
            dataSource={visible}
            loading={loading}
            pagination={{ pageSize: 20, hideOnSinglePage: true }}
            scroll={{ x: 760 }}
            locale={{ emptyText: query ? 'No projects match your search' : 'No projects yet. Create your first one.' }}
          />
        )}
      </div>

      <NewProjectModal
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(p) => {
          setCreating(false);
          router.push(`/projects/${p.id}`);
        }}
      />
    </div>
  );
}

export function Projects() {
  return (
    <Suspense>
      <ProjectsView />
    </Suspense>
  );
}

export default Projects;
