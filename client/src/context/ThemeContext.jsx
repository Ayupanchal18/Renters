import { useTheme as useNextTheme } from "next-themes";

/**
 * Unified theme hook backed by next-themes so admin and public routes
 * share a single source of truth ("theme" storageKey & .dark class).
 */
export function useTheme() {
  const { theme, resolvedTheme, setTheme } = useNextTheme();
  const activeTheme = resolvedTheme || theme || "light";

  const toggleTheme = () => {
    setTheme(activeTheme === "dark" ? "light" : "dark");
  };

  return {
    theme: activeTheme,
    resolvedTheme,
    setTheme,
    toggleTheme,
  };
}

export function ThemeProvider({ children }) {
  return children;
}

export default { useTheme, ThemeProvider };
