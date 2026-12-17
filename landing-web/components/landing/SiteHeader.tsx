"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import ThemeToggle from "./ThemeToggle";

const LINKS = [
  { label: "Konser", href: "#konser" },
  { label: "Tiket", href: "#tiket" },
  { label: "Detail", href: "#venue" },
  { label: "Radio", href: "#radio" },
];

export default function SiteHeader() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5 sm:pt-4">
      <div
        className={`mx-auto flex max-w-[1280px] items-center justify-between gap-4 rounded-full border px-3 py-2.5 pl-4 transition-all duration-300 sm:pl-5 ${
          scrolled
            ? "glass-strong border-line-strong shadow-[0_18px_50px_-24px_rgba(124,92,255,0.8)]"
            : "border-transparent bg-transparent"
        }`}
      >
        <a
          href="#top"
          aria-label="Festivo — beranda"
          className="flex items-center"
        >
          <img
            src="/festivo-logo.png"
            alt="Festivo"
            className="h-9 w-auto object-contain sm:h-10"
          />
        </a>

        <nav className="hidden items-center gap-1 rounded-full border border-line bg-mist/[0.04] p-1 md:flex">
          {LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-full px-4 py-2 font-mono text-[11px] uppercase tracking-[0.14em] text-mist-soft transition-colors hover:bg-mist/10 hover:text-lime"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <a
            href="http://localhost:3000/login"
            className="hidden items-center gap-2 rounded-full bg-lime px-5 py-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-void transition-all hover:bg-mist hover:shadow-[0_0_28px_-4px_rgba(215,255,79,0.8)] sm:inline-flex"
          >
            Masuk Admin
            <svg
              viewBox="0 0 24 24"
              className="size-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>

          <button
            type="button"
            aria-label="Buka menu"
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="grid size-10 place-items-center rounded-full border border-line-strong bg-mist/[0.06] text-mist md:hidden"
          >
            <span className="relative block h-3.5 w-5">
              <span
                className={`absolute left-0 top-0 h-0.5 w-5 rounded-full bg-mist transition-transform duration-300 ${
                  open ? "translate-y-[6px] rotate-45" : ""
                }`}
              />
              <span
                className={`absolute bottom-0 left-0 h-0.5 w-5 rounded-full bg-mist transition-transform duration-300 ${
                  open ? "-translate-y-[6px] -rotate-45" : ""
                }`}
              />
            </span>
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="glass-strong mx-auto mt-3 max-w-[1280px] rounded-3xl p-3 md:hidden"
          >
            {LINKS.map((link, index) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="flex items-center gap-3 rounded-2xl px-4 py-3.5 transition-colors hover:bg-mist/[0.06]"
              >
                <span className="font-mono text-[10px] tracking-[0.16em] text-lime">
                  0{index + 1}
                </span>
                <span className="font-display text-lg font-bold text-mist">
                  {link.label}
                </span>
              </a>
            ))}
            <a
              href="http://localhost:3000/login"
              className="mt-2 flex items-center justify-center rounded-2xl bg-lime px-4 py-3.5 font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-void"
            >
              Masuk Admin
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
