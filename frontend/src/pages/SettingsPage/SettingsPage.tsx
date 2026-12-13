import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../app/useAuth';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Toast } from '../../components/ui/Toast';
import { SmtpSettingsPanel } from './SmtpSettingsPanel';

export const SettingsPage: React.FC = () => {
  const { t, i18n } = useTranslation();
  const { user, updateAccount } = useAuth();
  const direction = i18n.dir();
  const [activeTab, setActiveTab] = useState<'account' | 'smtp'>('account');
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [toastMessage, setToastMessage] = useState('');

  useEffect(() => {
    setUsername(user?.username ?? '');
  }, [user]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    if (password && password !== passwordConfirmation) {
      setError(t('settings.passwordMismatch'));
      return;
    }

    setSubmitting(true);
    try {
      await updateAccount(
        username.trim(),
        currentPassword,
        password || undefined,
      );
      setCurrentPassword('');
      setPassword('');
      setPasswordConfirmation('');
      setSuccess(t('settings.saved'));
      setToastType('success');
      setToastMessage(t('settings.saved'));
      setToastOpen(true);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : t('settings.saveFailed');
      setToastType('error');
      setError(message);
      setToastMessage(message);
      setToastOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl me-auto" dir={direction}>
      <h1 className="text-2xl font-bold text-primary mb-2">{t('settings.title')}</h1>
      <p className="text-sm text-on-surface-variant mb-6">
        {t('settings.subtitle')}
      </p>

      <div className="flex gap-2 mb-5 border-b border-outline-variant/40">
        <button
          type="button"
          onClick={() => setActiveTab('account')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 ${
            activeTab === 'account' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'
          }`}
        >
          {t('settings.accountTab')}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('smtp')}
          className={`px-4 py-2.5 text-sm font-medium border-b-2 ${
            activeTab === 'smtp' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'
          }`}
        >
          {t('settings.emailTab')}
        </button>
      </div>

      {activeTab === 'smtp' ? <SmtpSettingsPanel /> : <Card className="p-6">
        <form onSubmit={submit}>
          <label className="block text-sm font-medium mb-2" htmlFor="settings-username">
            {t('settings.username')}
          </label>
          <input
            id="settings-username"
            type="text"
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            dir="ltr"
            className="w-full h-11 rounded-control border border-outline-variant bg-surface px-3 mb-5 outline-none focus:border-primary"
            pattern="[A-Za-z0-9_.-]+"
            maxLength={100}
            required
          />

          <label className="block text-sm font-medium mb-2" htmlFor="current-password">
            {t('settings.currentPassword')}
          </label>
          <input
            id="current-password"
            type="password"
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
            className="w-full h-11 rounded-control border border-outline-variant bg-surface px-3 mb-5 outline-none focus:border-primary"
            autoComplete="current-password"
            required
          />

          <label className="block text-sm font-medium mb-2" htmlFor="new-password">
            {t('settings.newPassword')} <span className="text-on-surface-variant">({t('settings.optional')})</span>
          </label>
          <input
            id="new-password"
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full h-11 rounded-control border border-outline-variant bg-surface px-3 mb-5 outline-none focus:border-primary"
            autoComplete="new-password"
            minLength={8}
            placeholder={t('settings.keepPasswordPlaceholder')}
          />

          {password && (
            <>
              <label className="block text-sm font-medium mb-2" htmlFor="password-confirmation">
                {t('settings.confirmPassword')}
              </label>
              <input
                id="password-confirmation"
                type="password"
                value={passwordConfirmation}
                onChange={(event) => setPasswordConfirmation(event.target.value)}
                className="w-full h-11 rounded-control border border-outline-variant bg-surface px-3 mb-5 outline-none focus:border-primary"
                autoComplete="new-password"
                minLength={8}
                required
              />
            </>
          )}

          {error && (
            <div className="mb-4 rounded-control bg-error-container text-on-error-container px-3 py-2 text-sm">
              {error}
            </div>
          )}
          {success && (
            <div className="mb-4 rounded-control bg-primary-container text-primary px-3 py-2 text-sm">
              {success}
            </div>
          )}

          <Button type="submit" isLoading={submitting}>
            {t('settings.saveChanges')}
          </Button>
        </form>
      </Card>}
      <Toast
        type={toastType}
        message={toastMessage}
        isOpen={toastOpen}
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
};
