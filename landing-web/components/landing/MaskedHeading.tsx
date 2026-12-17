"use client";

import { motion } from "framer-motion";
import type { ReactNode } from "react";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Masked text reveal: each line slides up from behind an overflow-hidden mask
 * when it scrolls into view.
 */
export default function MaskedHeading({
  lines,
  className = "",
  delay = 0,
  once = true,
}: {
  lines: ReactNode[];
  className?: string;
  delay?: number;
  once?: boolean;
}) {
  return (
    <h2 className={className}>
      {lines.map((line, index) => (
        <span
          key={index}
          className="block overflow-hidden pb-[0.08em] align-bottom"
        >
          <motion.span
            className="block"
            initial={{ y: "110%" }}
            whileInView={{ y: "0%" }}
            viewport={{ once, margin: "-12% 0px -12% 0px" }}
            transition={{
              duration: 0.95,
              ease: EASE,
              delay: delay + index * 0.09,
            }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </h2>
  );
}
