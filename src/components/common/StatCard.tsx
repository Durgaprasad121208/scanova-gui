'use client';

import { Skeleton } from 'antd';

export default function StatCard({
  label,
  value,
  loading = false,
}: {
  label: string;
  value: React.ReactNode;
  loading?: boolean;
}) {
  return (
    <div style={{ background: '#fff', border: '1px solid #E4E4E7', borderRadius: 10, padding: '12px 16px' }}>
      <div className="muted" style={{ fontSize: 12 }}>
        {label}
      </div>
      {loading ? (
        <div style={{ marginTop: 4 }}>
          <Skeleton.Input active size="small" style={{ width: 64, height: 24 }} />
        </div>
      ) : (
        <div className="stat-value">{value}</div>
      )}
    </div>
  );
}
