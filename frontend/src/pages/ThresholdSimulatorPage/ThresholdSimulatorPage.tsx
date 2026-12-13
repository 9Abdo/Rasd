import React from 'react';
import { useParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Info } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { ErrorBanner } from '../../components/ui/ErrorBanner';
import { ThresholdSlider } from './components/ThresholdSlider';
import { SimulationStats } from './components/SimulationStats';
import { CostEstimator } from './components/CostEstimator';
import { useSimulation } from './hooks/useSimulation';
import { Stepper } from '../../components/ui/Stepper';

export const ThresholdSimulatorPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const {
    isLoading,
    error,
    threshold,
    setThreshold,
    costPerMessage,
    setCostPerMessage,
    stats,
  } = useSimulation(id);

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        <Skeleton height={60} />
        <Skeleton height={180} />
        <Skeleton height={200} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto">
        <ErrorBanner message={error.message} />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <Stepper currentStep={3} />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <Link to={`/results/${id}`} className="shrink-0">
          <Button variant="outline" size="sm">
            <ArrowLeft className={`w-4 h-4 me-1.5 ${i18n.dir() === 'rtl' ? 'rotate-180' : ''}`} />
            {t('simulator.backToResults')}
          </Button>
        </Link>
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-black text-on-surface">{t('simulator.title')}</h1>
          <p className="text-xs text-on-surface-variant mt-0.5">{t('simulator.subtitle')}</p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-card border border-primary/20 bg-primary-container/60 p-3 text-xs text-on-surface">
        <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Info className="h-4 w-4" aria-hidden="true" />
        </span>
        <p dir={i18n.dir()} className="min-w-0 flex-1 text-start leading-6">
          {t('simulator.clientNotice')}
        </p>
      </div>

      <ThresholdSlider value={threshold} onChange={setThreshold} />

      <SimulationStats
        flaggedCount={stats.simulatedFlagged}
        delta={stats.delta}
        reachability={stats.reachability}
      />

      <CostEstimator
        costPerMessage={costPerMessage}
        onCostChange={setCostPerMessage}
        totalCost={stats.totalCost}
        reachableCount={stats.reachability.reachableTotal}
      />
    </div>
  );
};

