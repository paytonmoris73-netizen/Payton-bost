import { create } from 'zustand';

export interface DialogSpec {
  title: string;
  message?: string;
  confirm?: string;
  cancel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
}

interface Ui {
  dialog: DialogSpec | null;
  toast: { id: number; text: string } | null;
}

export const useUi = create<Ui>()(() => ({ dialog: null, toast: null }));

// Alert.alert does nothing on web, so dialogs are rendered by the app itself.
export const confirm = (dialog: DialogSpec) => useUi.setState({ dialog });
export const closeDialog = () => useUi.setState({ dialog: null });
export const toast = (text: string) => useUi.setState({ toast: { id: Date.now(), text } });
export const errorText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
