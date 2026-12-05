import { DASHBOARD_ENDPOINTS, PROJECT_ENDPOINTS } from '@/constants/endpoints';
import {
  DeleteAPIRequest,
  GetAPIRequest,
  PostAPIRequest,
  PutAPIRequest,
  uploadWithProgress,
} from '@/lib/api';
import type {
  DashboardSummary,
  ProjectDetail,
  ProjectFile,
  ProjectInput,
  ProjectSummary,
  ScanEvent,
} from '../types/project.types';

export const projectService = {
  list: () =>
    GetAPIRequest<ProjectSummary[]>({
      url: PROJECT_ENDPOINTS.BASE,
    }),

  get: (id: string) =>
    GetAPIRequest<ProjectDetail>({
      url: PROJECT_ENDPOINTS.BY_ID(id),
    }),

  create: (input: ProjectInput) =>
    PostAPIRequest<ProjectDetail>({
      url: PROJECT_ENDPOINTS.BASE,
      data: input,
    }),

  update: (id: string, input: ProjectInput) =>
    PutAPIRequest<ProjectDetail>({
      url: PROJECT_ENDPOINTS.BY_ID(id),
      data: input,
    }),

  remove: (id: string) =>
    DeleteAPIRequest<void>({
      url: PROJECT_ENDPOINTS.BY_ID(id),
    }),

  /** For an encrypted project the password is required so new files can be encrypted. */
  uploadFiles(id: string, files: File[], onProgress: (percent: number) => void, password?: string) {
    const form = new FormData();
    files.forEach((f) => form.append('files', f));
    return uploadWithProgress<ProjectFile[]>(
      PROJECT_ENDPOINTS.FILES(id),
      form,
      onProgress,
      password ? { 'X-Project-Password': password } : {},
    );
  },

  deleteFile: (id: string, fileId: string) =>
    DeleteAPIRequest<void>({
      url: PROJECT_ENDPOINTS.FILE_BY_ID(id, fileId),
    }),

  encrypt: (id: string, password: string) =>
    PostAPIRequest<ProjectDetail>({
      url: PROJECT_ENDPOINTS.ENCRYPT(id),
      data: { password },
    }),

  changePassword: (id: string, currentPassword: string, newPassword: string) =>
    PostAPIRequest<void>({
      url: PROJECT_ENDPOINTS.PASSWORD(id),
      data: { currentPassword, newPassword },
    }),

  scanEvents: (id: string, limit = 20) =>
    GetAPIRequest<ScanEvent[]>({
      url: PROJECT_ENDPOINTS.SCAN_EVENTS(id, limit),
    }),

  dashboard: () =>
    GetAPIRequest<DashboardSummary>({
      url: DASHBOARD_ENDPOINTS.SUMMARY,
    }),
};
