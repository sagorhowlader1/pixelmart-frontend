"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Wraps the tree with MotionConfig so reduced motion is respected globally.
 * `reducedMotion="user"` tells Motion to automatically transform transform-
 * based animations into opacity-only when the user prefers reduced motion.
 */
export function AnimationProvider({ children }: { children: ReactNode }): React.JSX.Element {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}