import React from 'react';
import { useTranslation } from 'react-i18next';
import * as Popover from '@radix-ui/react-popover';
import { CheckCircle2, Target, Search, Scale, Activity, Info } from 'lucide-react';
import { Card } from '../../../components/ui/Card';
import { formatPercent } from '../../../lib/format';
import type { ModelMetrics } from '../../../api/types';

export interface MetricsGridProps {
  metrics: ModelMetrics;
}

export const MetricsGrid: React.FC<MetricsGridProps> = ({ metrics }) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';

  const items = [
    {
      name: t('model.accuracy'),
      value: formatPercent(metrics.accuracy),
      desc: t('model.accuracyDesc'),
      hint: t('model.accuracyHint'),
      icon: CheckCircle2,
      color: 'text-primary bg-primary/10',
    },
    {
      name: t('model.precision'),
      value: formatPercent(metrics.precision),
      desc: t('model.precisionDesc'),
      hint: t('model.precisionHint'),
      icon: Target,
      color: 'text-primary bg-primary-container/60',
    },
    {
      name: t('model.recall'),
      value: formatPercent(metrics.recall),
      desc: t('model.recallDesc'),
      hint: t('model.recallHint'),
      icon: Search,
      color: 'text-secondary bg-secondary-container/30',
    },
    {
      name: t('model.f1'),
      value: formatPercent(metrics.f1),
      desc: t('model.f1Desc'),
      hint: t('model.f1Hint'),
      icon: Scale,
      color: 'text-primary bg-primary-container',
    },
    {
      name: t('model.rocAuc'),
      value: Number(metrics.roc_auc).toFixed(3),
      desc: t('model.rocAucDesc'),
      hint: t('model.rocAucHint'),
      icon: Activity,
      color: 'text-primary bg-primary/10',
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
      {items.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.name} className="p-4 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex min-w-0 items-center gap-1">
                  <span className="min-w-0 text-xs font-semibold text-on-surface-variant">
                    {item.name}
                  </span>
                  <Popover.Root>
                    <Popover.Trigger asChild>
                      <button
                        type="button"
                        aria-label={t('model.metricInfo', { metric: item.name })}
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
                        <Popover.Title className="mb-1 font-bold">{item.name}</Popover.Title>
                        <Popover.Description>{item.hint}</Popover.Description>
                        <Popover.Arrow className="fill-surface-lowest" />
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                </div>
                <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${item.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <span className="text-2xl font-black text-on-surface font-mono block">
                {item.value}
              </span>
            </div>
            <p className="text-xs text-on-surface-variant mt-2 pt-2 border-t border-outline-variant/20 leading-relaxed">
              {item.desc}
            </p>
          </Card>
        );
      })}
    </div>
  );
};

