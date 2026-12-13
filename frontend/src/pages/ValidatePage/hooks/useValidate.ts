import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { validateFile, analyzeFile } from '../../../api/analysis';
import { useAnalysisContext } from '../../../app/AnalysisContext';
import type { AnalysisRecord, AnalyzeResponse, ValidationResult } from '../../../api/types';

export function useValidate() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { file, setActiveAnalysisId } = useAnalysisContext();

  const validationQuery = useQuery<ValidationResult, Error>({
    queryKey: ['validate', file?.name, file?.size, file?.lastModified],
    queryFn: () => {
      if (!file) throw new Error('No file provided');
      return validateFile(file);
    },
    enabled: Boolean(file),
    retry: false,
  });

  const analyzeMutation = useMutation<AnalyzeResponse, Error>({
    mutationFn: () => {
      if (!file) throw new Error('No file provided');
      return analyzeFile(file);
    },
    onSuccess: (data) => {
      const analysis: AnalysisRecord = {
        id: data.analysis_id,
        created: new Date().toISOString(),
        filename: file?.name ?? '',
        summary: data.summary,
        total: data.summary.total,
        will_leave: data.summary.will_leave,
      };
      queryClient.setQueryData<AnalysisRecord[]>(['analyses'], (current) =>
        [analysis, ...(current ?? []).filter((item) => item.id !== analysis.id)]
      );
      queryClient.setQueryData(['analysis', data.analysis_id], analysis);
      void queryClient.invalidateQueries({ queryKey: ['analyses'] });
      setActiveAnalysisId(data.analysis_id);
      navigate(`/results/${data.analysis_id}`);
    },
  });

  return {
    file,
    validation: validationQuery.data,
    isLoading: validationQuery.isLoading,
    error: validationQuery.error,
    refetchValidation: validationQuery.refetch,
    runAnalysis: () => analyzeMutation.mutate(),
    isAnalyzing: analyzeMutation.isPending,
    analyzeError: analyzeMutation.error,
  };
}

