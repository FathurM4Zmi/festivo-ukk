"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { clearSession, getUser } from "@/lib/auth";
import type { User } from "@/lib/types";
import {
  IconCalendar,
  IconClock,
  IconDashboard,
  IconLogout,
  IconMic,
  IconReceipt,
  IconRadio,
  IconX,
} from "./icons";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: IconDashboard },
  { href: "/admin/events", label: "Konser & Tiket", icon: IconCalendar },
  { href: "/admin/submissions", label: "Pengajuan Konser", icon: IconClock },
  { href: "/admin/artists", label: "Artis", icon: IconMic },
  { href: "/admin/radio", label: "Festivo Radio", icon: IconRadio },
  { href: "/admin/orders", label: "Pesanan", icon: IconReceipt },
];

export default function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  // Cookie hanya tersedia di browser; render setelah mount agar tidak hydration mismatch.
  useEffect(() => {
    setUser(getUser());
  }, []);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);

  const logout = () => {
    clearSession();
    router.replace("/login");
  };

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-[#17142b]/50 backdrop-blur-sm lg:hidden" onClick={onClose} />}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[260px] flex-col overflow-hidden border-r border-white/10 bg-gradient-to-b from-[#120e2b] via-[#161133] to-[#0d0a20] text-[#f5f2ff] transition-transform duration-200 lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* glow accents */}
        <div className="pointer-events-none absolute -left-16 top-10 size-48 rounded-full bg-[#6d4aff]/40 blur-[70px]" />
        <div className="pointer-events-none absolute -right-16 bottom-24 size-48 rounded-full bg-[#ff3d9a]/25 blur-[70px]" />

        <div className="relative flex h-[72px] items-center justify-between border-b border-white/10 px-4">
          <Link href="/admin" className="flex items-center" onClick={onClose}>
            <img src="/festivo-logo.png" alt="Festivo" className="h-10 w-auto object-contain" />
          </Link>
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white lg:hidden" aria-label="Tutup menu">
            <IconX />
          </button>
        </div>

        <nav className="relative flex flex-1 flex-col gap-1 p-3">
          <p className="px-3 pb-1.5 pt-2 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/35">
            Menu
          </p>
          {navItems.map((item) => {
            const active = isActive(item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-all ${
                  active
                    ? "bg-gradient-to-r from-[#6d4aff] to-[#ff3d9a] text-white shadow-[0_10px_26px_-12px_rgba(255,61,154,0.9)]"
                    : "text-white/65 hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? "text-white" : "text-white/45"}`} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="relative border-t border-white/10 p-3">
          <div className="flex items-center gap-2.5 rounded-2xl bg-white/[0.05] px-3 py-2.5">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#d7ff4f] to-[#3de0ff] text-xs font-extrabold text-[#120e2b]">
              {(user?.name || "A").charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-white">{user?.name || "Admin"}</p>
              <p className="truncate text-[11px] text-white/45">{user?.email || "admin@konser.id"}</p>
            </div>
          </div>
          <button
            onClick={logout}
            className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-white/60 transition hover:bg-white/[0.07] hover:text-[#ff7ab8]"
          >
            <IconLogout className="h-4 w-4" /> Keluar
          </button>
        </div>
      </aside>
    </>
  );
}
