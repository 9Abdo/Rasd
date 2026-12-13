import { apiClient } from './client';

export interface SmtpSettings {
  configured: boolean;
  host: string;
  port: number;
  encryption: 'tls' | 'ssl' | 'none';
  username: string;
  from_address: string;
  from_name: string;
  password_configured: boolean;
  enabled: boolean;
}

export interface UpdateSmtpSettingsInput {
  host: string;
  port: number;
  encryption: SmtpSettings['encryption'];
  username: string;
  password?: string;
  clear_password: boolean;
  from_address: string;
  from_name: string;
  enabled: boolean;
}

export function getSmtpSettings(): Promise<SmtpSettings> {
  return apiClient<SmtpSettings>('/api/settings/smtp');
}

export function saveSmtpSettings(input: UpdateSmtpSettingsInput): Promise<SmtpSettings> {
  return apiClient<SmtpSettings>('/api/settings/smtp', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
}

export function sendSmtpTest(recipient: string): Promise<{ status: string }> {
  return apiClient<{ status: string }>('/api/settings/smtp/test', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ recipient }),
  });
}
