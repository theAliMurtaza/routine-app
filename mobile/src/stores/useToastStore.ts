import { create } from 'zustand';

export type ToastVariant = 'success' | 'warning' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  subtitle?: string;
  variant: ToastVariant;
}

interface ToastState {
  toast: ToastMessage | null;
  showToast: (title: string, variant?: ToastVariant, subtitle?: string) => void;
  hideToast: () => void;
}

let timerRef: ReturnType<typeof setTimeout> | null = null;

export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  showToast: (title, variant = 'success', subtitle) => {
    if (timerRef) clearTimeout(timerRef);
    const id = `toast-${Date.now()}`;
    set({ toast: { id, title, subtitle, variant } });
    timerRef = setTimeout(() => {
      set((state) => (state.toast?.id === id ? { toast: null } : state));
    }, 3200);
  },
  hideToast: () => {
    if (timerRef) clearTimeout(timerRef);
    set({ toast: null });
  },
}));
