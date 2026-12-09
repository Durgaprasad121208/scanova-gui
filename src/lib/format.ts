import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, i);
  return `${value >= 100 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

export function timeAgo(iso: string | null | undefined): string {
  return iso ? dayjs(iso).fromNow() : '—';
}

export function formatDate(iso: string | null | undefined): string {
  return iso ? dayjs(iso).format('D MMM YYYY') : '—';
}

export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot < 0 ? 'FILE' : name.slice(dot + 1).toUpperCase().slice(0, 4);
}

export type FileKind = 'pdf' | 'image' | 'video' | 'audio' | 'text' | 'other';

/** Matches the types the API is willing to show inline. */
export function fileKind(contentType: string | null | undefined): FileKind {
  const t = (contentType ?? '').toLowerCase();
  if (t === 'application/pdf') return 'pdf';
  if (['image/png', 'image/jpeg', 'image/gif', 'image/webp'].includes(t)) return 'image';
  if (['video/mp4', 'video/webm'].includes(t)) return 'video';
  if (['audio/mpeg', 'audio/wav', 'audio/ogg'].includes(t)) return 'audio';
  if (t === 'text/plain') return 'text';
  return 'other';
}

/** Rough grouping for the viewer's filter chips. */
export function fileGroup(name: string, contentType: string | null): 'documents' | 'drawings' | 'media' | 'other' {
  const ext = fileExtension(name).toLowerCase();
  const t = (contentType ?? '').toLowerCase();
  if (['dwg', 'dxf', 'dgn', 'step', 'stp', 'iges'].includes(ext)) return 'drawings';
  if (t.startsWith('image/') || t.startsWith('video/') || t.startsWith('audio/')) return 'media';
  if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'csv'].includes(ext)) return 'documents';
  return 'other';
}

/** Works out the scanner id from a scanned/pasted value: a full link or just the id. */
export function slugFromScan(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  try {
    const url = new URL(text.includes('://') ? text : `https://${text}`);
    const match = url.pathname.match(/\/s\/([A-Za-z0-9]+)/);
    if (match) return match[1];
  } catch {
    /* not a URL */
  }
  return /^[A-Za-z0-9]{6,40}$/.test(text) ? text : null;
}

export function getShareUrl(slug: string): string {
  if (typeof window !== 'undefined') {
    return `${window.location.origin}/s/${slug}`;
  }
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? '').replace(/\/$/, '');
  return appUrl ? `${appUrl}/s/${slug}` : `/s/${slug}`;
}
