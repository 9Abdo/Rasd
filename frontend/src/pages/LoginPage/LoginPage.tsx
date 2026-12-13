import React, { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../app/useAuth';
import { Button } from '../../components/ui/Button';
import { Toast } from '../../components/ui/Toast';

export const LoginPage: React.FC = () => {
  const { user, loading, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [toastOpen, setToastOpen] = useState(
    (location.state as { logoutSuccess?: boolean } | null)?.logoutSuccess ?? false,
  );
  const [toastMessage, setToastMessage] = useState(
    (location.state as { logoutSuccess?: boolean } | null)?.logoutSuccess
      ? 'تم تسجيل الخروج بنجاح.'
      : '',
  );

  if (loading) {
    return null;
  }
  if (user) {
    return <Navigate to="/" replace />;
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(username.trim(), password);
      setToastMessage('تم تسجيل الدخول بنجاح.');
      setToastOpen(true);
      window.setTimeout(() => navigate('/', { replace: true, state: null }), 500);
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : 'تعذر تسجيل الدخول.';
      setError(message);
      setToastMessage(message);
      setToastOpen(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
    <main className="min-h-screen flex items-center justify-center bg-surface px-4" dir="rtl">
      <form
        onSubmit={submit}
        className="w-full max-w-md rounded-card border border-outline-variant bg-surface-lowest p-6 md:p-8 shadow-sm"
      >
        <div className="flex items-center gap-3 mb-6">
          <img src="/logo.png" alt="RASD" className="w-12 h-12 rounded-control object-cover" />
          <div>
            <h1 className="text-xl font-bold text-primary">تسجيل الدخول</h1>
            <p className="text-sm text-on-surface-variant">منصة رَصْد الذكية</p>
          </div>
        </div>

        <label className="block text-sm font-medium mb-2" htmlFor="username">
          اسم المستخدم
        </label>
        <input
          id="username"
          type="text"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          className="w-full h-11 rounded-control border border-outline-variant bg-surface px-3 mb-4 outline-none focus:border-primary"
          required
        />

        <label className="block text-sm font-medium mb-2" htmlFor="password">
          كلمة المرور
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full h-11 rounded-control border border-outline-variant bg-surface px-3 outline-none focus:border-primary"
          required
        />

        {error && (
          <div className="mt-4 rounded-control bg-error-container text-on-error-container px-3 py-2 text-sm">
            {error}
          </div>
        )}

        <Button type="submit" className="w-full mt-6" disabled={submitting}>
          {submitting ? 'جارٍ تسجيل الدخول...' : 'دخول'}
        </Button>
      </form>
    </main>
    <Toast
      type={toastMessage.includes('ناجح') ? 'success' : 'error'}
      message={toastMessage}
      isOpen={toastOpen}
      onClose={() => setToastOpen(false)}
    />
    </>
  );
};
