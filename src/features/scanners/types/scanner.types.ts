export type ScannerStatus = 'LIVE' | 'PAUSED';

export interface Scanner {
  id: string;
  projectId: string;
  projectName: string;
  slug: string;
  shareUrl: string;
  status: ScannerStatus;
  color: string;
  scans: number;
  lastScannedAt: string | null;
  createdAt: string;
}
