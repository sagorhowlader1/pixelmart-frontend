/**
 * Shared animation presets for the PixelMart frontend.
 *
 * Premium & minimal: subtle translate/opacity only (no layout-triggering
 * properties), consistent timing/easing, and reduced-motion safe. These are
 * plain variant objects so they can be imported by Client Components (as motion
 * props). Server Components avoid importing this runtime module at the top
 * level and instead pass plain className/CSS where possible.
 *
 * Guidance (not rigid):
 *  - Micro interactions: 150–250ms
 *  - Standard transitions: 200–350ms
 *  - Section/section entrances: 350–500ms
 *  - Stagger per-child delay: ~50–100ms
 */

import type { Transition, Variants } from "motion/react";

export const motionEasings = {
  standard: [0.22, 1, 0.36, 1] as const,
  enter: [0.16, 1, 0.3, 1] as const,
  exit: [0.4, 0, 1, 1] as const,
} as const;

export const motionDurations = {
  micro: 0.18,
  fast: 0.24,
  standard: 0.3,
  slow: 0.45,
  entrance: 0.5,
} as const;

export const motionStagger = 0.06;

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: motionDurations.standard, ease: motionEasings.standard } },
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: motionDurations.entrance, ease: motionEasings.enter },
  },
};

export const fadeDown: Variants = {
  hidden: { opacity: 0, y: -12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: motionDurations.entrance, ease: motionEasings.enter },
  },
};

export const fadeScale: Variants = {
  hidden: { opacity: 0, scale: 0.96 },
  show: {
    opacity: 1,
    scale: 1,
    transition: { duration: motionDurations.standard, ease: motionEasings.enter },
  },
};

export const fadeLeft: Variants = {
  hidden: { opacity: 0, x: -12 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: motionDurations.standard, ease: motionEasings.enter },
  },
};

export const fadeRight: Variants = {
  hidden: { opacity: 0, x: 12 },
  show: {
    opacity: 1,
    x: 0,
    transition: { duration: motionDurations.standard, ease: motionEasings.enter },
  },
};

export const staggerContainer: Variants = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: motionStagger,
      delayChildren: 0.02,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: motionDurations.standard, ease: motionEasings.enter },
  },
};

export const cardHover: Variants = {
  rest: { y: 0, scale: 1 },
  hover: { y: -4, scale: 1.01, transition: { duration: motionDurations.fast, ease: motionEasings.standard } },
  tap: { scale: 0.99, transition: { duration: motionDurations.micro } },
};

export const buttonTap: Variants = {
  tap: { scale: 0.97, transition: { duration: motionDurations.micro, ease: motionEasings.standard } },
};

export const modalBackdrop: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: motionDurations.fast } },
  exit: { opacity: 0, transition: { duration: motionDurations.micro, ease: motionEasings.exit } },
};

export const modalPanel: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: motionDurations.standard, ease: motionEasings.enter },
  },
  exit: {
    opacity: 0,
    y: 8,
    scale: 0.98,
    transition: { duration: motionDurations.micro, ease: motionEasings.exit },
  },
};

export const dropdown: Variants = {
  hidden: { opacity: 0, y: -6, scale: 0.98 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: motionDurations.fast, ease: motionEasings.enter },
  },
  exit: {
    opacity: 0,
    y: -4,
    scale: 0.98,
    transition: { duration: motionDurations.micro, ease: motionEasings.exit },
  },
};

export const pageReveal: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: { duration: motionDurations.entrance, ease: motionEasings.standard },
  },
};

export type AnimationPresetName =
  | "fadeIn"
  | "fadeUp"
  | "fadeDown"
  | "fadeScale"
  | "fadeLeft"
  | "fadeRight"
  | "staggerContainer"
  | "staggerItem"
  | "cardHover"
  | "buttonTap"
  | "modalBackdrop"
  | "modalPanel"
  | "dropdown"
  | "pageReveal";

export function getPreset(name: AnimationPresetName): Variants {
  switch (name) {
    case "fadeIn":
      return fadeIn;
    case "fadeUp":
      return fadeUp;
    case "fadeDown":
      return fadeDown;
    case "fadeScale":
      return fadeScale;
    case "fadeLeft":
      return fadeLeft;
    case "fadeRight":
      return fadeRight;
    case "staggerContainer":
      return staggerContainer;
    case "staggerItem":
      return staggerItem;
    case "cardHover":
      return cardHover;
    case "buttonTap":
      return buttonTap;
    case "modalBackdrop":
      return modalBackdrop;
    case "modalPanel":
      return modalPanel;
    case "dropdown":
      return dropdown;
    case "pageReveal":
      return pageReveal;
    default:
      return fadeIn;
  }
}

export function standardTransition(duration: number = motionDurations.standard): Transition {
  return { duration, ease: motionEasings.standard };
}