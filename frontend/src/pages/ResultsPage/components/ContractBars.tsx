import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer,
  BarChart,
  CartesianGrid,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from 'recharts';
import { Card } from '../../../components/ui/Card';
import { formatNumber } from '../../../lib/format';

export interface ContractBarsProps {
  byContract: Record<string, { total: number; will_leave: number }>;
}

export const ContractBars: React.FC<ContractBarsProps> = ({ byContract }) => {
  const { t, i18n } = useTranslation();
  const contractLabels: Record<string, string> = {
    'Month-to-month': t('results.contractMonthly'),
    'One year': t('results.contractOneYear'),
    'Two year': t('results.contractTwoYear'),
  };

  const data = Object.entries(byContract).map(([contract, stats]) => ({
    contract: contractLabels[contract] || contract,
    total: stats.total,
    will_leave: stats.will_leave,
  }));

  return (
    <Card className="flex flex-col h-full">
      <h3 className="mb-2 text-sm font-bold text-on-surface">
        {t('results.contractDistribution')}
      </h3>
      <div className="min-h-[220px] w-full flex-1">
        {data.length === 0 ? (
          <div className="flex h-full items-center justify-center text-xs text-on-surface-variant">
            {t('ui.emptyDesc')}
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 16, right: 8, left: 0, bottom: 0 }}
              barGap={6}
              barCategoryGap="28%"
            >
              <CartesianGrid vertical={false} stroke="#EAE4EF" strokeDasharray="3 3" />
              <XAxis
                dataKey="contract"
                tick={{ fontSize: 11, fill: '#706879' }}
                tickLine={false}
                axisLine={{ stroke: '#DDD2E8' }}
                interval={0}
              />
              <YAxis
                allowDecimals={false}
                domain={[0, (max: number) => Math.max(1, Math.ceil(max))]}
                tickFormatter={(value: number) => formatNumber(value, i18n.language)}
                tick={{ fontSize: 10, fill: '#706879' }}
                tickLine={false}
                axisLine={false}
                width={32}
              />
              <Tooltip
                formatter={(value: number | string, name: string) => [
                  formatNumber(Number(value), i18n.language),
                  name === 'total' ? t('results.total') : t('results.willLeave'),
                ]}
                contentStyle={{
                  backgroundColor: '#FFFFFF',
                  borderColor: '#DDD2E8',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: '0 4px 12px rgba(41, 35, 51, 0.1)',
                }}
                itemStyle={{ padding: '2px 0' }}
                cursor={{ fill: '#F1E8F8', opacity: 0.45 }}
              />
              <Legend
                verticalAlign="bottom"
                height={30}
                iconType="circle"
                iconSize={8}
                wrapperStyle={{ fontSize: '11px', paddingTop: '6px' }}
              />
              <Bar
                dataKey="total"
                name={t('results.total')}
                fill="#8E44AD"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
              <Bar
                dataKey="will_leave"
                name={t('results.willLeave')}
                fill="#5B2C91"
                radius={[4, 4, 0, 0]}
                maxBarSize={36}
              />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </Card>
  );
};

