import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface NavigationContextValue {
  sidebarCollapsed: boolean;
  mobileMenuOpen: boolean;
  toggleSidebarCollapsed: () => void;
  openMobileMenu: () => void;
  closeMobileMenu: () => void;
  toggleMobileMenu: () => void;
}

const NavigationContext = createContext<NavigationContextValue | undefined>(undefined);

export function NavigationProvider({ children }: { children: ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => !prev);
  }, []);

  const openMobileMenu = useCallback(() => setMobileMenuOpen(true), []);
  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);
  const toggleMobileMenu = useCallback(() => setMobileMenuOpen((prev) => !prev), []);

  const value = useMemo<NavigationContextValue>(
    () => ({
      sidebarCollapsed,
      mobileMenuOpen,
      toggleSidebarCollapsed,
      openMobileMenu,
      closeMobileMenu,
      toggleMobileMenu,
    }),
    [
      sidebarCollapsed,
      mobileMenuOpen,
      toggleSidebarCollapsed,
      openMobileMenu,
      closeMobileMenu,
      toggleMobileMenu,
    ]
  );

  return <NavigationContext.Provider value={value}>{children}</NavigationContext.Provider>;
}

export function useNavigation(): NavigationContextValue {
  const ctx = useContext(NavigationContext);
  if (!ctx) {
    throw new Error('useNavigation must be used within a NavigationProvider');
  }
  return ctx;
}
