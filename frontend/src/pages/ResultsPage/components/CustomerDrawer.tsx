import type { FC } from 'react';
import { useTranslation } from 'react-i18next';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Sparkles, AlertCircle, Phone, Mail, FileText, MessageCircle } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { formatCharge } from '../../../lib/format';
import { getRiskBarColor } from '../../../lib/risk';
import { getWhatsAppUrl } from '../../../lib/whatsapp';
import type { CustomerRecord } from '../../../api/types';

export interface CustomerDrawerProps {
  customer: CustomerRecord | null;
  onClose: () => void;
}

export const CustomerDrawer: FC<CustomerDrawerProps> = ({ customer, onClose }) => {
  const { t, i18n } = useTranslation();

  if (!customer) return null;

  const isRtl = i18n.dir() === 'rtl';

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }} modal>
      <Dialog.Portal>
        <Dialog.Overlay className="customer-drawer-overlay fixed inset-0 z-50 bg-[#292333]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          dir={isRtl ? 'rtl' : 'ltr'}
          className={`customer-drawer-panel fixed inset-y-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-surface-lowest shadow-xl outline-none md:max-w-md ${
            isRtl ? 'right-0 border-l border-outline-variant' : 'left-0 border-r border-outline-variant'
          }`}
        >
        <div className="z-10 flex shrink-0 items-center justify-between border-b border-outline-variant bg-surface-lowest p-4 sm:p-5">
          <div>
            <Dialog.Title className="text-base font-bold text-on-surface">
              {t('results.drawerTitle')}
            </Dialog.Title>
            <p dir="ltr" className="text-xs font-mono text-on-surface-variant">{customer.customer_id}</p>
          </div>
          <Dialog.Close asChild>
            <button
              type="button"
              className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-control p-2 text-on-surface-variant transition-colors hover:bg-primary-container"
              aria-label={t('ui.dismiss')}
            >
              <X className="w-5 h-5" />
            </button>
          </Dialog.Close>
        </div>

        <div className="customer-drawer-scroll min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-4 sm:space-y-6 sm:p-5">
          <div className="space-y-3 rounded-card border border-outline-variant/30 bg-surface-low p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-on-surface-variant">
                {t('results.colPrediction')}
              </span>
              <Badge variant={customer.prediction === 'will_leave' ? 'high' : 'low'}>
                {customer.prediction === 'will_leave'
                  ? t('results.willLeaveBadge')
                  : t('results.willStayBadge')}
              </Badge>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-semibold text-on-surface">{t('results.colRiskScore')}</span>
                <span className="font-bold">{customer.risk_score}%</span>
              </div>
              <div className="w-full bg-outline-variant/30 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full ${getRiskBarColor(customer.risk_score)}`}
                  style={{ width: `${customer.risk_score}%` }}
                />
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex min-w-0 items-center gap-2 rounded border border-outline-variant/20 bg-surface-lowest p-2.5">
              <FileText className="h-4 w-4 shrink-0 text-on-surface-variant" />
              <span className="shrink-0 text-on-surface-variant">{t('results.colContract')}</span>
              <span dir="auto" className="ms-auto min-w-0 text-end font-semibold text-on-surface">{customer.contract}</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="min-w-0 rounded border border-outline-variant/20 bg-surface-lowest p-2.5">
                <div className="mb-1 text-on-surface-variant">{t('results.colTenure')}</div>
                <div dir="ltr" className="font-semibold text-on-surface">
                  {customer.tenure} {t('results.months')}
                </div>
              </div>
              <div className="min-w-0 rounded border border-outline-variant/20 bg-surface-lowest p-2.5">
                <div className="mb-1 text-on-surface-variant">{t('results.colMonthly')}</div>
                <div dir="ltr" className="font-semibold text-on-surface">
                  ${formatCharge(customer.monthly_charges)}
                </div>
              </div>
            </div>
            {customer.phone && (
              <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded border border-outline-variant/20 bg-surface-lowest p-2.5">
                <div dir="ltr" className="flex min-w-0 items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0 text-primary" />
                  <span className="break-all font-mono text-on-surface">{customer.phone}</span>
                </div>
                <a
                  href={getWhatsAppUrl(customer)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold text-white bg-primary hover:bg-primary-hover active:scale-95 transition-all rounded-control shadow-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{t('results.openWhatsapp')}</span>
                </a>
              </div>
            )}
            {customer.email && (
              <div dir="ltr" className="flex min-w-0 items-start gap-2 rounded border border-outline-variant/20 bg-surface-lowest p-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-secondary" />
                <span className="min-w-0 break-all font-mono text-on-surface">{customer.email}</span>
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <AlertCircle className="w-4 h-4 text-risk-medium-fg" />
              {t('results.driversTitle')}
            </h4>
            {customer.reasons.length === 0 ? (
              <p className="text-xs text-on-surface-variant italic">{t('results.noDrivers')}</p>
            ) : (
              <div className="space-y-2">
                {customer.reasons.map((r) => (
                  <div key={r.code} className="p-2.5 rounded-card border border-outline-variant/30 bg-surface-lowest text-xs">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-on-surface">{r.text}</span>
                      <span dir="ltr" className="font-mono text-[11px] text-on-surface-variant">+{r.impact.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-outline-variant/20 h-1 rounded-full overflow-hidden">
                      <div
                        className="bg-primary-container h-full"
                        style={{ width: `${Math.min(100, Math.round(r.impact * 100))}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-primary" />
              {t('results.suggestedOffer')}
            </h4>
            <div className="p-3 rounded-card bg-primary-container/10 border border-primary-container/30 text-xs text-on-surface font-medium">
              {customer.suggested_offer || t('results.noSuggestedOffer')}
            </div>
          </div>
        </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

