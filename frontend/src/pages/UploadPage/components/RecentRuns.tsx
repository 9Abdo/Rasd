import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight, Trash2 } from 'lucide-react';
import { useRecentAnalyses } from '../hooks/useRecentAnalyses';
import { formatDate, formatNumber } from '../../../lib/format';
import { Table, TableBody, TableCell, TableHeadCell, TableHeader, TableRow } from '../../../components/ui/Table';
import { Skeleton } from '../../../components/ui/Skeleton';
import { EmptyState } from '../../../components/ui/EmptyState';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Modal } from '../../../components/ui/Modal';
import { Toast } from '../../../components/ui/Toast';
import { deleteAnalysis, deleteAllAnalyses } from '../../../api/analysis';
import type { AnalysisRecord, CampaignSummaryRecord } from '../../../api/types';
import { useQueryClient } from '@tanstack/react-query';
import { useAnalysisContext } from '../../../app/AnalysisContext';

export const RecentRuns: React.FC = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { data: runs, isLoading, isError } = useRecentAnalyses();
  const queryClient = useQueryClient();
  const { activeAnalysisId, setActiveAnalysisId, clearSelection } = useAnalysisContext();
  const [analysisToDelete, setAnalysisToDelete] = useState<AnalysisRecord | null>(null);
  const [deleteAllOpen, setDeleteAllOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [toastOpen, setToastOpen] = useState(false);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [toastMessage, setToastMessage] = useState('');

  const refreshAnalyses = () => {
    void queryClient.invalidateQueries({ queryKey: ['analyses'] });
  };

  const confirmDeleteAnalysis = async () => {
    if (!analysisToDelete) return;
    const analysisId = analysisToDelete.id;
    const previousAnalyses = queryClient.getQueryData<AnalysisRecord[]>(['analyses']);
    setDeleting(true);
    try {
      await queryClient.cancelQueries({ queryKey: ['analyses'] });
      queryClient.setQueryData<AnalysisRecord[]>(['analyses'], (current) =>
        current?.filter((analysis) => analysis.id !== analysisId)
      );
      await deleteAnalysis(analysisId);
      if (activeAnalysisId === analysisId) {
        setActiveAnalysisId(null);
        clearSelection();
      }
      queryClient.removeQueries({ queryKey: ['analysis', analysisId] });
      queryClient.removeQueries({ queryKey: ['customers', analysisId] });
      queryClient.removeQueries({ queryKey: ['allCustomers', analysisId] });
      const campaigns = queryClient.getQueryData<CampaignSummaryRecord[]>(['campaigns']);
      const deletedCampaignIds = campaigns
        ?.filter((campaign) => campaign.analysis_id === analysisId)
        .map((campaign) => campaign.id) ?? [];
      if (campaigns) {
        queryClient.setQueryData(
          ['campaigns'],
          campaigns.filter((campaign) => campaign.analysis_id !== analysisId)
        );
      }
      deletedCampaignIds.forEach((campaignId) => {
        queryClient.removeQueries({ queryKey: ['campaignDetail', campaignId] });
      });
      refreshAnalyses();
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setToastType('success');
      setToastMessage('تم حذف التحليل وجميع بياناته بنجاح.');
      setToastOpen(true);
      setAnalysisToDelete(null);
    } catch (reason) {
      if (previousAnalyses) {
        queryClient.setQueryData(['analyses'], previousAnalyses);
      }
      setToastType('error');
      setToastMessage(reason instanceof Error ? reason.message : 'تعذر حذف التحليل.');
      setToastOpen(true);
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteAll = async () => {
    const previousAnalyses = queryClient.getQueryData<AnalysisRecord[]>(['analyses']);
    setDeleting(true);
    try {
      await queryClient.cancelQueries({ queryKey: ['analyses'] });
      queryClient.setQueryData<AnalysisRecord[]>(['analyses'], []);
      await deleteAllAnalyses();
      setActiveAnalysisId(null);
      clearSelection();
      queryClient.removeQueries({ queryKey: ['analysis'] });
      queryClient.removeQueries({ queryKey: ['customers'] });
      queryClient.removeQueries({ queryKey: ['allCustomers'] });
      queryClient.removeQueries({ queryKey: ['campaignDetail'] });
      queryClient.setQueryData<CampaignSummaryRecord[]>(['campaigns'], []);
      refreshAnalyses();
      void queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      setToastType('success');
      setToastMessage('تم حذف جميع التحليلات والبيانات بنجاح.');
      setToastOpen(true);
      setDeleteAllOpen(false);
    } catch (reason) {
      if (previousAnalyses) {
        queryClient.setQueryData(['analyses'], previousAnalyses);
      }
      setToastType('error');
      setToastMessage(reason instanceof Error ? reason.message : 'تعذر حذف البيانات.');
      setToastOpen(true);
    } finally {
      setDeleting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton height={24} width={180} />
        <Skeleton height={120} />
      </div>
    );
  }

  return (
    <div>
      {isError || !runs || runs.length === 0 ? (
        <EmptyState title={t('upload.recentEmpty')} />
      ) : (
      <>
      <div className="flex justify-end mb-3">
        <Button
          type="button"
          variant="danger"
          size="sm"
          onClick={() => setDeleteAllOpen(true)}
          className="gap-1.5"
        >
          <Trash2 className="w-4 h-4" />
          حذف كل التحليلات
        </Button>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHeadCell>{t('upload.filename')}</TableHeadCell>
            <TableHeadCell>{t('upload.date')}</TableHeadCell>
            <TableHeadCell>{t('upload.total')}</TableHeadCell>
            <TableHeadCell>{t('upload.willLeave')}</TableHeadCell>
            <TableHeadCell className="text-end">{t('upload.viewResults')}</TableHeadCell>
            <TableHeadCell className="text-center">حذف</TableHeadCell>
          </TableRow>
        </TableHeader>
        <TableBody>
          {runs.map((run) => (
            <TableRow
              key={run.id}
              isClickable
              onClick={() => navigate(`/results/${run.id}`)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') navigate(`/results/${run.id}`);
              }}
            >
              <TableCell className="font-semibold text-primary">{run.filename}</TableCell>
              <TableCell className="text-on-surface-variant text-xs">
                {formatDate(run.created, i18n.language)}
              </TableCell>
              <TableCell>{formatNumber(run.total ?? 0, i18n.language)}</TableCell>
              <TableCell>
                <Badge variant="high">
                  {formatNumber(run.will_leave ?? 0, i18n.language)}
                </Badge>
              </TableCell>
              <TableCell className="text-end">
                <span className="inline-flex items-center text-primary text-xs font-semibold">
                  <ArrowUpRight className="w-4 h-4 ms-1" />
                </span>
              </TableCell>
              <TableCell className="text-center" onClick={(event) => event.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => setAnalysisToDelete(run)}
                  className="inline-flex items-center justify-center w-9 h-9 rounded-control border border-error/30 text-error hover:bg-error-container"
                  title="حذف التحليل"
                  aria-label={`حذف التحليل ${run.filename}`}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      </>
      )}
      <Modal
        isOpen={Boolean(analysisToDelete)}
        onClose={() => setAnalysisToDelete(null)}
        title="تأكيد حذف التحليل"
        maxWidth="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAnalysisToDelete(null)}
              disabled={deleting}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => void confirmDeleteAnalysis()}
              isLoading={deleting}
            >
              حذف التحليل
            </Button>
          </>
        }
      >
        <p className="text-sm text-on-surface-variant" dir="rtl">
          هل تريد حذف التحليل <strong>{analysisToDelete?.filename}</strong> وجميع العملاء والحملات المرتبطين به نهائيًا؟
        </p>
      </Modal>
      <Modal
        isOpen={deleteAllOpen}
        onClose={() => setDeleteAllOpen(false)}
        title="تأكيد حذف جميع البيانات"
        maxWidth="sm"
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeleteAllOpen(false)}
              disabled={deleting}
            >
              إلغاء
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={() => void confirmDeleteAll()}
              isLoading={deleting}
            >
              حذف الكل
            </Button>
          </>
        }
      >
        <p className="text-sm text-on-surface-variant" dir="rtl">
          سيؤدي ذلك إلى حذف جميع التحليلات والعملاء والحملات نهائيًا ولا يمكن التراجع عنه.
        </p>
      </Modal>
      <Toast
        type={toastType}
        message={toastMessage}
        isOpen={toastOpen}
        onClose={() => setToastOpen(false)}
      />
    </div>
  );
};

