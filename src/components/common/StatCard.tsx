export default function StatCard({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #E4E4E7', borderRadius: 14, padding: '18px 20px' }}>
      <div className="muted" style={{ fontSize: 13 }}>
        {label}
      </div>
      <div className="stat-value">{value}</div>
    </div>
  );
}
