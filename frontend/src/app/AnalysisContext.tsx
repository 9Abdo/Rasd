import React, { createContext, useContext, useState, useMemo, useCallback } from 'react';

interface AnalysisContextValue {
  file: File | null;
  setFile: (file: File | null) => void;
  activeAnalysisId: string | null;
  setActiveAnalysisId: (id: string | null) => void;
  selectedCustomerIds: string[];
  setSelectedCustomerIds: (ids: string[]) => void;
  toggleCustomerSelection: (id: string) => void;
  clearSelection: () => void;
}

const AnalysisContext = createContext<AnalysisContextValue | undefined>(undefined);

export const AnalysisProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [file, setFile] = useState<File | null>(null);
  const [activeAnalysisId, setActiveAnalysisIdState] = useState<string | null>(() => {
    try {
      return sessionStorage.getItem('rasd_active_analysis');
    } catch {
      return null;
    }
  });
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);

  const setFileSafely = useCallback((nextFile: File | null) => {
    if (nextFile !== file) {
      setActiveAnalysisIdState(null);
      setSelectedCustomerIds([]);
      try {
        sessionStorage.removeItem('rasd_active_analysis');
      } catch {
        // ignore storage restrictions
      }
    }
    setFile(nextFile);
  }, [file]);

  const setActiveAnalysisIdSafely = useCallback((id: string | null) => {
    setActiveAnalysisIdState(id);
    try {
      if (id) sessionStorage.setItem('rasd_active_analysis', id);
      else sessionStorage.removeItem('rasd_active_analysis');
    } catch {
      // ignore storage restrictions
    }
  }, []);

  const toggleCustomerSelection = useCallback((id: string) => {
    setSelectedCustomerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedCustomerIds([]);
  }, []);

  const value = useMemo(
    () => ({
      file,
      setFile: setFileSafely,
      activeAnalysisId,
      setActiveAnalysisId: setActiveAnalysisIdSafely,
      selectedCustomerIds,
      setSelectedCustomerIds,
      toggleCustomerSelection,
      clearSelection,
    }),
    [
      file,
      activeAnalysisId,
      selectedCustomerIds,
      setFileSafely,
      setActiveAnalysisIdSafely,
      toggleCustomerSelection,
      clearSelection,
    ]
  );

  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export function useAnalysisContext(): AnalysisContextValue {
  const context = useContext(AnalysisContext);
  if (!context) {
    throw new Error('useAnalysisContext must be used within an AnalysisProvider');
  }
  return context;
}
