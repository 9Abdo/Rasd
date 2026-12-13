import React from 'react';
import { useTranslation } from 'react-i18next';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { Card } from '../../../components/ui/Card';
import { formatNumber } from '../../../lib/format';

export interface RiskDonutProps {
  riskLevels: {
    low: number;
    medium: number;
    high: number;
  };
}

export const RiskDonut: React.FC<RiskDonutProps> = ({ riskLevels }) => {
  const { t, i18n } = useTranslation();

  const data = [
    { name: t('results.riskLow'), value: riskLevels.low, color: '#B56BE0' },
    { name: t('results.riskMedium'), value: riskLevels.medium, color: '#8E44AD' },
    { name: t('results.riskHigh'), value: riskLevels.high, color: '#5B2C91' },
  ];

  return (
    <Card className="flex h-full min-w-0 flex-col">
      <h3 className="mb-2 text-sm font-bold text-on-surface">
        {t('results.riskDistribution')}
      </h3>
      <div className="h-[180px] w-full min-w-0 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
            <Pie
              data={data}
              innerRadius="54%"
              outerRadius="78%"
              paddingAngle={3}
              dataKey="value"
              isAnimationActive
            >
              {data.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={entry.color} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{
                backgroundColor: '#FFFFFF',
                borderColor: '#EAE4EF',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>

      <div className="grid grid-cols-3 gap-2 border-t border-outline-variant/50 pt-3 text-center">
        {data.map((item) => (
          <div key={item.name} className="flex min-w-0 flex-col items-center gap-1">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: item.color }}
                aria-hidden="true"
              />
              <span className="min-w-0 break-words text-[11px] leading-tight font-medium text-on-surface-variant">
                {item.name}
              </span>
            </div>
            <span className="text-xs font-bold tabular-nums text-on-surface">
              {formatNumber(item.value, i18n.language)}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
};

