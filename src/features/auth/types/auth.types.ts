export interface LoginResponse {
  token: string;
  name: string;
  email: string;
  expiresAt: string;
}

export interface AdminUser {
  name: string;
  email: string;
}
