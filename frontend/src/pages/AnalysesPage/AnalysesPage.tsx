import React from 'react';
import { useTranslation } from 'react-i18next';
import { RecentRuns } from '../UploadPage/components/RecentRuns';

export const AnalysesPage: React.FC = () => {
  const { t } = useTranslation();

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-on-surface">{t('analyses.title')}</h1>
        <p className="text-sm text-on-surface-variant mt-1">{t('analyses.subtitle')}</p>
      </div>
      <RecentRuns />
    </div>
  );
};
