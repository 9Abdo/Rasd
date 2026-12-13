import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAppLanguage } from '../../i18n';

const { updateAccount } = vi.hoisted(() => ({
  updateAccount: vi.fn(),
}));

vi.mock('../../app/useAuth', () => ({
  useAuth: () => ({
    user: { username: 'ali' },
    updateAccount,
  }),
}));

vi.mock('./SmtpSettingsPanel', () => ({
  SmtpSettingsPanel: () => <div>SMTP settings panel</div>,
}));

import { SettingsPage } from './SettingsPage';

beforeEach(() => {
  setAppLanguage('ar');
});

afterEach(() => {
  cleanup();
  setAppLanguage('ar');
  vi.clearAllMocks();
});

describe('SettingsPage localization and direction', () => {
  it('translates account settings and updates direction while keeping usernames left-to-right', async () => {
    const { container } = render(<SettingsPage />);
    const page = container.firstElementChild;

    expect(screen.getByRole('heading', { name: 'إعدادات الحساب' })).toBeTruthy();
    expect(page?.getAttribute('dir')).toBe('rtl');
    expect(screen.getByLabelText('اسم المستخدم').getAttribute('dir')).toBe('ltr');

    await act(async () => {
      setAppLanguage('en');
    });

    expect(screen.getByRole('heading', { name: 'Account settings' })).toBeTruthy();
    expect(screen.getByLabelText('Username').getAttribute('dir')).toBe('ltr');
    expect(screen.getByLabelText('Current password')).toBeTruthy();
    expect(screen.getByPlaceholderText('Leave blank to keep your current password')).toBeTruthy();
    expect(page?.getAttribute('dir')).toBe('ltr');
  });
});
