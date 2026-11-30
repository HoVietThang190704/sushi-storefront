"use client";

import * as React from "react";
import { useAuthStore } from "@/lib/auth-store";

export function useAuth() {
  const customer = useAuthStore((state) => state.customer);
  const isLoading = useAuthStore((state) => state.isLoading);
  const hasInitialized = useAuthStore((state) => state.hasInitialized);
  const authModalOpen = useAuthStore((state) => state.authModalOpen);
  const authModalTab = useAuthStore((state) => state.authModalTab);
  const openAuthModal = useAuthStore((state) => state.openAuthModal);
  const closeAuthModal = useAuthStore((state) => state.closeAuthModal);
  const setAuthModalTab = useAuthStore((state) => state.setAuthModalTab);
  const setCustomer = useAuthStore((state) => state.setCustomer);
  const syncSession = useAuthStore((state) => state.syncSession);
  const login = useAuthStore((state) => state.login);
  const register = useAuthStore((state) => state.register);
  const logout = useAuthStore((state) => state.logout);

  React.useEffect(() => {
    if (!hasInitialized) {
      void syncSession();
    }
  }, [hasInitialized, syncSession]);

  return {
    customer,
    isAuthenticated: Boolean(customer),
    isLoading,
    hasInitialized,
    authModalOpen,
    authModalTab,
    openAuthModal,
    closeAuthModal,
    setAuthModalTab,
    setCustomer,
    syncSession,
    login,
    register,
    logout,
  };
}
