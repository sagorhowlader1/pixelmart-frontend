"use client";

import { motion, type Variants } from "motion/react";
import type { ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { standardTransition } from "@/lib/motion-presets";

const MotionCard = motion.create(Card);

interface AnimatedCardProps {
  /** Enable the hover/press lift feedback. Defaults to true. */
  hover?: boolean;
  /** Enable a once-only viewport entrance. Defaults to false. */
  whileInView?: boolean;
  /** Entrance delay (seconds). */
  entranceDelay?: number;
  className?: string;
  children: ReactNode;
}

const hoverVariants: Variants = {
  rest: { y: 0, scale: 1 },
  hover: { y: -4, scale: 1.01, transition: standardTransition() },
  tap: { scale: 0.99, transition: { duration: 0.16 } },
};

const entranceVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: standardTransition() },
};

/**
 * The shadcn `Card` with subtle, premium motion: optional hover/press feedback
 * and an optional once-only viewport entrance. Respects reduced motion via the
 * root MotionConfig (transform animations fall back to opacity).
 */
export function AnimatedCard({
  hover = true,
  whileInView = false,
  entranceDelay = 0,
  className,
  children,
}: AnimatedCardProps): React.JSX.Element {
  return (
    <MotionCard
      className={cn("transition-shadow", className)}
      initial={whileInView ? "hidden" : false}
      whileHover={hover ? "hover" : undefined}
      whileTap={hover ? "tap" : undefined}
      whileInView={whileInView ? "show" : undefined}
      viewport={whileInView ? { once: true, margin: "0px 0px -10% 0px" } : undefined}
      variants={whileInView ? entranceVariants : hoverVariants}
      transition={entranceDelay > 0 ? { delay: entranceDelay } : undefined}
    >
      {children}
    </MotionCard>
  );
}