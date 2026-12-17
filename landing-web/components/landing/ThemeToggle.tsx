"use client";

import { motion } from "framer-motion";
import { useEffect, useState } from "react";

type Theme = "dark" | "light";

type ViewTransitionDoc = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

export default function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const current = (document.documentElement.dataset.theme as Theme) || "dark";
    setTheme(current);
    setMounted(true);
  }, []);

  const toggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const apply = () => {
      root.dataset.theme = next;
      try {
        localStorage.setItem("festivo-theme", next);
      } catch {
        /* ignore */
      }
    };

    setTheme(next);

    const rect = e.currentTarget.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    const doc = document as ViewTransitionDoc;

    if (doc.startViewTransition && !reduceMotion) {
      // Efek riak lingkaran dari tombol switch (realistis, bukan ganti mendadak)
      root.style.setProperty("--vt-x", `${x}px`);
      root.style.setProperty("--vt-y", `${y}px`);
      root.classList.add("theme-vt");
      const transition = doc.startViewTransition(apply);
      transition.finished.finally(() => root.classList.remove("theme-vt"));
    } else {
      // Fallback: transisi warna halus di seluruh elemen
      root.classList.add("theme-anim");
      apply();
      window.setTimeout(() => root.classList.remove("theme-anim"), 620);
    }
  };

  const isLight = theme === "light";

  return (
    <button
      type="button"
      onClick={toggle}
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? "Ganti ke mode gelap" : "Ganti ke mode terang"}
      title={isLight ? "Mode gelap" : "Mode terang"}
      className={`group relative inline-flex h-10 w-[74px] shrink-0 items-center rounded-full border p-1 transition-colors duration-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-lime/70 ${
        isLight
          ? "border-[#ffb35c]/50 bg-gradient-to-r from-[#ffe29a] via-[#ffc46b] to-[#ff9ec4] shadow-[inset_0_2px_6px_rgba(180,110,20,0.25)]"
          : "border-line-strong bg-gradient-to-r from-[#151033] via-[#1c1540] to-[#2a1d5c] shadow-[inset_0_2px_8px_rgba(0,0,0,0.6)]"
      } ${className}`}
    >
      {/* Bintang halus saat mode gelap */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        animate={{ opacity: isLight ? 0 : 1 }}
        transition={{ duration: 0.4 }}
      >
        <span className="absolute left-2 top-2 size-[3px] rounded-full bg-white/70" />
        <span className="absolute left-[26px] top-[9px] size-[2px] rounded-full bg-white/50" />
        <span className="absolute bottom-[8px] left-[22px] size-[2px] rounded-full bg-white/40" />
      </motion.span>

      {/* Awan/kilau halus saat mode terang */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
        animate={{ opacity: isLight ? 1 : 0 }}
        transition={{ duration: 0.4 }}
      >
        <span className="absolute right-2 top-[9px] h-[7px] w-[18px] rounded-full bg-white/70 blur-[1px]" />
        <span className="absolute bottom-[7px] right-[14px] h-[5px] w-[12px] rounded-full bg-white/50 blur-[1px]" />
      </motion.span>

      {/* Knob geser kiri (bulan) <-> kanan (matahari) */}
      <motion.span
        className={`relative z-10 grid size-8 place-items-center rounded-full shadow-[0_3px_10px_rgba(0,0,0,0.35)] ${
          isLight
            ? "bg-gradient-to-br from-[#fffdf5] to-[#ffe9b8]"
            : "bg-gradient-to-br from-[#6d4aff] via-[#8b5cf6] to-[#ff3d9a]"
        }`}
        initial={false}
        animate={{ x: mounted && isLight ? 32 : 0 }}
        transition={{ type: "spring", stiffness: 480, damping: 26, mass: 0.7 }}
        whileTap={{ scale: 0.92 }}
      >
        {isLight ? (
          <motion.svg
            key="sun"
            initial={{ scale: 0.4, rotate: -90, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            viewBox="0 0 24 24"
            className="size-[17px] text-[#e08a00]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            aria-hidden
          >
            <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
            <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
          </motion.svg>
        ) : (
          <motion.svg
            key="moon"
            initial={{ scale: 0.4, rotate: 90, opacity: 0 }}
            animate={{ scale: 1, rotate: 0, opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            viewBox="0 0 24 24"
            className="size-[16px] text-white"
            fill="currentColor"
            aria-hidden
          >
            <path d="M20.5 14.2A8.3 8.3 0 0 1 9.8 3.5a.6.6 0 0 0-.8-.7A9.5 9.5 0 1 0 21.2 15a.6.6 0 0 0-.7-.8Z" />
          </motion.svg>
        )}
      </motion.span>
    </button>
  );
}
