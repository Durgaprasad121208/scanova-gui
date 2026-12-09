'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button, Skeleton } from 'antd';
import { ArrowLeft, ChevronLeft, ChevronRight, Download, ExternalLink, ZoomIn, ZoomOut } from 'lucide-react';
import FileTypeBadge from '@/components/common/FileTypeBadge';
import { ApiError } from '@/lib/api';
import { fileExtension, fileKind, formatBytes } from '@/lib/format';
import { clearViewerToken } from '@/lib/session';
import { colors } from '@/providers/theme/themeConfig';
import { useViewerSession } from '../hooks/useViewerSession';
import { viewerService } from '../services/viewerService';
import type { ViewerFile } from '../types/viewer.types';

export function ViewerFilePreview() {
  const { slug, fileId } = useParams<{ slug: string; fileId: string }>();
  const router = useRouter();
  const { token } = useViewerSession(slug);
  const [files, setFiles] = useState<ViewerFile[] | null>(null);
  const [zoom, setZoom] = useState(1);

  useEffect(() => {
    if (!token) return;
    viewerService
      .files(slug, token)
      .then(setFiles)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          clearViewerToken(slug);
          router.replace(`/s/${slug}`);
        } else {
          setFiles([]);
        }
      });
  }, [slug, token, router]);

  useEffect(() => setZoom(1), [fileId]);

  const index = files?.findIndex((f) => f.id === fileId) ?? -1;
  const file = index >= 0 ? files![index] : null;

  if (!token || files === null) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#09090B', color: '#fff' }}>
        <header style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 18px', background: colors.graphite, borderBottom: `1px solid ${colors.graphite2}` }}>
          <Skeleton.Button active size="small" style={{ width: 90, background: colors.graphite2 }} />
          <Skeleton.Input active size="small" style={{ width: 200, background: colors.graphite2 }} />
        </header>
        <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
          <Skeleton.Node active style={{ width: 'min(760px, 90vw)', height: '65vh', background: colors.graphite }} />
        </main>
      </div>
    );
  }
  if (!file) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <p>This file isn’t in the project any more.</p>
        <Link href={`/s/${slug}/files`}>Back to files</Link>
      </div>
    );
  }

  const kind = fileKind(file.contentType);
  const inlineUrl = viewerService.contentUrl(slug, file.id, token);
  const downloadUrl = viewerService.contentUrl(slug, file.id, token, true);
  const prev = index > 0 ? files[index - 1] : null;
  const next = index < files.length - 1 ? files[index + 1] : null;
  const iconBtn = { background: colors.graphite2, border: 0, color: '#fff' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#09090B', color: '#fff' }}>
      <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, padding: '12px clamp(12px, 3vw, 24px)', background: colors.graphite, borderBottom: `1px solid ${colors.graphite2}` }}>
        <Link href={`/s/${slug}/files`}>
          <Button icon={<ArrowLeft size={16} />} style={iconBtn}>
            All files
          </Button>
        </Link>
        <div style={{ flex: 1, minWidth: 160 }}>
          <div style={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.name}</div>
          <div style={{ fontSize: 12, color: '#A1A1AA' }}>
            {fileExtension(file.name)} · {formatBytes(file.sizeBytes)}
          </div>
        </div>
        {kind === 'image' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, padding: 4, borderRadius: 10, background: colors.graphite2 }}>
            <Button type="text" aria-label="Zoom out" icon={<ZoomOut size={16} color="#fff" />} onClick={() => setZoom((z) => Math.max(0.25, z - 0.25))} />
            <span style={{ fontSize: 13, width: 48, textAlign: 'center' }}>{Math.round(zoom * 100)}%</span>
            <Button type="text" aria-label="Zoom in" icon={<ZoomIn size={16} color="#fff" />} onClick={() => setZoom((z) => Math.min(4, z + 0.25))} />
          </div>
        )}
        {kind === 'pdf' && (
          <a href={inlineUrl} target="_blank" rel="noreferrer">
            <Button icon={<ExternalLink size={16} />} style={iconBtn}>
              Open in new tab
            </Button>
          </a>
        )}
        <a href={downloadUrl}>
          <Button icon={<Download size={16} />} style={{ background: colors.lime, color: colors.graphite, border: 0, fontWeight: 600 }}>
            Download
          </Button>
        </a>
      </header>

      <main style={{ flex: 1, minHeight: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(12px, 3vw, 32px)', overflow: 'auto' }}>
        {kind === 'pdf' || kind === 'text' ? (
          <iframe
            key={file.id}
            src={inlineUrl}
            title={file.name}
            style={{ width: '100%', maxWidth: 1000, height: 'calc(100vh - 170px)', border: 0, borderRadius: 8, background: '#fff' }}
          />
        ) : kind === 'image' ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={file.id}
            src={inlineUrl}
            alt={file.name}
            style={{ maxWidth: zoom === 1 ? '100%' : 'none', width: zoom === 1 ? undefined : `${zoom * 100}%`, borderRadius: 6, boxShadow: '0 16px 50px rgba(0,0,0,.6)' }}
          />
        ) : kind === 'video' ? (
          <video key={file.id} src={inlineUrl} controls style={{ width: '100%', maxWidth: 1000, maxHeight: 'calc(100vh - 170px)', borderRadius: 8 }} />
        ) : kind === 'audio' ? (
          <audio key={file.id} src={inlineUrl} controls style={{ width: '100%', maxWidth: 520 }} />
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, textAlign: 'center' }}>
            <FileTypeBadge name={file.name} size={72} />
            <h2 style={{ margin: 0, fontSize: 20 }}>No preview for this file type</h2>
            <p style={{ margin: 0, color: '#A1A1AA' }}>Download it to open it on your device.</p>
            <a href={downloadUrl}>
              <Button type="primary" size="large" icon={<Download size={18} />} style={{ background: colors.lime, color: colors.graphite }}>
                Download {formatBytes(file.sizeBytes)}
              </Button>
            </a>
          </div>
        )}
      </main>

      <footer style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '10px clamp(12px, 3vw, 24px) 16px', borderTop: `1px solid ${colors.graphite2}` }}>
        <Button size="small" disabled={!prev} icon={<ChevronLeft size={15} />} style={iconBtn} onClick={() => prev && router.push(`/s/${slug}/files/${prev.id}`)}>
          Previous
        </Button>
        <span style={{ fontSize: 12, color: '#A1A1AA' }}>
          {index + 1} of {files.length}
        </span>
        <Button size="small" disabled={!next} style={iconBtn} onClick={() => next && router.push(`/s/${slug}/files/${next.id}`)}>
          Next <ChevronRight size={15} />
        </Button>
      </footer>
    </div>
  );
}

export default ViewerFilePreview;
