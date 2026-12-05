'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { App, Button, Input, Upload } from 'antd';
import { Camera, Link2, QrCode, ShieldCheck } from 'lucide-react';
import Logo from '@/components/common/Logo';
import { slugFromScan } from '@/lib/format';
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
  const { message } = App.useApp();
  const [link, setLink] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const scannerRef = useRef<Html5QrcodeInstance | null>(null);

  const go = (value: string) => {
    const slug = slugFromScan(value);
    if (!slug) {
      message.error('That doesn’t look like a Scanova code or link.');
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
      message.error('Couldn’t open the camera. Check that this site is allowed to use it.');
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
      message.error('No code found in that image. Try a clearer screenshot or photo.');
    } finally {
      reader.clear();
    }
  };

  const card = { background: '#fff', border: `1px solid ${colors.border}`, borderRadius: 20, padding: 24, display: 'flex', flexDirection: 'column' as const, gap: 12 };
  const iconTile = { width: 44, height: 44, borderRadius: 12, background: colors.limeTint, display: 'flex', alignItems: 'center', justifyContent: 'center' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: colors.bg }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '16px clamp(16px, 4vw, 40px)', background: '#fff', borderBottom: `1px solid ${colors.border}` }}>
        <Logo />
        <span className="muted" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <ShieldCheck size={16} color={colors.limeDark} /> Secure file sharing
        </span>
      </header>

      <main style={{ flex: 1, width: '100%', maxWidth: 1080, margin: '0 auto', padding: 'clamp(24px, 5vw, 56px) clamp(16px, 4vw, 32px)', display: 'flex', flexDirection: 'column', gap: 32 }}>
        <div style={{ textAlign: 'center' }}>
          <h1 style={{ margin: 0, fontSize: 'clamp(28px, 4vw, 40px)', fontWeight: 600 }}>Open a Scanova project</h1>
          <p className="muted" style={{ margin: '10px auto 0', maxWidth: 560, fontSize: 16, lineHeight: 1.55 }}>
            On a laptop? Upload the QR image you received, hold it up to your webcam, or paste the link.
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 20, alignItems: 'stretch' }}>
          <div style={{ flex: '999 1 420px', display: 'flex' }}>
            <Upload.Dragger
              accept="image/*"
              showUploadList={false}
              beforeUpload={(file) => {
                readImage(file);
                return false;
              }}
              style={{ background: '#F7FEE7', borderColor: '#84CC16', borderRadius: 20, width: '100%' }}
            >
              <div style={{ padding: '32px 16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 64, height: 64, borderRadius: 18, background: colors.graphite, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <QrCode size={30} color={colors.lime} />
                </span>
                <span className="display" style={{ fontWeight: 600, fontSize: 22 }}>Upload the QR image</span>
                <span className="muted" style={{ fontSize: 14, lineHeight: 1.5 }}>
                  Drag a screenshot or photo of the scanner here, or{' '}
                  <span style={{ color: colors.limeDark, fontWeight: 600 }}>browse files</span>
                </span>
                <span className="muted" style={{ fontSize: 12 }}>PNG, JPG or SVG</span>
              </div>
            </Upload.Dragger>
          </div>

          <div style={{ flex: '1 1 320px', display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={card}>
              <span style={iconTile}><Camera size={22} color={colors.limeDeep} /></span>
              <h2 style={{ margin: 0, fontSize: 18 }}>Scan with webcam</h2>
              <p className="muted" style={{ margin: 0, fontSize: 14, lineHeight: 1.5 }}>
                Hold the printed code or your phone screen up to the camera.
              </p>
              <div id={CAMERA_ID} style={{ width: '100%', borderRadius: 12, overflow: 'hidden', display: cameraOn ? 'block' : 'none' }} />
              <Button size="large" onClick={cameraOn ? stopCamera : startCamera}>
                {cameraOn ? 'Turn off camera' : 'Turn on camera'}
              </Button>
            </div>
            <div style={card}>
              <span style={iconTile}><Link2 size={22} color={colors.limeDeep} /></span>
              <h2 style={{ margin: 0, fontSize: 18 }}>Paste the link</h2>
              <div style={{ display: 'flex', gap: 8 }}>
                <Input size="large" placeholder="https://…/s/…" aria-label="Project link" value={link} onChange={(e) => setLink(e.target.value)} onPressEnter={() => go(link)} />
                <Button type="primary" size="large" onClick={() => go(link)}>Open</Button>
              </div>
            </div>
          </div>
        </div>

        <p className="muted" style={{ margin: 0, textAlign: 'center', fontSize: 14 }}>
          Have the code on your phone? Scanning it with the phone camera or Google Lens works too.
        </p>
      </main>
    </div>
  );
}

export default OpenProject;
