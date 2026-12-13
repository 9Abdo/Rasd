import React from 'react';
import { useTranslation } from 'react-i18next';
import { Card } from '../../../components/ui/Card';
import type { ModelFactor } from '../../../api/types';

export interface FactorsChartProps {
  factors: ModelFactor[];
}

export const FactorsChart: React.FC<FactorsChartProps> = ({ factors }) => {
  const { t, i18n } = useTranslation();
  const isRtl = i18n.dir() === 'rtl';
  const factorLabelKeys: Record<string, string> = {
    gender: 'model.factorNames.gender',
    SeniorCitizen: 'model.factorNames.seniorCitizen',
    Partner: 'model.factorNames.partner',
    Dependents: 'model.factorNames.dependents',
    tenure: 'model.factorNames.tenure',
    PhoneService: 'model.factorNames.phoneService',
    MultipleLines: 'model.factorNames.multipleLines',
    InternetService: 'model.factorNames.internetService',
    OnlineSecurity: 'model.factorNames.onlineSecurity',
    OnlineBackup: 'model.factorNames.onlineBackup',
    DeviceProtection: 'model.factorNames.deviceProtection',
    TechSupport: 'model.factorNames.techSupport',
    StreamingTV: 'model.factorNames.streamingTv',
    StreamingMovies: 'model.factorNames.streamingMovies',
    Contract: 'model.factorNames.contract',
    PaperlessBilling: 'model.factorNames.paperlessBilling',
    PaymentMethod: 'model.factorNames.paymentMethod',
    MonthlyCharges: 'model.factorNames.monthlyCharges',
    MonthlyCharge: 'model.factorNames.monthlyCharges',
  };

  const data = factors.map((f) => ({
    name: factorLabelKeys[f.name] ? t(factorLabelKeys[f.name]) : f.name,
    strength: f.strength,
    color: '#5B2C91',
  }));
  const maxStrength = Math.max(0, ...data.map((factor) => factor.strength));
  const scaleMax = Math.max(0.1, Math.ceil(maxStrength * 10) / 10);

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-outline-variant/20 pb-3">
        <div>
          <h3 className="text-base font-bold text-on-surface">
            {t('model.factorsTitle')}
          </h3>
          <p className="text-xs text-on-surface-variant mt-0.5">
            {t('model.factorsDesc')}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <div dir={isRtl ? 'rtl' : 'ltr'} className="space-y-1.5">
          {data.map((factor) => (
            <div
              key={factor.name}
              className="group grid grid-cols-[minmax(7rem,10rem)_minmax(0,1fr)_2.75rem] items-center gap-2 rounded-control px-1 py-0.5 transition-colors hover:bg-primary-container/50 sm:gap-3"
            >
              <span
                dir={isRtl ? 'rtl' : 'ltr'}
                title={factor.name}
                className={`truncate text-xs font-semibold leading-5 text-primary ${
                  isRtl ? 'text-end' : 'text-start'
                }`}
              >
                {factor.name}
              </span>
              <div
                dir={isRtl ? 'rtl' : 'ltr'}
                className="flex h-3 overflow-hidden rounded-full bg-primary-container transition-colors group-hover:bg-primary/20"
                role="img"
                aria-label={`${factor.name}: ${factor.strength.toFixed(3)}`}
                title={`${factor.name} · ${factor.strength.toFixed(3)}`}
              >
                <div
                  className="h-full rounded-full bg-primary transition-[width,background-color] group-hover:bg-primary-hover"
                  style={{ width: `${Math.min(100, (factor.strength / scaleMax) * 100)}%` }}
                />
              </div>
              <bdi className="text-end font-mono text-[11px] font-semibold tabular-nums text-primary">
                {factor.strength.toFixed(3)}
              </bdi>
            </div>
          ))}
        </div>
        <div
          dir={isRtl ? 'rtl' : 'ltr'}
          className="grid grid-cols-[minmax(7rem,10rem)_minmax(0,1fr)_2.75rem] items-center gap-2 border-t border-outline-variant/30 pt-1.5 text-[10px] text-on-surface-variant sm:gap-3"
        >
          <span />
          <div className="flex justify-between font-mono">
            <span>0</span>
            <span>{scaleMax.toFixed(1)}</span>
          </div>
          <span />
        </div>
      </div>
    </Card>
  );
};

