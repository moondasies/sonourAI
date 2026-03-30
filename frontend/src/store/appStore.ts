import { create } from 'zustand';
import type { HospitalConfig, SystemStats } from '../types';

interface AppState {
  hospital: HospitalConfig | null;
  stats: SystemStats | null;
  setupComplete: boolean;
  currentSetupStep: number;

  setHospital: (config: HospitalConfig) => void;
  setStats: (stats: SystemStats) => void;
  setSetupComplete: (v: boolean) => void;
  setCurrentSetupStep: (step: number) => void;
}

export const useAppStore = create<AppState>((set) => ({
  hospital: null,
  stats: null,
  setupComplete: false,
  currentSetupStep: 0,

  setHospital: (config) =>
    set({ hospital: config, setupComplete: config.setup_complete }),

  setStats: (stats) => set({ stats }),

  setSetupComplete: (v) => set({ setupComplete: v }),

  setCurrentSetupStep: (step) => set({ currentSetupStep: step }),
}));
