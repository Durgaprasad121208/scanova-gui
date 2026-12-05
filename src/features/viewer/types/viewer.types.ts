export interface ViewerProject {
  name: string;
  description: string | null;
  sharedBy: string;
  fileCount: number;
  totalBytes: number;
  fileTypes: number;
  updatedAt: string;
}

export interface ViewerFile {
  id: string;
  name: string;
  contentType: string | null;
  sizeBytes: number;
}

export interface UnlockResponse {
  token: string;
  expiresAt: string;
}
