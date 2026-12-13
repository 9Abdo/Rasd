import React from 'react';
import { useTranslation } from 'react-i18next';
import { LanguageSwitch } from './LanguageSwitch';
import { useAuth } from '../../app/useAuth';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';

export const TopBar: React.FC = () => {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const confirmLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      setLogoutModalOpen(false);
      navigate('/login', {
        replace: true,
        state: { logoutSuccess: true },
      });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <header className="h-16 bg-surface-lowest border-b border-[#DDD2E8] px-4 md:px-6 flex items-center justify-between sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <img
          src="/logo.png"
          alt="RASD"
          className="w-10 h-10 rounded-control shrink-0 object-cover"
        />
        <div>
          <span className="font-bold text-base text-primary tracking-tight">
            {t('nav.brand')}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <span className="hidden sm:inline text-sm text-on-surface-variant" dir="rtl">
            {user.username}
          </span>
        )}
        <LanguageSwitch />
        {user && (
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="h-9 px-3 rounded-control border border-outline-variant text-on-surface-variant hover:bg-surface"
            title={t('auth.logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        )}
      </div>
      <Modal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        title="تأكيد تسجيل الخروج"
        maxWidth="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setLogoutModalOpen(false)}
              disabled={loggingOut}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => void confirmLogout()}
              isLoading={loggingOut}
            >
              تسجيل الخروج
            </Button>
          </>
        }
      >
        <p className="text-sm text-on-surface-variant" dir="rtl">
          هل أنت متأكد أنك تريد تسجيل الخروج من الحساب؟
        </p>
      </Modal>
    </header>
  );
};

