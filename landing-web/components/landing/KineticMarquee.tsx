"use client";

import { motion, useAnimationFrame, useMotionValue } from "framer-motion";
import { useLenis } from "lenis/react";
import { useRef } from "react";
import { useConcerts } from "@/lib/concert-context";

export default function KineticMarquee() {
  const { concerts } = useConcerts();
  const trackRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const velocity = useRef(0);

  useLenis((lenis) => {
    velocity.current = lenis.velocity;
  });

  useAnimationFrame((_, delta) => {
    const track = trackRef.current;
    if (!track) return;
    const half = track.scrollWidth / 2;
    if (!half) return;

    const v = velocity.current;
    const speed = 70 + Math.min(Math.abs(v) * 16, 900);
    const direction = v < -0.4 ? -1 : 1;

    let next = x.get() + ((speed * Math.min(delta, 64)) / 1000) * direction;
    if (next <= -half) next += half;
    if (next > 0) next -= half;
    x.set(next);
  });

  const items =
    concerts.length > 0
      ? concerts.map((item) => `${item.artist} — ${item.day}.${item.month}`)
      : ["TULUS", "RAISA", "HINDIA", "NOAH"];
  const loop = [...items, "TIKET TERBATAS", ...items, "FESTIVO 2026"];

  return (
    <section
      aria-label="Lineup dan jadwal konser"
      className="relative z-10 overflow-hidden border-y border-void/20 bg-gradient-to-r from-lime via-cyan to-lime py-4 text-void"
    >
      <div className="mask-fade-x relative overflow-hidden">
        <motion.div
          ref={trackRef}
          style={{ x }}
          className="flex w-max items-center gap-8 will-change-transform sm:gap-12"
        >
          {[0, 1].map((copy) => (
            <div
              key={copy}
              className="flex shrink-0 items-center gap-8 sm:gap-12"
              aria-hidden={copy === 1}
            >
              {loop.map((item, index) => {
                const isLimited = item === "TIKET TERBATAS";
                return (
                  <div
                    key={`${copy}-${item}-${index}`}
                    className="flex items-center gap-8 sm:gap-12"
                  >
                    <span
                      className={`whitespace-nowrap font-display text-xl font-extrabold uppercase tracking-tight sm:text-3xl ${
                        isLimited ? "text-void/50" : "text-void"
                      }`}
                    >
                      {item}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      className="size-4 shrink-0 text-void/70"
                      fill="currentColor"
                    >
                      <path d="M12 0l2.6 8.4L23 11l-8.4 2.6L12 22l-2.6-8.4L1 11l8.4-2.6L12 0Z" />
                    </svg>
                  </div>
                );
              })}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
