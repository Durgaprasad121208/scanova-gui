import { AUTH_ENDPOINTS } from '@/constants/endpoints';
import { GetAPIRequest, PostAPIRequest } from '@/lib/api';
import { clearAdminSession, saveAdminSession } from '@/lib/session';
import type { AdminUser, LoginResponse } from '../types/auth.types';

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    const res = await PostAPIRequest<LoginResponse>({
      url: AUTH_ENDPOINTS.LOGIN,
      data: { email, password },
      auth: 'none',
    });
    saveAdminSession(res.token, { name: res.name, email: res.email });
    return res;
  },

  me: () =>
    GetAPIRequest<AdminUser>({
      url: AUTH_ENDPOINTS.ME,
    }),

  logout() {
    clearAdminSession();
  },
};
