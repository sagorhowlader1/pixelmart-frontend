"use client";

import { useCallback, useEffect, useState } from "react";

export interface ToastMessage {
  id: number;
  type: "success" | "error";
  message: string;
}

export function useToast() {
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const showToast = useCallback((type: ToastMessage["type"], message: string): void => {
    setToast({ id: Date.now(), type, message });
  }, []);

  const dismissToast = useCallback((): void => {
    setToast(null);
  }, []);

  return { toast, showToast, dismissToast };
}
