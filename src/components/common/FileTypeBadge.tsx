import { fileExtension } from '@/lib/format';

const COLORS: Record<string, [string, string]> = {
  PDF: ['#FDECEC', '#B42318'],
  DWG: ['#E8F1FF', '#1D4ED8'],
  DXF: ['#E8F1FF', '#1D4ED8'],
  XLS: ['#E3F5EC', '#0F6B43'],
  XLSX: ['#E3F5EC', '#0F6B43'],
  CSV: ['#E3F5EC', '#0F6B43'],
  DOC: ['#E8F1FF', '#1E40AF'],
  DOCX: ['#E8F1FF', '#1E40AF'],
  MP4: ['#F3E8FF', '#6B21A8'],
  MOV: ['#F3E8FF', '#6B21A8'],
  ZIP: ['#FFF1D6', '#7A4A00'],
  PNG: ['#E6F7F8', '#0E6670'],
  JPG: ['#E6F7F8', '#0E6670'],
  JPEG: ['#E6F7F8', '#0E6670'],
};

export default function FileTypeBadge({ name, size = 40 }: { name: string; size?: number }) {
  const ext = fileExtension(name);
  const [bg, fg] = COLORS[ext] ?? ['#F4F4F5', '#3F3F46'];
  return (
    <span
      aria-hidden
      style={{
        width: size,
        height: size,
        borderRadius: 10,
        background: bg,
        color: fg,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: 11,
        fontWeight: 700,
        flexShrink: 0,
      }}
    >
      {ext}
    </span>
  );
}
