import { apiClient } from './client';
import type { AuthUser } from '../app/authTypes';

export interface LoginResponse {
  token: string;
  user: AuthUser;
}

export function login(username: string, password: string): Promise<LoginResponse> {
  return apiClient<LoginResponse>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
}

export function me(): Promise<AuthUser> {
  return apiClient<AuthUser>('/api/auth/me');
}

export function logout(): Promise<{ status: string }> {
  return apiClient<{ status: string }>('/api/auth/logout', {
    method: 'POST',
  });
}

export interface UpdateAccountInput {
  username: string;
  current_password: string;
  password?: string;
  password_confirmation?: string;
}

export function updateAccount(input: UpdateAccountInput): Promise<AuthUser> {
  return apiClient<AuthUser>('/api/auth/account', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}
