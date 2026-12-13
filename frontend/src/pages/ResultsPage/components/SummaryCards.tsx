import React from 'react';
import { useTranslation } from 'react-i18next';
import * as Popover from '@radix-ui/react-popover';
import { Info, Users, UserX, UserCheck, TrendingDown } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { formatNumber, formatPercent } from '../../../lib/format';
import type { AnalysisSummary } from '../../../api/types';

export interface SummaryCardsProps {
  summary: AnalysisSummary;
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ summary }) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';

  const cards = [
    {
      label: t('results.totalCustomers'),
      description: t('results.totalCustomersHint'),
      value: formatNumber(summary.total, i18n.language),
      icon: Users,
      color: 'text-primary bg-primary/10',
    },
    {
      label: t('results.predictedChurn'),
      description: t('results.predictedChurnHint'),
      value: formatNumber(summary.will_leave, i18n.language),
      icon: UserX,
      color: 'text-risk-high-fg bg-risk-high-bg',
    },
    {
      label: t('results.predictedStay'),
      description: t('results.predictedStayHint'),
      value: formatNumber(summary.will_stay, i18n.language),
      icon: UserCheck,
      color: 'text-risk-low-fg bg-risk-low-bg',
    },
    {
      label: t('results.churnRate'),
      description: t('results.churnRateHint'),
      value: formatPercent(summary.churn_rate),
      icon: TrendingDown,
      color: 'text-risk-medium-fg bg-risk-medium-bg',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card key={card.label} className="flex items-center gap-3 p-4 sm:gap-4">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${card.color}`}>
              <Icon className="w-6 h-6" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1">
                <span className="min-w-0 truncate text-xs font-medium text-on-surface-variant">
                  {card.label}
                </span>
                <Popover.Root>
                  <Popover.Trigger asChild>
                    <button
                      type="button"
                      aria-label={t('results.metricInfo', { metric: card.label })}
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-primary/70 transition-colors hover:bg-primary-container hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <Info className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </Popover.Trigger>
                  <Popover.Portal>
                    <Popover.Content
                      dir={isRtl ? 'rtl' : 'ltr'}
                      side="top"
                      align={isRtl ? 'start' : 'end'}
                      sideOffset={8}
                      className="z-50 w-64 rounded-control border border-outline-variant bg-surface-lowest p-3 text-xs leading-relaxed text-on-surface shadow-lg"
                    >
                      {card.description}
                      <Popover.Arrow className="fill-surface-lowest" />
                    </Popover.Content>
                  </Popover.Portal>
                </Popover.Root>
              </div>
              <span className="mt-0.5 block text-xl font-black text-on-surface md:text-2xl">
                {card.value}
              </span>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

