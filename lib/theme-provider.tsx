"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Theme = "light" | "dark";
export type ThemeResolution = Theme | "system";

const THEME_STORAGE_KEY = "pixelmart-theme";
const THEME_ATTRIBUTE = "data-theme";

interface ThemeContextValue {
  theme: Theme;
  resolution: ThemeResolution;
  isInitialized: boolean;
  setTheme: (theme: Theme) => void;
  setResolution: (resolution: ThemeResolution) => void;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredResolution(): ThemeResolution {
  if (typeof window === "undefined") {
    return "system";
  }

  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (stored === "light" || stored === "dark" || stored === "system") {
    return stored;
  }

  return "system";
}

// The pre-hydration script writes data-theme to <html> before paint. Honor it on
// mount so the provider matches what was pre-painted (it may reflect a stored
// preference or the OS theme even when no localStorage value exists).
function readAttributeResolution(): ThemeResolution | null {
  if (typeof document === "undefined") {
    return null;
  }

  const attribute = document.documentElement.getAttribute(THEME_ATTRIBUTE);
  if (attribute === "light" || attribute === "dark") {
    return attribute;
  }

  return null;
}

function systemPrefersDark(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) {
    return false;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveTheme(resolution: ThemeResolution): Theme {
  return resolution === "system" ? (systemPrefersDark() ? "dark" : "light") : resolution;
}

function applyTheme(theme: Theme): void {
  if (typeof document === "undefined") {
    return;
  }

  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.setAttribute(THEME_ATTRIBUTE, theme);
}

export function ThemeProvider({ children }: { children: ReactNode }): React.JSX.Element {
  // SSR-safe initial state: both renders start at "light" so the server markup
  // and the first client render match. The real theme is resolved and applied
  // after mount (see effect below); the pre-hydration script already set the
  // correct <html> class/attribute before paint to avoid a visible flash.
  const [resolution, setResolution] = useState<ThemeResolution>("system");
  const [theme, setThemeState] = useState<Theme>("light");
  const [isInitialized, setIsInitialized] = useState(false);

  useEffect(() => {
    // Priority: an explicit stored preference wins. Otherwise, fall back to the
    // pre-paint attribute (which the init script set from the OS/system theme),
    // then to the stored resolution, then system.
    const stored = readStoredResolution();
    const attributeResolution = readAttributeResolution();
    const initialResolution: ThemeResolution =
      stored === "light" || stored === "dark" ? stored : attributeResolution ?? readStoredResolution();
    const nextTheme = resolveTheme(initialResolution);

    setResolution(initialResolution);
    setThemeState(nextTheme);
    applyTheme(nextTheme);
    setIsInitialized(true);
  }, []);

  // Apply a new resolution and its resolved theme atomically (single update),
  // so the toggle never renders an intermediate theme that disagrees with the
  // resolution (e.g. a stale OS theme before the stored preference applies).
  const applyResolution = useCallback((nextResolution: ThemeResolution) => {
    const nextTheme = resolveTheme(nextResolution);
    setResolution(nextResolution);
    setThemeState(nextTheme);
    applyTheme(nextTheme);
  }, []);

  useEffect(() => {
    if (resolution !== "system") {
      return;
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (): void => {
      if (resolution === "system") {
        applyResolution("system");
      }
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, [resolution, applyResolution]);

  const setTheme = useCallback((nextTheme: Theme) => {
    applyResolution(nextTheme);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
  }, [applyResolution]);

  const setResolutionValue = useCallback((nextResolution: ThemeResolution) => {
    applyResolution(nextResolution);
    window.localStorage.setItem(THEME_STORAGE_KEY, nextResolution);
  }, [applyResolution]);

  const toggleTheme = useCallback(() => {
    setResolutionValue(resolveTheme(resolution) === "dark" ? "light" : "dark");
  }, [resolution, setResolutionValue]);

  const value = useMemo<ThemeContextValue>(
    () => ({ theme, resolution, isInitialized, setTheme, setResolution: setResolutionValue, toggleTheme }),
    [theme, resolution, isInitialized, setTheme, setResolutionValue, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

export { THEME_STORAGE_KEY, THEME_ATTRIBUTE };