import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Send, UsersRound, X } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { formatNumber } from '../../../lib/format';

export interface SelectionBarProps {
  selectedCount: number;
  onClear: () => void;
}

export const SelectionBar: React.FC<SelectionBarProps> = ({
  selectedCount,
  onClear,
}) => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  if (selectedCount === 0) return null;

  return (
    <div className="fixed bottom-4 start-4 z-40 flex w-[calc(100%-2rem)] max-w-2xl flex-col items-stretch justify-between gap-3 rounded-card border border-primary/30 bg-surface-lowest/95 p-3 shadow-2xl backdrop-blur-md sm:flex-row sm:items-center sm:p-4">
      <div className="flex min-w-0 items-center gap-3" aria-live="polite">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary-container text-primary">
          <UsersRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <span>{t('results.selectedCustomers')}</span>
            <bdi className="rounded-full bg-primary-container px-2 py-0.5 text-xs font-bold tabular-nums text-primary">
              {formatNumber(selectedCount, i18n.language)}
            </bdi>
          </div>
          <p className="mt-0.5 text-xs leading-relaxed text-on-surface-variant">
            {t('results.selectedCampaignHint')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
        <Button variant="ghost" size="sm" onClick={onClear}>
          <X className="w-4 h-4 me-1" />
          {t('results.clearSelection')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          onClick={() => navigate('/campaign')}
        >
          <Send className="w-4 h-4 me-1.5" />
          {t('results.goToCampaign')}
        </Button>
      </div>
    </div>
  );
};

