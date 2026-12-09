'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Input, Upload } from 'antd';
import { Camera, Link2, QrCode, ShieldCheck } from 'lucide-react';
import Logo from '@/components/common/Logo';
import { slugFromScan } from '@/lib/format';
import { notify } from '@/lib/utils/notification';
import { colors } from '@/providers/theme/themeConfig';

const CAMERA_ID = 'scanova-camera';

type Html5QrcodeInstance = {
  start: (...args: unknown[]) => Promise<unknown>;
  stop: () => Promise<void>;
  scanFile: (file: File, showImage?: boolean) => Promise<string>;
  clear: () => void;
  isScanning?: boolean;
};

/**
 * For viewers on a laptop: upload the QR image, use the webcam, or paste the link.
 * Phones can simply scan with the camera or Google Lens, which opens /s/{slug} directly.
 */
export function OpenProject() {
  const router = useRouter();
  const [link, setLink] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const scannerRef = useRef<Html5QrcodeInstance | null>(null);

  const go = (value: string) => {
    const slug = slugFromScan(value);
    if (!slug) {
      notify.error('That doesn’t look like a Scanova code or link.');
      return false;
    }
    router.push(`/s/${slug}`);
    return true;
  };

  const stopCamera = async () => {
    const s = scannerRef.current;
    scannerRef.current = null;
    if (s?.isScanning) await s.stop().catch(() => undefined);
    s?.clear();
    setCameraOn(false);
  };

  useEffect(() => () => void stopCamera(), []); // stop the webcam when leaving the page

  const startCamera = async () => {
    setCameraOn(true);
    const { Html5Qrcode } = await import('html5-qrcode');
    // Wait a frame so the camera box is in the page.
    await new Promise((r) => requestAnimationFrame(r));
    const scanner = new Html5Qrcode(CAMERA_ID) as unknown as Html5QrcodeInstance;
    scannerRef.current = scanner;
    try {
      await scanner.start(
        { facingMode: 'user' },
        { fps: 10, qrbox: 240 },
        (text: string) => {
          stopCamera();
          go(text);
        },
        () => undefined,
      );
    } catch {
      notify.error('Couldn’t open the camera. Check that this site is allowed to use it.');
      stopCamera();
    }
  };

  const readImage = async (file: File) => {
    const { Html5Qrcode } = await import('html5-qrcode');
    const holderId = 'scanova-file-reader';
    let holder = document.getElementById(holderId);
    if (!holder) {
      holder = document.createElement('div');
      holder.id = holderId;
      holder.style.display = 'none';
      document.body.appendChild(holder);
    }
    const reader = new Html5Qrcode(holderId) as unknown as Html5QrcodeInstance;
    try {
      const text = await reader.scanFile(file, false);
      go(text);
    } catch {
      notify.error('No code found in that image. Try a clearer screenshot or photo.');
    } finally {
      reader.clear();
    }
  };

  const card = { background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 14, padding: 16, display: 'flex', flexDirection: 'column' as const, gap: 10 };
  const iconTile = { width: 36, height: 36, borderRadius: 10, background: colors.limeTint, display: 'flex', alignItems: 'center', justifyContent: 'center' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: colors.bg }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '12px clamp(16px, 4vw, 32px)', background: '#fff', borderBottom: `1px solid ${colors.border}` }}>
        <Logo />
        <span className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
          <ShieldCheck size={15} color={colors.limeDark} /> Secure file sharing
        </span>
      </header>

      <main style={{ flex: 1, width: '100%', maxWidth: 960, margin: '0 auto', padding: 'clamp(16px, 4vw, 32px) clamp(14px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(22px, 3vw, 30px)', fontWeight: 600 }}>Open a Scanova project</h1>
          <p className="muted" style={{ margin: '6px auto 0', maxWidth: 520, fontSize: 13, lineHeight: 1.45 }}>
            On a laptop? Upload the QR image you received, hold it up to your webcam, or paste the link.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, alignItems: 'stretch' }}>
          <div style={{ flex: '999 1 380px', display: 'flex' }}>
            <Upload.Dragger
              accept="image/*"
              showUploadList={false}
              beforeUpload={(file) => {
                readImage(file);
                return false;
              }}
              style={{ background: '#F7FEE7', borderColor: '#84CC16', borderRadius: 14, width: '100%' }}
            >
              <div style={{ padding: '20px 12px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
                <span style={{ width: 52, height: 52, borderRadius: 14, background: colors.graphite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <QrCode size={24} color={colors.lime} />
                </span>
                <span className="display" style={{ fontWeight: 600, fontSize: 18 }}>Upload the QR image</span>
                <span className="muted" style={{ fontSize: 13, lineHeight: 1.45 }}>
                  Drag a screenshot or photo of the scanner here, or{' '}
                  <span style={{ color: colors.limeDark, fontWeight: 600 }}>browse files</span>
                </span>
                <span className="muted" style={{ fontSize: 11 }}>PNG, JPG or SVG</span>
              </div>
            </Upload.Dragger>
          </div>

          <div style={{ flex: '1 1 300px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={card}>
              <span style={iconTile}><Camera size={18} color={colors.limeDeep} /></span>
              <h2 style={{ margin: 0, fontSize: 15 }}>Scan with webcam</h2>
              <p className="muted" style={{ margin: 0, fontSize: 13, lineHeight: 1.45 }}>
                Hold the printed code or your phone screen up to the camera.
              </p>
              <div id={CAMERA_ID} style={{ width: '100%', borderRadius: 10, overflow: 'hidden', display: cameraOn ? 'block' : 'none' }} />
              <Button onClick={cameraOn ? stopCamera : startCamera}>
                {cameraOn ? 'Turn off camera' : 'Turn on camera'}
              </Button>
            </div>
            <div style={card}>
              <span style={iconTile}><Link2 size={18} color={colors.limeDeep} /></span>
              <h2 style={{ margin: 0, fontSize: 15 }}>Paste the link</h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <Input placeholder="https://…/s/…" aria-label="Project link" value={link} onChange={(e) => setLink(e.target.value)} onPressEnter={() => go(link)} />
                <Button type="primary" onClick={() => go(link)}>Open</Button>
              </div>
            </div>
          </div>
        </div>

        <p className="muted" style={{ margin: 0, textAlign: 'center', fontSize: 12 }}>
          Have the code on your phone? Scanning it with the phone camera or Google Lens works too.
        </p>
      </main>
    </div>
  );
}

export default OpenProject;
