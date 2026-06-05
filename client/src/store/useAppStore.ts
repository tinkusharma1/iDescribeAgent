import { create } from 'zustand';
import type {
  ParsedFile,
  AgentAnalysis,
  AnalyzedAgent,
  AnalysisStatus,
} from '../types';

interface AppState {
  // File state
  files: ParsedFile[];
  setFiles: (files: ParsedFile[]) => void;

  // Analysis state
  analysis: AgentAnalysis | null;
  setAnalysis: (analysis: AgentAnalysis) => void;

  // Status
  status: AnalysisStatus;
  setStatus: (status: AnalysisStatus) => void;
  statusMessage: string;
  setStatusMessage: (msg: string) => void;

  // Search
  searchQuery: string;
  setSearchQuery: (query: string) => void;

  // Selected agent
  selectedAgent: AnalyzedAgent | null;
  setSelectedAgent: (agent: AnalyzedAgent | null) => void;

  // Reset
  reset: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  files: [],
  setFiles: (files) => set({ files }),

  analysis: null,
  setAnalysis: (analysis) => set({ analysis, status: 'complete' }),

  status: 'idle',
  setStatus: (status) => set({ status }),
  statusMessage: '',
  setStatusMessage: (statusMessage) => set({ statusMessage }),

  searchQuery: '',
  setSearchQuery: (searchQuery) => set({ searchQuery }),

  selectedAgent: null,
  setSelectedAgent: (selectedAgent) => set({ selectedAgent }),

  reset: () =>
    set({
      files: [],
      analysis: null,
      status: 'idle',
      statusMessage: '',
      searchQuery: '',
      selectedAgent: null,
    }),
}));
