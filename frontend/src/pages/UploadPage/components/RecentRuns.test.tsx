import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { AnalysisProvider } from '../../../app/AnalysisContext';
import '../../../i18n';
import type { AnalysisRecord } from '../../../api/types';

const { deleteAnalysis, deleteAllAnalyses, listAnalyses } = vi.hoisted(() => ({
  deleteAnalysis: vi.fn(),
  deleteAllAnalyses: vi.fn(),
  listAnalyses: vi.fn(),
}));

vi.mock('../../../api/analysis', () => ({
  deleteAnalysis,
  deleteAllAnalyses,
  listAnalyses,
}));

import { RecentRuns } from './RecentRuns';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('RecentRuns', () => {
  const analysis: AnalysisRecord = {
    id: 'analysis-1',
    created: '2026-11-25T10:00:00.000Z',
    filename: 'customers.csv',
    total: 4,
    will_leave: 2,
  };

  const renderRuns = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: Infinity } },
    });
    queryClient.setQueryData(['analyses'], [analysis]);
    render(
      <QueryClientProvider client={queryClient}>
        <AnalysisProvider>
          <MemoryRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
            <RecentRuns />
          </MemoryRouter>
        </AnalysisProvider>
      </QueryClientProvider>,
    );
    return queryClient;
  };

  it('removes a deleted analysis immediately and reports success after the API confirms', async () => {
    let resolveDelete!: (result: { deleted_analysis_id: string }) => void;
    deleteAnalysis.mockImplementation(
      () => new Promise((resolve) => {
        resolveDelete = resolve;
      }),
    );
    listAnalyses.mockResolvedValue([]);
    const queryClient = renderRuns();

    fireEvent.click(screen.getByRole('button', { name: 'حذف التحليل customers.csv' }));
    fireEvent.click(screen.getByRole('button', { name: 'حذف التحليل' }));

    await waitFor(() => {
      expect(queryClient.getQueryData(['analyses'])).toEqual([]);
    });
    expect(screen.getByRole('heading', { name: 'لا توجد تحليلات سابقة بعد.' })).not.toBeNull();

    resolveDelete({ deleted_analysis_id: analysis.id });
    expect(await screen.findByText('تم حذف التحليل وجميع بياناته بنجاح.')).not.toBeNull();
    queryClient.clear();
  });

  it('restores the analysis if the delete request fails', async () => {
    deleteAnalysis.mockRejectedValue(new Error('تعذر الحذف'));
    const queryClient = renderRuns();

    fireEvent.click(screen.getByRole('button', { name: 'حذف التحليل customers.csv' }));
    fireEvent.click(screen.getByRole('button', { name: 'حذف التحليل' }));

    expect(await screen.findByText('تعذر الحذف')).not.toBeNull();
    expect(queryClient.getQueryData(['analyses'])).toEqual([analysis]);
    expect(screen.getByRole('table').querySelectorAll('tbody tr').length).toBe(1);
    queryClient.clear();
  });
});
