"use client";

import { create } from "zustand";
import {
  fetchCurrentCustomer,
  loginCustomer,
  logoutCustomer,
  registerCustomer,
  type CustomerProfile,
  type LoginCustomerPayload,
  type RegisterCustomerPayload,
} from "@/lib/api";

export type AuthMode = "login" | "register" | "forgot";
export type AuthModalTab = AuthMode;

/**
 * Chỉ cho phép đường dẫn điều hướng nội bộ an toàn (tránh Open Redirect //evil.com hoặc URL tuyệt đối).
 */
export function resolveSafeRedirectPath(
  rawRedirect?: string | null,
): string | null {
  if (!rawRedirect) return null;
  const trimmed = rawRedirect.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.includes("\\")
  ) {
    return null;
  }
  return trimmed;
}

interface AuthStoreState {
  customer: CustomerProfile | null;
  isLoading: boolean;
  hasInitialized: boolean;
  authModalOpen: boolean;
  authModalTab: AuthModalTab;
  openAuthModal: (tab?: AuthModalTab) => void;
  closeAuthModal: () => void;
  setAuthModalTab: (tab: AuthModalTab) => void;
  setCustomer: (customer: CustomerProfile | null) => void;
  syncSession: (force?: boolean) => Promise<CustomerProfile | null>;
  login: (payload: LoginCustomerPayload) => Promise<CustomerProfile>;
  register: (payload: RegisterCustomerPayload) => Promise<CustomerProfile>;
  logout: () => Promise<void>;
}

let inFlightSyncPromise: Promise<CustomerProfile | null> | null = null;

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  customer: null,
  isLoading: false,
  hasInitialized: false,
  authModalOpen: false,
  authModalTab: "login",

  openAuthModal: (tab = "login") =>
    set({ authModalOpen: true, authModalTab: tab }),

  closeAuthModal: () => set({ authModalOpen: false }),

  setAuthModalTab: (tab) => set({ authModalTab: tab }),

  setCustomer: (customer) => set({ customer, hasInitialized: true }),

  syncSession: async (force = false) => {
    const { hasInitialized } = get();
    if (hasInitialized && !force) {
      return get().customer;
    }
    if (inFlightSyncPromise && !force) {
      return inFlightSyncPromise;
    }

    set({ isLoading: true });
    inFlightSyncPromise = fetchCurrentCustomer()
      .then((profile) => {
        set({
          customer: profile,
          isLoading: false,
          hasInitialized: true,
        });
        return profile;
      })
      .catch(() => {
        set({
          customer: null,
          isLoading: false,
          hasInitialized: true,
        });
        return null;
      })
      .finally(() => {
        inFlightSyncPromise = null;
      });

    return inFlightSyncPromise;
  },

  login: async (payload) => {
    const result = await loginCustomer(payload);
    const fullProfile = (await fetchCurrentCustomer()) ?? result.user;
    set({
      customer: fullProfile,
      hasInitialized: true,
      isLoading: false,
      authModalOpen: false,
    });
    return fullProfile;
  },

  register: async (payload) => {
    const res = await registerCustomer(payload);
    const hasSessionTokens =
      typeof res === "object" && res !== null && "tokens" in res && Boolean(res.tokens);

    // Nếu endpoint /api/auth/register chưa tự gắn cookie JWT thì tự động đăng nhập ngay sau khi tạo tài khoản
    if (!hasSessionTokens) {
      await loginCustomer({
        email: payload.email,
        password: payload.password,
      });
    }

    const fullProfile =
      (await fetchCurrentCustomer()) ??
      ("user" in res ? res.user : res);

    set({
      customer: fullProfile,
      hasInitialized: true,
      isLoading: false,
      authModalOpen: false,
    });
    return fullProfile;
  },

  logout: async () => {
    try {
      await logoutCustomer();
    } catch {
      // Clear local auth state even if session was already invalidated on server
    } finally {
      set({
        customer: null,
        hasInitialized: true,
        isLoading: false,
      });
    }
  },
}));
