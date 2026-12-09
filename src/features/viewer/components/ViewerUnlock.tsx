'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Button, Checkbox, Form, Input, Skeleton } from 'antd';
import { AlertCircle, ChevronLeft, Lock } from 'lucide-react';
import { ApiError, errorMessage } from '@/lib/api';
import { cacheViewerProject, getViewerToken, saveViewerToken } from '@/lib/session';
import { colors } from '@/providers/theme/themeConfig';
import { viewerService } from '../services/viewerService';
import type { ViewerProject } from '../types/viewer.types';
import { ProjectInfoPanel } from './ProjectInfoPanel';
import { ViewerMessage } from './ViewerMessage';

export function ViewerUnlock() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const [project, setProject] = useState<ViewerProject | null>(null);
  const [loadError, setLoadError] = useState<ApiError | null>(null);
  const [step, setStep] = useState<'landing' | 'unlock'>('landing');
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (getViewerToken(slug)) {
      router.replace(`/s/${slug}/files`);
      return;
    }
    viewerService
      .summary(slug)
      .then((p) => {
        setProject(p);
        cacheViewerProject(slug, p);
      })
      .catch((e) => setLoadError(e instanceof ApiError ? e : new ApiError(0, 'ERROR', errorMessage(e))));
  }, [slug, router]);

  if (loadError) {
    return loadError.code === 'SCANNER_PAUSED' ? (
      <ViewerMessage title="This project is paused" text="The owner has paused this code for now. Ask them when it will be available again." />
    ) : (
      <ViewerMessage title="This code isn’t valid" text={loadError.message} />
    );
  }
  if (!project) {
    return (
      <div className="viewer-split">
        <section className="viewer-info">
          <Skeleton.Input active size="small" style={{ width: 120, background: colors.graphite2 }} />
          <div style={{ margin: 'auto 0', maxWidth: 480 }}>
            <Skeleton active paragraph={{ rows: 4 }} />
          </div>
        </section>
        <section className="viewer-action">
          <div style={{ width: '100%', maxWidth: 380 }}>
            <Skeleton active avatar={{ shape: 'square', size: 56 }} paragraph={{ rows: 3 }} />
          </div>
        </section>
      </div>
    );
  }

  const unlock = async (values: { password: string; remember?: boolean }) => {
    setBusy(true);
    setUnlockError(null);
    try {
      const res = await viewerService.unlock(slug, values.password, !!values.remember);
      saveViewerToken(slug, res.token, res.expiresAt, !!values.remember);
      router.push(`/s/${slug}/files`);
    } catch (e) {
      setUnlockError(
        e instanceof ApiError && e.code === 'WRONG_PASSWORD'
          ? 'That password didn’t match. Check it with the person who shared this project and try again.'
          : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="viewer-split">
      <ProjectInfoPanel project={project} />
      <section className="viewer-action">
        <div style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 18 }}>
          {step === 'landing' ? (
            <>
              <div style={{ width: 72, height: 72, borderRadius: 22, background: colors.limeTint, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={34} color={colors.limeDeep} aria-hidden />
              </div>
              <h2 style={{ margin: 0, fontSize: 28, fontWeight: 600 }}>This project is locked</h2>
              <p className="muted" style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>
                It’s password protected. Ask the person who shared the scanner for the password, then unlock it to view
                and download the files.
              </p>
              <Button type="primary" size="large" style={{ height: 54 }} icon={<Lock size={18} color={colors.lime} />} onClick={() => setStep('unlock')}>
                Unlock project
              </Button>
              <Link href="/open" style={{ textAlign: 'center', fontWeight: 500 }}>
                Open a different project
              </Link>
            </>
          ) : (
            <>
              <Button type="link" icon={<ChevronLeft size={16} />} onClick={() => setStep('landing')} style={{ alignSelf: 'flex-start', padding: 0 }}>
                Back
              </Button>
              <h2 style={{ margin: 0, fontSize: 28, fontWeight: 600 }}>Enter password</h2>
              <p className="muted" style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>
                Type the password you were given to open the files in this project.
              </p>
              <Form layout="vertical" requiredMark={false} onFinish={unlock}>
                <Form.Item name="password" label="Password" rules={[{ required: true, message: 'Enter the password' }]}>
                  <Input.Password size="large" autoFocus autoComplete="off" />
                </Form.Item>
                {unlockError && (
                  <div
                    role="alert"
                    style={{ display: 'flex', gap: 8, padding: '12px 14px', borderRadius: 12, background: '#FDECEC', color: '#9B1C14', fontSize: 14, lineHeight: 1.45, marginBottom: 16 }}
                  >
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{unlockError}</span>
                  </div>
                )}
                <Form.Item name="remember" valuePropName="checked">
                  <Checkbox>Keep unlocked on this device for 24 hours</Checkbox>
                </Form.Item>
                <Button type="primary" htmlType="submit" size="large" block loading={busy} style={{ height: 54 }}>
                  Unlock files
                </Button>
              </Form>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

export default ViewerUnlock;
