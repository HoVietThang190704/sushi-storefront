"use client";

import * as React from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import {
  ChevronLeft,
  Mail,
  Lock,
  User,
  Phone,
  Eye,
  EyeOff,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShoppingBag,
  // Package,
} from "lucide-react";
import { toast } from "sonner";
import { PillInputField } from "@/components/auth/pill-input-field";
import { Button } from "@/components/ui/button";
import { VIETNAM_PHONE_REGEX } from "@/config/site.config";
import { useAuth } from "@/hooks/use-auth";
import { queryKeys } from "@/hooks/use-queries";
import { useStoreConfig } from "@/hooks/use-store-config";
import type { CustomerProfile } from "@/lib/api";
import type { AuthMode } from "@/lib/auth-store";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface AuthFormPanelProps {
  activeMode: AuthMode;
  redirectTarget: string | null;
  onModeChange: (mode: AuthMode) => void;
  onBackClick: () => void;
  onSuccess?: (profile: CustomerProfile) => void;
  idPrefix?: string;
}

export function AuthFormPanel({
  activeMode,
  redirectTarget,
  onModeChange,
  onBackClick,
  onSuccess,
  idPrefix = "auth-page",
}: AuthFormPanelProps) {
  const queryClient = useQueryClient();
  const { login, register } = useAuth();
  const { contactPhone, contactPhoneTel } = useStoreConfig();

  // Login form state
  const [loginEmail, setLoginEmail] = React.useState("");
  const [loginPassword, setLoginPassword] = React.useState("");
  const [showLoginPassword, setShowLoginPassword] = React.useState(false);
  const [rememberMe, setRememberMe] = React.useState(true);

  // Register form state
  const [regFullName, setRegFullName] = React.useState("");
  const [regPhone, setRegPhone] = React.useState("");
  const [regEmail, setRegEmail] = React.useState("");
  const [regPassword, setRegPassword] = React.useState("");
  const [regConfirmPassword, setRegConfirmPassword] = React.useState("");
  const [showRegPassword, setShowRegPassword] = React.useState(false);
  const [showRegConfirmPassword, setShowRegConfirmPassword] =
    React.useState(false);
  const [regConsent, setRegConsent] = React.useState(false);

  // Forgot password state
  const [forgotEmail, setForgotEmail] = React.useState("");
  const [forgotSubmittedEmail, setForgotSubmittedEmail] = React.useState<
    string | null
  >(null);

  // Shared status
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);

  const handleSwitchMode = (mode: AuthMode) => {
    if (isSubmitting) return;
    setFormError(null);
    setForgotSubmittedEmail(null);
    onModeChange(mode);
  };

  const handleBackAction = () => {
    if (isSubmitting) return;
    setFormError(null);
    setForgotSubmittedEmail(null);
    onBackClick();
  };

  const refreshCustomerQueries = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.customerAddresses }),
      queryClient.invalidateQueries({ queryKey: queryKeys.myOrders }),
    ]);
  };

  const handleLoginSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const email = loginEmail.trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      setFormError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    if (!loginPassword) {
      setFormError("Vui lòng nhập mật khẩu để đăng nhập.");
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await login({
        email,
        password: loginPassword,
      });
      await refreshCustomerQueries();
      setLoginPassword("");
      toast.success(`Chào mừng quay trở lại, ${profile.fullName}!`);
      onSuccess?.(profile);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Đăng nhập không thành công. Vui lòng kiểm tra lại thông tin.";
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setFormError(null);

    const fullName = regFullName.trim();
    const phone = regPhone.trim().replace(/\s+/g, "");
    const email = regEmail.trim().toLowerCase();

    if (fullName.length < 2) {
      setFormError("Vui lòng nhập họ và tên người nhận (tối thiểu 2 ký tự).");
      return;
    }
    if (!VIETNAM_PHONE_REGEX.test(phone)) {
      setFormError(
        "Số điện thoại không hợp lệ (cần 10 chữ số chuẩn Việt Nam, ví dụ: 0901234567).",
      );
      return;
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      setFormError("Vui lòng nhập địa chỉ email hợp lệ.");
      return;
    }
    if (regPassword.length < 8) {
      setFormError("Mật khẩu cần có ít nhất 8 ký tự để bảo mật tài khoản.");
      return;
    }
    if (regConfirmPassword !== regPassword) {
      setFormError("Xác nhận mật khẩu chưa trùng khớp. Vui lòng kiểm tra lại.");
      return;
    }
    if (!regConsent) {
      setFormError(
        "Vui lòng đọc và tích chọn đồng ý với Điều kiện giao dịch & Chính sách bảo vệ dữ liệu cá nhân.",
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const profile = await register({
        fullName,
        phone,
        email,
        password: regPassword,
      });
      await refreshCustomerQueries();
      setRegPassword("");
      setRegConfirmPassword("");
      toast.success(`Tạo tài khoản thành công! Xin chào ${profile.fullName}.`);
      onSuccess?.(profile);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : "Không thể tạo tài khoản. Vui lòng thử lại sau.";
      setFormError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const email = forgotEmail.trim().toLowerCase();
    if (!email || !EMAIL_REGEX.test(email)) {
      setFormError("Vui lòng nhập địa chỉ email đã đăng ký hợp lệ.");
      return;
    }

    setForgotSubmittedEmail(email);
    toast.success("Đã ghi nhận thông tin hỗ trợ khôi phục mật khẩu.");
  };

  const headerTitle =
    activeMode === "login"
      ? "Đăng nhập"
      : activeMode === "register"
        ? "Tạo tài khoản"
        : "Quên mật khẩu";

  const headerSubtitle =
    activeMode === "login"
      ? "Nhập email và mật khẩu để truy cập sổ địa chỉ và quản lý đơn hàng Hanbi Sushi của bạn."
      : activeMode === "register"
        ? "Tạo tài khoản thành viên mới để đặt món nhanh, lưu địa chỉ và tận hưởng tiện ích."
        : "Nhập địa chỉ email đã đăng ký để nhận hướng dẫn hỗ trợ khôi phục quyền truy cập tài khoản.";

  return (
    <div>
      {/* Nút Back tròn (<) góc trên trái & nhãn thương hiệu tinh tế */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={handleBackAction}
          disabled={isSubmitting}
          aria-label="Quay lại"
          className="flex size-9 items-center justify-center rounded-full border border-border/70 bg-card text-foreground shadow-xs transition-all hover:border-primary/40 hover:text-primary active:scale-95 cursor-pointer disabled:opacity-50"
        >
          <ChevronLeft className="size-4.5 stroke-[2]" />
        </button>

        <span className="font-mono text-xs uppercase tracking-[0.2em] text-muted-foreground/80">
          HANBI SUSHI • 会員
        </span>
      </div>

      {/* Centered Hero Header + Con dấu Triện Đỏ Nhật Bản (Hanko Stamp 和) */}
      <div className="mt-3 mb-5 lg:mt-2 lg:mb-4 text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-2.5 flex size-9 items-center justify-center rounded-lg border border-primary/35 bg-primary/10 font-serif text-base font-bold text-primary shadow-2xs select-none"
        >
          和
        </div>
        <h1 className="font-serif text-2xl sm:text-[26px] font-bold tracking-tight text-foreground leading-tight">
          {headerTitle}
        </h1>
        <p className="mt-1.5 mx-auto max-w-xs text-xs leading-relaxed text-muted-foreground">
          {headerSubtitle}
        </p>
      </div>

      {/* Inline Validation / API Error Banner */}
      {formError && (
        <div
          role="alert"
          aria-live="assertive"
          className="mb-3.5 flex items-center gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive animate-in fade-in duration-150"
        >
          <AlertCircle className="size-4 shrink-0" />
          <span className="leading-snug">{formError}</span>
        </div>
      )}

      {/* ==================== MÀN 1: ĐĂNG NHẬP ==================== */}
      {activeMode === "login" && (
        <form onSubmit={handleLoginSubmit} className="space-y-3" noValidate>
          <PillInputField
            id={`${idPrefix}-login-email`}
            label="Địa chỉ email"
            type="email"
            value={loginEmail}
            onChange={setLoginEmail}
            placeholder="Địa chỉ email của bạn"
            autoComplete="email"
            disabled={isSubmitting}
            icon={Mail}
          />

          <PillInputField
            id={`${idPrefix}-login-password`}
            label="Mật khẩu"
            type={showLoginPassword ? "text" : "password"}
            value={loginPassword}
            onChange={setLoginPassword}
            placeholder="Mật khẩu"
            autoComplete="current-password"
            disabled={isSubmitting}
            icon={Lock}
            hasRightSlot
            rightSlot={
              <button
                type="button"
                onClick={() => setShowLoginPassword((prev) => !prev)}
                aria-label={
                  showLoginPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                }
                aria-pressed={showLoginPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground cursor-pointer"
              >
                {showLoginPassword ? (
                  <EyeOff className="size-3.5" />
                ) : (
                  <Eye className="size-3.5" />
                )}
              </button>
            }
          />

          {/* Hàng phụ: Ghi nhớ đăng nhập & Quên mật khẩu */}
          <div className="flex items-center justify-between px-2 pt-0.5 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-muted-foreground select-none hover:text-foreground">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                disabled={isSubmitting}
                className="size-3.5 rounded border-border accent-primary cursor-pointer"
              />
              <span>Ghi nhớ đăng nhập</span>
            </label>

            <button
              type="button"
              onClick={() => handleSwitchMode("forgot")}
              disabled={isSubmitting}
              className="font-medium text-foreground/85 transition-colors hover:text-primary cursor-pointer"
            >
              Quên mật khẩu?
            </button>
          </div>

          <label className="flex items-start gap-2.5 pt-1 text-xs text-muted-foreground leading-relaxed cursor-pointer select-none">
            <input
              type="checkbox"
              checked={regConsent}
              onChange={(e) => setRegConsent(e.target.checked)}
              disabled={isSubmitting}
              className="mt-0.5 size-4 shrink-0 rounded border-border accent-primary cursor-pointer"
            />
            <span>
              Tôi đã đọc và đồng ý với{" "}
              <Link
                href="/terms"
                target="_blank"
                className="font-medium text-primary hover:underline"
              >
                Điều kiện giao dịch chung
              </Link>{" "}
              và{" "}
              <Link
                href="/privacy"
                target="_blank"
                className="font-medium text-primary hover:underline"
              >
                Chính sách bảo vệ dữ liệu cá nhân
              </Link>
              .
            </span>
          </label>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-1.5 h-12 lg:h-11 w-full rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold tracking-wide shadow-md shadow-primary/20 transition-all active:scale-[0.99] cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                <span>Đang đăng nhập...</span>
              </>
            ) : (
              <span>Đăng nhập</span>
            )}
          </Button>
        </form>
      )}

      {/* ==================== MÀN 2: TẠO TÀI KHOẢN ==================== */}
      {activeMode === "register" && (
        <form onSubmit={handleRegisterSubmit} className="space-y-2.5" noValidate>
          {/* Hàng 1: Họ tên + SĐT xếp 2 cột trên Tablet/Desktop để không làm dài form */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <PillInputField
              id={`${idPrefix}-reg-fullname`}
              label="Họ và tên"
              type="text"
              value={regFullName}
              onChange={setRegFullName}
              placeholder="Họ và tên"
              autoComplete="name"
              disabled={isSubmitting}
              icon={User}
            />

            <PillInputField
              id={`${idPrefix}-reg-phone`}
              label="Số điện thoại"
              type="tel"
              value={regPhone}
              onChange={setRegPhone}
              placeholder="Số điện thoại"
              autoComplete="tel"
              disabled={isSubmitting}
              icon={Phone}
            />
          </div>

          <PillInputField
            id={`${idPrefix}-reg-email`}
            label="Địa chỉ email"
            type="email"
            value={regEmail}
            onChange={setRegEmail}
            placeholder="Địa chỉ email nhận xác nhận đơn"
            autoComplete="email"
            disabled={isSubmitting}
            icon={Mail}
          />

          {/* Hàng 3: Mật khẩu + Nhập lại mật khẩu xếp 2 cột trên Tablet/Desktop */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <PillInputField
              id={`${idPrefix}-reg-password`}
              label="Mật khẩu"
              type={showRegPassword ? "text" : "password"}
              value={regPassword}
              onChange={setRegPassword}
              placeholder="Mật khẩu (≥ 8 ký tự)"
              autoComplete="new-password"
              disabled={isSubmitting}
              icon={Lock}
              hasRightSlot
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowRegPassword((prev) => !prev)}
                  aria-label={
                    showRegPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                  }
                  aria-pressed={showRegPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground cursor-pointer"
                >
                  {showRegPassword ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                </button>
              }
            />

            <PillInputField
              id={`${idPrefix}-reg-confirm-password`}
              label="Xác nhận mật khẩu"
              type={showRegConfirmPassword ? "text" : "password"}
              value={regConfirmPassword}
              onChange={setRegConfirmPassword}
              placeholder="Nhập lại mật khẩu"
              autoComplete="new-password"
              disabled={isSubmitting}
              icon={Lock}
              hasRightSlot
              rightSlot={
                <button
                  type="button"
                  onClick={() => setShowRegConfirmPassword((prev) => !prev)}
                  aria-label={
                    showRegConfirmPassword
                      ? "Ẩn mật khẩu xác nhận"
                      : "Hiện mật khẩu xác nhận"
                  }
                  aria-pressed={showRegConfirmPassword}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground cursor-pointer"
                >
                  {showRegConfirmPassword ? (
                    <EyeOff className="size-3.5" />
                  ) : (
                    <Eye className="size-3.5" />
                  )}
                </button>
              }
            />
          </div>

          <label className="flex items-start gap-2.5 pt-1 text-xs text-muted-foreground leading-relaxed cursor-pointer select-none">
            <input
              type="checkbox"
              checked={regConsent}
              onChange={(e) => setRegConsent(e.target.checked)}
              disabled={isSubmitting}
              className="mt-0.5 size-4 shrink-0 rounded border-border accent-primary cursor-pointer"
            />
            <span>
              Tôi đã đọc và đồng ý với{" "}
              <Link
                href="/terms"
                target="_blank"
                className="font-medium text-primary hover:underline"
              >
                Điều kiện giao dịch chung
              </Link>{" "}
              và{" "}
              <Link
                href="/privacy"
                target="_blank"
                className="font-medium text-primary hover:underline"
              >
                Chính sách bảo vệ dữ liệu cá nhân
              </Link>
              .
            </span>
          </label>

          <Button
            type="submit"
            disabled={isSubmitting}
            className="mt-1.5 h-12 lg:h-11 w-full rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold tracking-wide shadow-md shadow-primary/20 transition-all active:scale-[0.99] cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 size-4 animate-spin" />
                <span>Đang tạo tài khoản...</span>
              </>
            ) : (
              <span>Tạo tài khoản</span>
            )}
          </Button>
        </form>
      )}

      {/* ==================== MÀN 3: QUÊN MẬT KHẨU ==================== */}
      {activeMode === "forgot" && (
        <div className="space-y-3.5">
          {forgotSubmittedEmail ? (
            <div className="rounded-lg border border-primary/25 bg-card p-4 text-xs leading-relaxed text-foreground space-y-3 shadow-xs">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                <p>
                  Yêu cầu hỗ trợ khôi phục mật khẩu cho{" "}
                  <strong className="font-semibold">
                    {forgotSubmittedEmail}
                  </strong>{" "}
                  đã được ghi nhận. Vui lòng kiểm tra hộp thư hoặc liên hệ trực
                  tiếp Hotline Hanbi Sushi để được cấp lại quyền truy cập nhanh
                  nhất:
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-2.5">
                <a
                  href={`tel:${contactPhoneTel}`}
                  className="inline-flex items-center gap-1.5 font-mono font-semibold text-primary hover:underline"
                >
                  <Phone className="size-3.5" />
                  <span>{contactPhone}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleSwitchMode("login")}
                  className="font-semibold text-primary hover:underline underline-offset-4 cursor-pointer"
                >
                  Quay lại đăng nhập
                </button>
              </div>
            </div>
          ) : (
            <form
              onSubmit={handleForgotSubmit}
              className="space-y-3.5"
              noValidate
            >
              <PillInputField
                id={`${idPrefix}-forgot-email`}
                label="Địa chỉ email"
                type="email"
                value={forgotEmail}
                onChange={setForgotEmail}
                placeholder="Nhập email đã đăng ký"
                autoComplete="email"
                icon={Mail}
              />

              <Button
                type="submit"
                className="h-12 lg:h-11 w-full rounded-md bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-semibold tracking-wide shadow-md shadow-primary/20 transition-all active:scale-[0.99] cursor-pointer"
              >
                Tiếp tục
              </Button>
            </form>
          )}
        </div>
      )}

      {/* Dòng chuyển đổi chế độ căn giữa dưới CTA */}
      <p className="mt-3.5 text-center text-xs sm:text-sm text-muted-foreground">
        {activeMode === "login" ? (
          <>
            Chưa có tài khoản?{" "}
            <button
              type="button"
              onClick={() => handleSwitchMode("register")}
              disabled={isSubmitting}
              className="text-primary font-semibold hover:underline underline-offset-4 cursor-pointer"
            >
              Đăng ký tại đây
            </button>
          </>
        ) : activeMode === "register" ? (
          <>
            Đã có tài khoản?{" "}
            <button
              type="button"
              onClick={() => handleSwitchMode("login")}
              disabled={isSubmitting}
              className="text-primary font-semibold hover:underline underline-offset-4 cursor-pointer"
            >
              Đăng nhập tại đây
            </button>
          </>
        ) : (
          <>
            Đã nhớ mật khẩu?{" "}
            <button
              type="button"
              onClick={() => handleSwitchMode("login")}
              disabled={isSubmitting}
              className="text-primary font-semibold hover:underline underline-offset-4 cursor-pointer"
            >
              Quay lại đăng nhập
            </button>
          </>
        )}
      </p>

      {/* Khu vực chân Card: Hoặc tiếp tục không cần tài khoản */}
      <div className="mt-5 lg:mt-4 border-t border-border/60 pt-4 lg:pt-3.5 space-y-2.5">
        <p className="text-center text-xs text-muted-foreground">
          Hoặc tiếp tục không cần tài khoản
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href={redirectTarget === "/checkout" ? "/checkout" : "/menu"}
            className="inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-md bg-card border border-border/70 shadow-xs text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary transition-all active:scale-95"
          >
            <ShoppingBag className="size-3.5 text-primary" />
            <span>Đặt món vãng lai</span>
          </Link>

          {/* Tạm ẩn nút Tra cứu đơn mua:
          <Link
            href="/track-order"
            className="inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-md bg-card border border-border/70 shadow-xs text-xs font-medium text-foreground hover:border-primary/40 hover:text-primary transition-all active:scale-95"
          >
            <Package className="size-3.5 text-primary" />
            <span>Tra cứu đơn mua</span>
          </Link>
          */}
        </div>
      </div>
    </div>
  );
}



