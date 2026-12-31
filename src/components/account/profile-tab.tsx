"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Eye, EyeOff, Loader2, Lock, Mail, Phone, Trash2, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { VIETNAM_PHONE_REGEX } from "@/config/site.config";
import { useAuth } from "@/hooks/use-auth";
import {
  changeCustomerPassword,
  deleteCustomerAccount,
  updateCustomerProfile,
  type CustomerProfile,
} from "@/lib/api";

export interface ProfileTabProps {
  customer: CustomerProfile;
  /** Chọn khối hiển thị: thông tin cá nhân, đổi mật khẩu hoặc cả hai (desktop) */
  show?: "both" | "info" | "password";
  onProfileUpdated: (profile: CustomerProfile) => void;
}

export function ProfileTab({ customer, onProfileUpdated, show = "both" }: ProfileTabProps) {
  const router = useRouter();
  const { logout } = useAuth();
  const [draftFullName, setDraftFullName] = React.useState<string | null>(null);
  const [draftPhone, setDraftPhone] = React.useState<string | null>(null);
  const [profileError, setProfileError] = React.useState<string | null>(null);
  const [isSavingProfile, setIsSavingProfile] = React.useState(false);

  const [currentPassword, setCurrentPassword] = React.useState("");
  const [newPassword, setNewPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPasswords, setShowPasswords] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [isChangingPassword, setIsChangingPassword] = React.useState(false);

  const [showDeleteConfirm, setShowDeleteConfirm] = React.useState(false);
  const [deletePassword, setDeletePassword] = React.useState("");
  const [deleteError, setDeleteError] = React.useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = React.useState(false);

  const fullNameValue = draftFullName ?? customer.fullName ?? "";
  const phoneValue = draftPhone ?? customer.phone ?? "";

  const handleSaveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setProfileError(null);

    const trimmedName = fullNameValue.trim();
    const cleanedPhone = phoneValue.trim().replace(/\s+/g, "");

    if (trimmedName.length < 2) {
      setProfileError("Họ và tên cần có ít nhất 2 ký tự.");
      return;
    }
    if (!VIETNAM_PHONE_REGEX.test(cleanedPhone)) {
      setProfileError(
        "Số điện thoại không hợp lệ (ví dụ: 0901234567 hoặc +84901234567).",
      );
      return;
    }

    setIsSavingProfile(true);
    try {
      const updated = await updateCustomerProfile({
        fullName: trimmedName,
        phone: cleanedPhone,
      });
      onProfileUpdated({
        ...customer,
        ...updated,
        fullName: updated.fullName || trimmedName,
        phone: updated.phone ?? cleanedPhone,
      });
      setDraftFullName(null);
      setDraftPhone(null);
      toast.success("Đã cập nhật hồ sơ cá nhân.");
    } catch (error) {
      setProfileError(
        error instanceof Error && error.message
          ? error.message
          : "Không thể cập nhật thông tin cá nhân.",
      );
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setPasswordError(null);

    if (!currentPassword) {
      setPasswordError("Vui lòng nhập mật khẩu hiện tại.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("Mật khẩu mới cần có ít nhất 8 ký tự.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("Mật khẩu mới cần khác với mật khẩu hiện tại.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("Xác nhận mật khẩu mới chưa trùng khớp.");
      return;
    }

    setIsChangingPassword(true);
    try {
      await changeCustomerPassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Đổi mật khẩu thành công.");
    } catch (error) {
      setPasswordError(
        error instanceof Error && error.message
          ? error.message
          : "Đổi mật khẩu thất bại. Vui lòng kiểm tra mật khẩu hiện tại.",
      );
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleDeleteAccount = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    setDeleteError(null);
    if (!deletePassword.trim()) {
      setDeleteError("Vui lòng nhập mật khẩu để xác nhận xóa tài khoản.");
      return;
    }

    setIsDeletingAccount(true);
    try {
      await deleteCustomerAccount(deletePassword);
      toast.success("Tài khoản và dữ liệu cá nhân đã được xóa.");
      await logout().catch(() => undefined);
      router.replace("/");
    } catch (error) {
      setDeleteError(
        error instanceof Error && error.message
          ? error.message
          : "Không thể xóa tài khoản. Vui lòng kiểm tra lại mật khẩu.",
      );
    } finally {
      setIsDeletingAccount(false);
    }
  };

  return (
    <div className={show === "both" ? "grid gap-4 sm:gap-6 lg:grid-cols-2" : "grid gap-4"}>
      {/* Personal Information Card */}
      {show !== "password" && (
      <section className="rounded-lg border border-border/75 bg-card p-5 sm:p-6 shadow-xs">
        <div className="mb-4">
          <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-foreground">
            Thông tin cá nhân
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
            Tự động điền thông tin người nhận khi bạn đặt món trên Hanbi Sushi.
          </p>
        </div>

        {profileError && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs sm:text-sm text-destructive"
          >
            {profileError}
          </div>
        )}

        <form onSubmit={handleSaveProfile} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="account-email"
              className="block text-xs font-medium text-muted-foreground"
            >
              Email đăng nhập
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground/70" />
              <Input
                id="account-email"
                type="email"
                value={customer.email}
                readOnly
                disabled
                className="h-11 rounded-md bg-muted/40 pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="account-fullname"
                className="block text-xs font-medium text-muted-foreground"
              >
                Họ và tên <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-fullname"
                  type="text"
                  value={fullNameValue}
                  onChange={(e) => setDraftFullName(e.target.value)}
                  disabled={isSavingProfile}
                  placeholder="Nguyễn Văn An"
                  className="h-11 rounded-md border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="account-phone"
                className="block text-xs font-medium text-muted-foreground"
              >
                Số điện thoại <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Phone className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-phone"
                  type="tel"
                  value={phoneValue}
                  onChange={(e) => setDraftPhone(e.target.value)}
                  disabled={isSavingProfile}
                  placeholder="0901234567"
                  className="h-11 rounded-md border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              disabled={isSavingProfile}
              className="h-11 w-full rounded-sm font-semibold shadow-xs sm:w-auto sm:px-6"
            >
              {isSavingProfile ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Đang lưu...
                </>
              ) : (
                "Lưu thay đổi"
              )}
            </Button>
          </div>
        </form>
      </section>
      )}

      {/* Change Password Card */}
      {show !== "info" && (
      <section className="rounded-lg border border-border/75 bg-card p-5 sm:p-6 shadow-xs">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <h2 className="font-serif text-lg sm:text-xl font-bold tracking-tight text-foreground">
              Bảo mật &amp; Mật khẩu
            </h2>
            <p className="mt-0.5 text-xs sm:text-sm text-muted-foreground">
              Sử dụng mật khẩu tối thiểu 8 ký tự để bảo vệ tài khoản.
            </p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setShowPasswords((prev) => !prev)}
            className="h-8 rounded-full px-3 text-xs text-muted-foreground"
          >
            {showPasswords ? (
              <>
                <EyeOff className="mr-1.5 size-3.5" />
                Ẩn
              </>
            ) : (
              <>
                <Eye className="mr-1.5 size-3.5" />
                Hiện
              </>
            )}
          </Button>
        </div>

        {passwordError && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs sm:text-sm text-destructive"
          >
            {passwordError}
          </div>
        )}

        <form onSubmit={handleChangePassword} className="space-y-3.5" noValidate>
          <div className="space-y-1.5">
            <label
              htmlFor="account-current-pw"
              className="block text-xs font-medium text-muted-foreground"
            >
              Mật khẩu hiện tại
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                id="account-current-pw"
                type={showPasswords ? "text" : "password"}
                autoComplete="current-password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                disabled={isChangingPassword}
                placeholder="Nhập mật khẩu hiện tại"
                className="h-11 rounded-md border-border/80 bg-background pl-10 pr-3.5 text-sm"
              />
            </div>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                htmlFor="account-new-pw"
                className="block text-xs font-medium text-muted-foreground"
              >
                Mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-new-pw"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  disabled={isChangingPassword}
                  placeholder="Tối thiểu 8 ký tự"
                  className="h-11 rounded-md border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="account-confirm-pw"
                className="block text-xs font-medium text-muted-foreground"
              >
                Xác nhận mật khẩu mới
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                <Input
                  id="account-confirm-pw"
                  type={showPasswords ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={isChangingPassword}
                  placeholder="Nhập lại mật khẩu mới"
                  className="h-11 rounded-md border-border/80 bg-background pl-10 pr-3.5 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="outline"
              disabled={isChangingPassword}
              className="h-11 w-full rounded-sm font-semibold sm:w-auto sm:px-6"
            >
              {isChangingPassword ? (
                <>
                  <Loader2 className="mr-2 size-4 animate-spin" />
                  Đang cập nhật...
                </>
              ) : (
                "Đổi mật khẩu"
              )}
            </Button>
          </div>
        </form>
      </section>
      )}

      {/* Privacy & Account Deletion Card (Luật Bảo vệ Dữ liệu Cá nhân 2026) */}
      {show !== "password" && (
        <section className="rounded-lg border border-destructive/25 bg-card p-5 sm:p-6 shadow-xs lg:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="size-4 shrink-0" />
                <h3 className="font-serif text-base font-bold">
                  Quyền riêng tư &amp; Xóa dữ liệu cá nhân
                </h3>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Theo Luật Bảo vệ Dữ liệu Cá nhân, bạn có quyền rút lại sự đồng ý
                và yêu cầu xóa tài khoản cùng thông tin cá nhân khỏi hệ thống.
              </p>
            </div>

            {!showDeleteConfirm && (
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowDeleteConfirm(true)}
                className="shrink-0 border-destructive/40 text-destructive hover:bg-destructive/10"
              >
                <Trash2 className="mr-1.5 size-4" />
                Yêu cầu xóa tài khoản
              </Button>
            )}
          </div>

          {showDeleteConfirm && (
            <form
              onSubmit={handleDeleteAccount}
              className="mt-4 border-t border-border/70 pt-4 space-y-3 max-w-md"
            >
              {deleteError && (
                <div
                  role="alert"
                  className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs text-destructive"
                >
                  {deleteError}
                </div>
              )}
              <div className="space-y-1.5">
                <label
                  htmlFor="delete-account-pw"
                  className="block text-xs font-medium text-muted-foreground"
                >
                  Nhập mật khẩu hiện tại để xác nhận xóa vĩnh viễn tài khoản
                </label>
                <Input
                  id="delete-account-pw"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  disabled={isDeletingAccount}
                  placeholder="Nhập mật khẩu xác nhận"
                  className="h-10 rounded-md border-border/80 bg-background text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  type="submit"
                  variant="destructive"
                  disabled={isDeletingAccount}
                >
                  {isDeletingAccount ? (
                    <>
                      <Loader2 className="mr-1.5 size-4 animate-spin" />
                      Đang xóa...
                    </>
                  ) : (
                    "Xác nhận xóa tài khoản"
                  )}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  disabled={isDeletingAccount}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setDeletePassword("");
                    setDeleteError(null);
                  }}
                >
                  Hủy
                </Button>
              </div>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

