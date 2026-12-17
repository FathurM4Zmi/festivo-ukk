"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Sidebar from "./Sidebar";
import { IconMenu } from "./icons";

const titles: { match: (p: string) => boolean; title: string; subtitle: string }[] = [
  { match: (p) => p === "/admin", title: "Dashboard", subtitle: "Diagram ringkas penjualan tiket konser" },
  { match: (p) => p.startsWith("/admin/events/"), title: "Detail Konser", subtitle: "Kelola informasi konser dan kelas tiket" },
  { match: (p) => p.startsWith("/admin/events"), title: "Konser", subtitle: "Daftar konser dan kuota tiket" },
  { match: (p) => p.startsWith("/admin/submissions"), title: "Pengajuan Konser", subtitle: "Setujui atau tolak konser yang diajukan organizer" },
  { match: (p) => p.startsWith("/admin/artists"), title: "Artis", subtitle: "Data penyanyi dan musisi" },
  { match: (p) => p.startsWith("/admin/radio"), title: "Festivo Radio", subtitle: "Kelola playlist Spotify untuk landing page & mobile" },
  { match: (p) => p.startsWith("/admin/orders/"), title: "Detail Pesanan", subtitle: "Verifikasi pembayaran pelanggan" },
  { match: (p) => p.startsWith("/admin/orders"), title: "Pesanan", subtitle: "Daftar pesanan tiket pelanggan" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [today, setToday] = useState("");
  const meta = titles.find((t) => t.match(pathname)) || titles[0];

  useEffect(() => {
    setToday(
      new Date().toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    );
  }, []);

  return (
    <div className="min-h-screen bg-[#f4f2fc]">
      <Sidebar open={open} onClose={() => setOpen(false)} />

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 border-b border-[#e6e1f5] bg-[#f4f2fc]/80 backdrop-blur-xl">
          <div className="flex h-[72px] items-center gap-4 px-4 sm:px-6 lg:px-8">
            <button
              onClick={() => setOpen(true)}
              className="rounded-xl border border-[#d5cdee] bg-white p-2 text-[#5b5678] transition hover:border-[#b9a8ff] hover:text-[#6d4aff] lg:hidden"
              aria-label="Buka menu"
            >
              <IconMenu />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-[15px] font-bold tracking-tight text-[#17142b]">
                {meta.title}
              </h1>
              <p className="truncate text-xs text-[#8d88a8]">{meta.subtitle}</p>
            </div>

            <span className="hidden items-center gap-2 rounded-full border border-[#e6e1f5] bg-white px-3.5 py-1.5 text-xs text-[#5b5678] md:inline-flex">
              <span className="size-1.5 rounded-full bg-[#6d4aff]" />
              {today}
            </span>
          </div>
        </header>

        <main className="mx-auto max-w-[1400px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
