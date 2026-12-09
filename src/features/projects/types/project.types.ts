import type { Scanner, ScannerStatus } from '@/features/scanners/types/scanner.types';

export type ProjectStatus = 'DRAFT' | 'ENCRYPTED';
export type ScanResult = 'OPENED' | 'UNLOCKED' | 'WRONG_PASSWORD' | 'RATE_LIMITED' | 'DOWNLOADED';

export interface ProjectSummary {
  id: string;
  name: string;
  clientName: string | null;
  status: ProjectStatus;
  fileCount: number;
  totalBytes: number;
  scannerStatus: ScannerStatus | null;
  scans: number;
  updatedAt: string;
}

export interface ProjectFile {
  id: string;
  name: string;
  folderPath?: string | null;
  contentType: string | null;
  sizeBytes: number;
  encrypted: boolean;
  createdAt: string;
}

export interface ProjectDetail {
  id: string;
  name: string;
  clientName: string | null;
  description: string | null;
  status: ProjectStatus;
  encryptedAt: string | null;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  totalBytes: number;
  files: ProjectFile[];
  folders?: string[];
  scanner: Scanner | null;
}

export interface ProjectInput {
  name: string;
  clientName?: string;
  description?: string;
}

export interface ScanEvent {
  id: string;
  result: ScanResult;
  device: string | null;
  detail: string | null;
  createdAt: string;
}

export interface DashboardSummary {
  projects: number;
  encryptedProjects: number;
  draftProjects: number;
  liveScanners: number;
  scansLast7Days: number;
  storageBytes: number;
}

export interface FolderPasswordItem {
  folderPath: string;
  password: string;
}

export interface ProjectPasswords {
  projectId: string;
  projectName: string;
  projectPassword: string | null;
  folderPasswords: FolderPasswordItem[];
}
