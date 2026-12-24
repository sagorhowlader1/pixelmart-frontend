"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import type { ReactNode } from "react";

import { motionStagger, standardTransition } from "@/lib/motion-presets";

interface RevealProps {
  children: ReactNode;
  /** Entrance delay before the reveal begins (seconds). */
  delay?: number;
  /** Viewport margin that triggers the reveal. */
  margin?: string;
  /** Optional className on the wrapper element. */
  className?: string;
  /** When false, renders a plain div with no motion (respects perf/SSR needs). */
  animate?: boolean;
}

const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: standardTransition() },
};

/**
 * Subtle, once-only viewport reveal for a single child. Respects
 * `prefers-reduced-motion` (renders immediately, no transform) and does not
 * replay when scrolling back up. Use `Stagger`/`StaggerItem` for lists.
 */
export function Reveal({
  children,
  delay = 0,
  margin = "0px 0px -10% 0px",
  className,
  animate = true,
}: RevealProps): React.JSX.Element {
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = animate && !shouldReduceMotion;

  return (
    <motion.div
      className={className}
      variants={fadeUpVariants}
      initial={shouldAnimate ? "hidden" : false}
      whileInView={shouldAnimate ? "show" : undefined}
      viewport={shouldAnimate ? { once: true, margin } : undefined}
      transition={delay > 0 ? { delay } : undefined}
    >
      {children}
    </motion.div>
  );
}

interface StaggerProps {
  children: ReactNode;
  /** Delay before the stagger begins (seconds). */
  delay?: number;
  /** Interval between children (seconds). */
  staggerDelay?: number;
  /** Viewport margin that triggers the reveal. */
  margin?: string;
  className?: string;
  animate?: boolean;
}

/**
 * Container that staggers its direct children. Children should be
 * `StaggerItem` (or any motion element with the matching `hidden`/`show`
 * variants). Respects reduced motion.
 */
export function Stagger({
  children,
  delay = 0,
  staggerDelay = motionStagger,
  margin = "0px 0px -10% 0px",
  className,
  animate = true,
}: StaggerProps): React.JSX.Element {
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = animate && !shouldReduceMotion;

  const variants: Variants = {
    hidden: {},
    show: { transition: { staggerChildren: staggerDelay, delayChildren: delay } },
  };

  return (
    <motion.div
      className={className}
      variants={variants}
      initial={shouldAnimate ? "hidden" : false}
      whileInView={shouldAnimate ? "show" : undefined}
      viewport={shouldAnimate ? { once: true, margin } : undefined}
    >
      {children}
    </motion.div>
  );
}

export interface StaggerItemProps {
  children: ReactNode;
  /** Entrance delay specific to this item (seconds). */
  delay?: number;
  className?: string;
  animate?: boolean;
}

const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: standardTransition() },
};

/**
 * Child of `Stagger`. Fades up in sequence. Respects reduced motion.
 */
export function StaggerItem({
  children,
  delay = 0,
  className,
  animate = true,
}: StaggerItemProps): React.JSX.Element {
  const shouldReduceMotion = useReducedMotion();
  const shouldAnimate = animate && !shouldReduceMotion;

  return (
    <motion.div
      className={className}
      variants={staggerItemVariants}
      initial={shouldAnimate ? "hidden" : false}
      whileInView={shouldAnimate ? "show" : undefined}
      transition={delay > 0 ? { delay } : undefined}
    >
      {children}
    </motion.div>
  );
}