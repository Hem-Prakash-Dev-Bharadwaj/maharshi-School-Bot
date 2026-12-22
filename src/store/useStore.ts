import { create } from 'zustand';

interface AppState {
  isSpeaking: boolean;
  setIsSpeaking: (val: boolean) => void;
}

export const useStore = create<AppState>((set) => ({
  isSpeaking: false,
  setIsSpeaking: (val) => set({ isSpeaking: val }),
}));
