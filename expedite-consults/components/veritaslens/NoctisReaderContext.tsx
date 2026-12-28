'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';
import { NoctisReaderModal } from './NoctisReaderModal';

export interface NoctisReaderRequest {
  url: string;
  title: string;
  sourceName?: string;
  publishedAt?: string;
  summary?: string;
  ratingLabel?: string;
  subjectFocus?: string;
  fallbackFullText?: string;
}

interface NoctisReaderContextValue {
  openReader: (req: NoctisReaderRequest) => void;
  closeReader: () => void;
}

const NoctisReaderContext = createContext<NoctisReaderContextValue>({
  openReader: () => {},
  closeReader: () => {},
});

export const NoctisReaderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeRequest, setActiveRequest] = useState<NoctisReaderRequest | null>(null);

  const openReader = useCallback((req: NoctisReaderRequest) => {
    if (!req?.url && !req?.title) return;
    setActiveRequest(req);
  }, []);

  const closeReader = useCallback(() => {
    setActiveRequest(null);
  }, []);

  return (
    <NoctisReaderContext.Provider value={{ openReader, closeReader }}>
      {children}
      <NoctisReaderModal request={activeRequest} onClose={closeReader} />
    </NoctisReaderContext.Provider>
  );
};

export function useNoctisReader(): NoctisReaderContextValue {
  return useContext(NoctisReaderContext);
}
