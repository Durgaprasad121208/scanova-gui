import { SCANNER_ENDPOINTS } from '@/constants/endpoints';
import { GetAPIRequest, PatchAPIRequest, PostAPIRequest } from '@/lib/api';
import type { Scanner, ScannerStatus } from '../types/scanner.types';

export const scannerService = {
  list: () =>
    GetAPIRequest<Scanner[]>({
      url: SCANNER_ENDPOINTS.BASE,
    }),

  /** Returns the project's scanner, generating it the first time. */
  getOrCreate: (projectId: string) =>
    PostAPIRequest<Scanner>({
      url: SCANNER_ENDPOINTS.BY_PROJECT(projectId),
    }),

  regenerate: (projectId: string) =>
    PostAPIRequest<Scanner>({
      url: SCANNER_ENDPOINTS.REGENERATE(projectId),
    }),

  update: (projectId: string, changes: { status?: ScannerStatus; color?: string }) =>
    PatchAPIRequest<Scanner>({
      url: SCANNER_ENDPOINTS.BY_PROJECT(projectId),
      data: changes,
    }),
};
