"use client";

import { useEffect } from "react";
import { IconAlert, IconCheck, IconX } from "./icons";

/* ------------------------------- Modal ------------------------------- */

export function Modal({
  open,
  title,
  description,
  onClose,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  title: string;
  description?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "md" | "lg";
}) {
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-[#120e2b]/55 p-4 backdrop-blur-sm sm:items-center">
      <div
        className={`my-8 w-full ${size === "lg" ? "max-w-3xl" : "max-w-xl"} overflow-hidden rounded-2xl border border-[#e6e1f5] bg-white shadow-[0_30px_80px_-30px_rgba(23,20,43,0.5)]`}
      >
        <div className="flex items-start justify-between gap-4 bg-gradient-to-r from-[#f4f1ff] to-white px-5 py-4">
          <div>
            <h2 className="font-display text-[15px] font-bold text-[#17142b]">{title}</h2>
            {description && <p className="mt-1 text-xs text-[#8d88a8]">{description}</p>}
          </div>
          <button
            onClick={onClose}
            className="-mr-1 rounded-lg p-1.5 text-[#9d98b8] transition hover:bg-[#efeaff] hover:text-[#6d4aff]"
            aria-label="Tutup"
          >
            <IconX />
          </button>
        </div>

        <div className="px-5 py-5">{children}</div>

        {footer && (
          <div className="flex items-center justify-end gap-2 border-t border-[#e6e1f5] bg-[#faf9ff] px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------- Alert ------------------------------- */

export function Alert({
  type,
  message,
  onClose,
}: {
  type: "success" | "error";
  message: string;
  onClose?: () => void;
}) {
  const isError = type === "error";
  return (
    <div
      className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm ${
        isError
          ? "border-rose-200 bg-rose-50 text-rose-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      {isError ? <IconAlert className="mt-0.5 h-4 w-4 shrink-0" /> : <IconCheck className="mt-0.5 h-4 w-4 shrink-0" />}
      <p className="flex-1">{message}</p>
      {onClose && (
        <button onClick={onClose} className="shrink-0 opacity-60 transition hover:opacity-100">
          <IconX className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

/* ---------------------------- Confirm ------------------------------- */

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Hapus",
  loading,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Modal
      open={open}
      title={title}
      onClose={onClose}
      footer={
        <>
          <button className="btn-ghost" onClick={onClose} disabled={loading}>
            Batal
          </button>
          <button className="btn-danger" onClick={onConfirm} disabled={loading}>
            {loading ? "Memproses..." : confirmLabel}
          </button>
        </>
      }
    >
      <p className="text-sm leading-relaxed text-[#5b5678]">{message}</p>
    </Modal>
  );
}

/* --------------------------- Empty state ---------------------------- */

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center">
      <div className="grid h-11 w-11 place-items-center rounded-xl border border-[#e6e1f5] bg-[#f4f1ff] text-[#6d4aff]">
        {icon}
      </div>
      <div>
        <p className="text-sm font-semibold text-[#17142b]">{title}</p>
        {description && <p className="mt-1 text-xs text-[#8d88a8]">{description}</p>}
      </div>
      {action}
    </div>
  );
}

/* ----------------------------- Progress ----------------------------- */

export function Progress({ value, className = "" }: { value: number; className?: string }) {
  const safe = Math.max(0, Math.min(value, 100));
  const color =
    safe >= 90
      ? "from-rose-500 to-rose-400"
      : safe >= 60
        ? "from-amber-500 to-orange-400"
        : "from-[#6d4aff] via-[#8b5cff] to-[#ff3d9a]";

  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-[#efeafc] ${className}`}>
      <div
        className={`h-full rounded-full bg-gradient-to-r ${color} transition-all`}
        style={{ width: `${safe}%` }}
      />
    </div>
  );
}

/* ----------------------------- Spinner ------------------------------ */

export function Loading({ label = "Memuat data..." }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-[#8d88a8]">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-[#e6e1f5] border-t-[#6d4aff]" />
      {label}
    </div>
  );
}
