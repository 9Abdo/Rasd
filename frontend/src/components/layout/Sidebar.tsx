import React, { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  UploadCloud,
  CheckSquare,
  BarChart3,
  Send,
  History,
  Activity,
  FolderClock,
  Settings,
} from 'lucide-react';
import { useAnalysisContext } from '../../app/AnalysisContext';

export const Sidebar: React.FC = () => {
  const { t } = useTranslation();
  const { file, activeAnalysisId } = useAnalysisContext();
  const location = useLocation();
  const mobileNavRef = useRef<HTMLDivElement>(null);

  const resultsPath = activeAnalysisId ? `/results/${activeAnalysisId}` : '/';

  useEffect(() => {
    const activeLink = mobileNavRef.current?.querySelector<HTMLElement>('[aria-current="page"]');
    activeLink?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
  }, [location.pathname]);

  const navItems = [
    { id: 'upload', to: '/', label: t('nav.upload'), icon: UploadCloud, end: true },
    { id: 'validate', to: '/check', label: t('nav.validate'), icon: CheckSquare, disabled: !file },
    { id: 'results', to: resultsPath, label: t('nav.results'), icon: BarChart3, disabled: !activeAnalysisId },
    { id: 'campaign', to: '/campaign', label: t('nav.campaign'), icon: Send, disabled: !activeAnalysisId },
    { id: 'analyses', to: '/analyses', label: t('nav.analyses'), icon: FolderClock },
    { id: 'campaigns', to: '/campaigns', label: t('nav.history'), icon: History },
    { id: 'model', to: '/model', label: t('nav.model'), icon: Activity },
    { id: 'settings', to: '/settings', label: t('nav.settings'), icon: Settings },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-64 shrink-0 bg-surface-lowest border-e border-[#DDD2E8] min-h-[calc(100vh-4rem)] p-4">
        <nav className="flex-1 space-y-1.5" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end}
                aria-disabled={'disabled' in item && item.disabled}
                onClick={(event) => {
                  if ('disabled' in item && item.disabled) event.preventDefault();
                }}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-control font-medium text-sm transition-colors min-h-[44px] ${
                    ('disabled' in item && item.disabled)
                      ? 'text-on-surface-variant/50 bg-white cursor-not-allowed pointer-events-none'
                    :
                    isActive
                      ? 'bg-primary-container text-primary'
                      : 'text-on-surface-variant bg-white hover:bg-primary-container hover:text-primary'
                  }`
                }
              >
                <Icon className="w-5 h-5 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </aside>

      {/* Mobile Bottom Navigation Bar (< 768px) */}
      <nav
        className="mobile-nav-scroll md:hidden fixed bottom-0 start-0 end-0 z-40 bg-surface-lowest border-t border-outline-variant/30 safe-area-bottom"
        aria-label="Mobile Navigation"
      >
        <div ref={mobileNavRef} className="flex w-max min-w-full flex-nowrap items-center gap-1 px-2 py-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end}
                aria-disabled={'disabled' in item && item.disabled}
                onClick={(event) => {
                  if ('disabled' in item && item.disabled) event.preventDefault();
                }}
                className={({ isActive }) =>
                  `flex min-h-[56px] w-[68px] shrink-0 flex-col items-center justify-center gap-1 rounded-control px-1 py-1 text-[10px] leading-tight transition-colors ${
                    ('disabled' in item && item.disabled)
                      ? 'text-on-surface-variant/40 cursor-not-allowed pointer-events-none'
                      : isActive
                        ? 'bg-primary-container font-bold text-primary'
                        : 'text-on-surface-variant hover:bg-primary-container/60'
                  }`
                }
              >
                <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="max-w-full truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </>
  );
};

