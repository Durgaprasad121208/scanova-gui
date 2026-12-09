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
  folderPath?: string | null;
  contentType: string | null;
  sizeBytes: number;
}

export interface ViewerFoldersResponse {
  folders: string[];
  lockedFolders?: string[];
  rootFiles: ViewerFile[];
  filesByFolder: Record<string, ViewerFile[]>;
}

export interface UnlockResponse {
  token: string;
  expiresAt: string;
}
