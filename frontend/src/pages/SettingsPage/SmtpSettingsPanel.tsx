import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSmtpSettings, saveSmtpSettings, sendSmtpTest, type SmtpSettings } from '../../api/mailSettings';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { Toast } from '../../components/ui/Toast';

const emptySettings: SmtpSettings = {
  configured: false,
  host: '',
  port: 587,
  encryption: 'tls',
  username: '',
  from_address: '',
  from_name: '',
  password_configured: false,
  enabled: false,
};

export const SmtpSettingsPanel: React.FC = () => {
  const { t, i18n } = useTranslation();
  const direction = i18n.dir();
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({
    queryKey: ['smtp-settings'],
    queryFn: getSmtpSettings,
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
  });
  const [settings, setSettings] = useState(emptySettings);
  const [password, setPassword] = useState('');
  const [clearPassword, setClearPassword] = useState(false);
  const [testRecipient, setTestRecipient] = useState('');
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  useEffect(() => {
    if (settingsQuery.data) {
      setSettings(settingsQuery.data);
    }
    if (settingsQuery.isError) {
      setToast({
        type: 'error',
        message: settingsQuery.error instanceof Error
          ? settingsQuery.error.message
          : t('settings.smtpLoadFailed'),
      });
    }
  }, [settingsQuery.data, settingsQuery.error, settingsQuery.isError, t]);

  const update = <K extends keyof SmtpSettings>(key: K, value: SmtpSettings[K]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = await saveSmtpSettings({
        host: settings.host,
        port: Number(settings.port),
        encryption: settings.encryption,
        username: settings.username,
        password: password || undefined,
        clear_password: clearPassword,
        from_address: settings.from_address,
        from_name: settings.from_name,
        enabled: settings.enabled,
      });
      setSettings(saved);
      queryClient.setQueryData(['smtp-settings'], saved);
      setPassword('');
      setClearPassword(false);
      setToast({ type: 'success', message: t('settings.smtpSaved') });
    } catch (reason) {
      setToast({
        type: 'error',
        message: reason instanceof Error ? reason.message : t('settings.smtpSaveFailed'),
      });
    } finally {
      setSaving(false);
    }
  };

  const sendTest = async () => {
    if (!settings.configured || !settings.enabled) {
      setToast({ type: 'error', message: t('settings.smtpConfigureFirst') });
      return;
    }
    setTesting(true);
    try {
      await sendSmtpTest(testRecipient.trim());
      setToast({ type: 'success', message: t('settings.testSent') });
    } catch (reason) {
      setToast({
        type: 'error',
        message: reason instanceof Error ? reason.message : t('settings.testFailed'),
      });
    } finally {
      setTesting(false);
    }
  };

  if (settingsQuery.isLoading) {
    return (
      <div className="space-y-4" dir={direction} aria-label={t('settings.smtpLoading')}>
        <Skeleton height={120} />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 6 }, (_, index) => (
            <Skeleton key={index} height={72} />
          ))}
        </div>
        <Skeleton height={56} />
      </div>
    );
  }

  if (settingsQuery.isError && !settingsQuery.data) {
    return (
      <div className="space-y-3" dir={direction}>
        <p className="text-sm text-error">{t('settings.smtpLoadFailed')}</p>
        <Button type="button" variant="outline" onClick={() => void settingsQuery.refetch()}>
          {t('settings.smtpLoadRetry')}
        </Button>
      </div>
    );
  }

  return (
    <div dir={direction}>
      <Card className="p-6">
        <form onSubmit={save} className="space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-on-surface">{t('settings.smtpTitle')}</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                {t('settings.smtpDescription')}
              </p>
            </div>
            <label className="flex items-center gap-2 text-sm whitespace-nowrap">
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(event) => update('enabled', event.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              {t('settings.enableSending')}
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label={t('settings.smtpHost')} id="smtp-host">
              <input id="smtp-host" dir="ltr" required value={settings.host} onChange={(event) => update('host', event.target.value)} placeholder="smtp.gmail.com" className={inputClass} />
            </Field>
            <Field label={t('settings.port')} id="smtp-port">
              <input id="smtp-port" dir="ltr" required type="number" min={1} max={65535} value={settings.port} onChange={(event) => update('port', Number(event.target.value))} className={inputClass} />
            </Field>
            <Field label={t('settings.encryptionType')} id="smtp-encryption">
              <select id="smtp-encryption" value={settings.encryption} onChange={(event) => update('encryption', event.target.value as SmtpSettings['encryption'])} className={inputClass}>
                <option value="tls">{t('settings.tlsRecommended')}</option>
                <option value="ssl">{t('settings.ssl')}</option>
                <option value="none">{t('settings.noEncryption')}</option>
              </select>
            </Field>
            <Field label={t('settings.smtpUsername')} id="smtp-username">
              <input id="smtp-username" dir="ltr" required autoComplete="username" value={settings.username} onChange={(event) => update('username', event.target.value)} className={inputClass} />
            </Field>
            <Field label={t('settings.emailPassword')} id="smtp-password">
              <input id="smtp-password" dir="ltr" type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={settings.password_configured ? t('settings.savedPasswordPlaceholder') : t('settings.enterPassword')} className={inputClass} />
            </Field>
            <Field label={t('settings.senderAddress')} id="smtp-from">
              <input id="smtp-from" dir="ltr" type="email" required value={settings.from_address} onChange={(event) => update('from_address', event.target.value)} placeholder="team@example.com" className={inputClass} />
            </Field>
            <Field label={t('settings.senderName')} id="smtp-from-name">
              <input id="smtp-from-name" value={settings.from_name} onChange={(event) => update('from_name', event.target.value)} placeholder="رَصْد" className={inputClass} />
            </Field>
          </div>

          {settings.password_configured && (
            <label className="flex items-center gap-2 text-sm text-error">
              <input type="checkbox" checked={clearPassword} onChange={(event) => setClearPassword(event.target.checked)} className="w-4 h-4 accent-red-600" />
              {t('settings.clearSavedPassword')}
            </label>
          )}

          <div className="flex flex-col sm:flex-row gap-3 border-t border-outline-variant/30 pt-5">
            <Button type="submit" isLoading={saving}>{t('settings.saveEmail')}</Button>
          </div>
        </form>

        <div className="mt-6 pt-5 border-t border-outline-variant/30">
          <h3 className="font-semibold mb-2">{t('settings.testTitle')}</h3>
          <p className="text-sm text-on-surface-variant mb-3">{t('settings.testDescription')}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="email"
              dir="ltr"
              required
              value={testRecipient}
              onChange={(event) => setTestRecipient(event.target.value)}
              placeholder={t('settings.testRecipient')}
              className={`${inputClass} flex-1`}
            />
            <Button type="button" variant="outline" isLoading={testing} disabled={!testRecipient.trim()} onClick={() => void sendTest()}>
              {t('settings.sendTest')}
            </Button>
          </div>
        </div>
      </Card>
      {toast && (
        <Toast
          type={toast.type}
          message={toast.message}
          isOpen
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
};

const inputClass = 'w-full h-11 rounded-control border border-outline-variant bg-surface px-3 outline-none focus:border-primary';

const Field: React.FC<{ label: string; id: string; children: React.ReactNode }> = ({
  label,
  id,
  children,
}) => (
  <div>
    <label htmlFor={id} className="block text-sm font-medium mb-2">{label}</label>
    {children}
  </div>
);
