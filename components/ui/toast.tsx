"use client";

import type { ToastMessage } from "@/lib/use-toast";

interface ToastNoticeProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function ToastNotice({ toast, onDismiss }: ToastNoticeProps): React.JSX.Element | null {
  if (!toast) {
    return null;
  }

  return (
    <div
      role={toast.type === "error" ? "alert" : "status"}
      aria-live={toast.type === "error" ? "assertive" : "polite"}
      className="fixed bottom-6 right-4 z-50 flex max-w-sm items-start gap-3 rounded-md border bg-card p-4 text-sm shadow-lg sm:right-6"
    >
      <span className={toast.type === "error" ? "text-destructive" : "text-emerald-700"}>
        {toast.message}
      </span>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="ml-auto text-muted-foreground transition hover:text-foreground"
      >
        ×
      </button>
    </div>
  );
}
