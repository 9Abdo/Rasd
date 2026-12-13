import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setAppLanguage } from '../../i18n';

const { getSmtpSettings } = vi.hoisted(() => ({
  getSmtpSettings: vi.fn(),
}));

vi.mock('../../api/mailSettings', () => ({
  getSmtpSettings,
  saveSmtpSettings: vi.fn(),
  sendSmtpTest: vi.fn(),
}));

import { SmtpSettingsPanel } from './SmtpSettingsPanel';

afterEach(() => {
  cleanup();
  setAppLanguage('ar');
  vi.clearAllMocks();
});

describe('SmtpSettingsPanel', () => {
  beforeEach(() => {
    setAppLanguage('ar');
  });

  it('shows skeletons while loading and reuses cached settings on revisit', async () => {
    getSmtpSettings.mockResolvedValue({
      configured: false,
      host: '',
      port: 587,
      encryption: 'tls',
      username: '',
      from_address: '',
      from_name: '',
      password_configured: false,
      enabled: false,
    });

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const renderPanel = () =>
      render(
        <QueryClientProvider client={queryClient}>
          <SmtpSettingsPanel />
        </QueryClientProvider>,
      );

    const first = renderPanel();
    expect(screen.getAllByRole('progressbar').length).toBeGreaterThan(0);
    await screen.findByLabelText('خادم SMTP');
    expect(getSmtpSettings).toHaveBeenCalledTimes(1);

    first.unmount();
    renderPanel();
    await screen.findByLabelText('خادم SMTP');

    expect(getSmtpSettings).toHaveBeenCalledTimes(1);
    queryClient.clear();
  });
});
