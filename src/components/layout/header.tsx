"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, ShoppingBag, X, Phone } from "lucide-react";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AccountDropdown } from "@/components/layout/account-dropdown";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useCartStore } from "@/lib/cart-store";
import { useStoreConfig } from "@/hooks/use-store-config";
import { useAuth } from "@/hooks/use-auth";
import { useScrollDirection } from "@/hooks/use-scroll-direction";
import { useMobilePagerStore } from "@/lib/mobile-tabs";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Trang chủ", href: "/" },
  { label: "Thực đơn", href: "/menu" },
  { label: "Tra cứu đơn", href: "/track-order" },
  { label: "Liên hệ", href: "#footer-contact" },
];

export function Header() {
  const router = useRouter();
  const routerPathname = usePathname();
  const searchParams = useSearchParams();
  const instantPath = useMobilePagerStore((s) => s.instantPath);
  const pathname = instantPath ?? routerPathname;
  const authModeParam =
    !instantPath || instantPath === routerPathname
      ? searchParams.get("mode")
      : null;

  const [isSearchOpen, setIsSearchOpen] = React.useState(false);
  const [searchQuery, setSearchQuery] = React.useState("");
  const [isScrolled, setIsScrolled] = React.useState(false);

  React.useEffect(() => {
    const onScroll = (e?: Event) => {
      const t = e?.target;
      if (t instanceof HTMLElement && t.hasAttribute("data-pager-scroll")) {
        if (t.getAttribute("aria-hidden") !== "true") {
          setIsScrolled(t.scrollTop > 24);
        }
        return;
      }
      if (document.documentElement.dataset.mobilePager === "active") return;
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("scroll", onScroll, {
      passive: true,
      capture: true,
    });
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("scroll", onScroll, true);
    };
  }, []);

  const isMounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const { customerOrderingEnabled, contactPhone, contactPhoneTel } =
    useStoreConfig();

  const totalItems = useCartStore((state) => state.totalItems());
  const { isAuthenticated } = useAuth();

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/menu?q=${encodeURIComponent(searchQuery.trim())}`);
    setIsSearchOpen(false);
  };

  // Chỉ ẩn Header khi đang mở trực tiếp biểu mẫu Đăng nhập / Đăng ký / Quên mật khẩu
  const isDedicatedAuthForm =
    !isAuthenticated &&
    (pathname === "/login" ||
      pathname === "/register" ||
      ((pathname === "/account" || pathname?.startsWith("/account/")) &&
        Boolean(authModeParam)));

  const isMinimalMobile =
    pathname === "/cart" ||
    pathname === "/checkout" ||
    pathname === "/order-success" ||
    (pathname.startsWith("/menu/") && pathname !== "/menu");

  const isScrollVisible = useScrollDirection({ threshold: 12 });
  const shouldShowHeader = isScrollVisible || isSearchOpen;

  if (isDedicatedAuthForm) {
    return null;
  }

  return (
    <header
      suppressHydrationWarning
      className={cn(
        "sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur-md supports-[backdrop-filter]:bg-background/85 transition-[transform,box-shadow,border-color] duration-300 ease-in-out will-change-transform",
        isScrolled
          ? "border-primary/25 shadow-sm shadow-black/5"
          : "border-border/60",
        isMounted && isMinimalMobile && "hidden sm:block",
        !shouldShowHeader && "-translate-y-full md:translate-y-0"
      )}
    >
      <div
        className={cn(
          "mx-auto flex w-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8 transition-[height] duration-300",
          isScrolled ? "h-12 sm:h-16" : "h-13 sm:h-19"
        )}
      >
        {/* ===================== KHỐI TRÁI: LOGO ===================== */}
        <div className="flex items-center shrink-0">
          <Link
            href="/"
            className="group flex items-center transition-opacity hover:opacity-90"
            aria-label="Về trang chủ"
          >
            {isSearchOpen && (
              <div className="relative flex lg:hidden size-8.5 sm:size-9 items-center justify-center shrink-0 animate-in fade-in zoom-in-95 duration-200">
                <Image
                  src="/images/logo-mark.png"
                  alt="Hanbi Sushi"
                  width={90}
                  height={95}
                  priority
                  unoptimized
                  className="h-full w-auto object-contain"
                />
              </div>
            )}

            <div
              className={cn(
                "relative flex items-center justify-start transition-all duration-300 group-hover:opacity-95",
                isSearchOpen && "hidden lg:flex",
                isScrolled
                  ? "h-7.5 w-32 sm:h-10 sm:w-44"
                  : "h-8.5 w-36 sm:h-11 sm:w-48 md:h-12 md:w-54"
              )}
            >
              <Image
                src="/images/logo.svg"
                alt="Sushi Platform Logo"
                width={280}
                height={58}
                priority
                unoptimized
                className="h-full w-auto max-h-8.5 sm:max-h-11 md:max-h-12 object-contain object-left"
              />
            </div>
          </Link>
        </div>

        {/* ===================== Ô TÌM KIẾM INLINE (MOBILE / TABLET) ===================== */}
        {isSearchOpen && (
          <form
            onSubmit={handleSearchSubmit}
            className="flex lg:hidden flex-1 items-center gap-1.5 ml-2.5 animate-in fade-in slide-in-from-right-3 duration-200"
          >
            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                type="search"
                placeholder="Tìm sushi, sashimi, combo..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setIsSearchOpen(false);
                }}
                autoFocus
                className="pl-8 pr-2.5 h-9 w-full bg-card text-sm"
              />
            </div>
            <Button
              type="submit"
              size="sm"
              className="h-9 px-3 shrink-0 min-h-0"
            >
              Tìm
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setIsSearchOpen(false)}
              className="size-8.5 shrink-0 min-h-0"
              aria-label="Đóng tìm kiếm"
            >
              <X className="size-4.5" />
            </Button>
          </form>
        )}

        {/* ===================== KHỐI GIỮA: NAVIGATION (DESKTOP) ===================== */}
        <nav
          className={cn(
            "hidden items-center gap-1.5 lg:gap-3",
            isSearchOpen ? "lg:flex" : "md:flex"
          )}
        >
          {NAV_ITEMS.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : !item.href.startsWith("#") && pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={!item.href.startsWith("#")}
                className={cn(
                  "relative px-3.5 py-2 text-[15px] font-medium transition-colors tracking-wide after:absolute after:inset-x-3.5 after:bottom-0 after:h-[2px] after:origin-left after:bg-primary after:transition-transform after:duration-300 after:content-['']",
                  isActive
                    ? "text-primary font-semibold after:scale-x-100"
                    : "text-foreground/75 hover:text-foreground after:scale-x-0 hover:after:scale-x-100"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* ===================== KHỐI PHẢI: ACTIONS (KHÔNG CÒN MENU 3 GẠCH TRÊN MOBILE) ===================== */}
        <div
          className={cn(
            "items-center gap-1 sm:gap-2",
            isSearchOpen ? "hidden lg:flex" : "flex"
          )}
        >
          {/* Ô tìm kiếm mở rộng (Desktop) */}
          <div className="relative hidden lg:block">
            {isSearchOpen ? (
              <form
                onSubmit={handleSearchSubmit}
                className="relative flex items-center animate-in fade-in zoom-in-95 duration-200"
              >
                <Input
                  type="search"
                  placeholder="Tìm sushi, sashimi, combo..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                  className="w-64 pr-8 text-sm h-9 bg-muted/40 focus:bg-background"
                />
                <button
                  type="button"
                  onClick={() => setIsSearchOpen(false)}
                  className="absolute right-2.5 text-muted-foreground hover:text-foreground"
                  aria-label="Đóng tìm kiếm"
                >
                  <X className="size-4" />
                </button>
              </form>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsSearchOpen(true)}
                title="Tìm kiếm món ăn"
                aria-label="Tìm kiếm"
              >
                <Search className="size-5" />
              </Button>
            )}
          </div>

          {/* Nút tìm kiếm (Mobile / Tablet) */}
          <div className="lg:hidden">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              title="Tìm kiếm món ăn"
              aria-label="Tìm kiếm"
              className="size-9"
            >
              <Search className="size-5" />
            </Button>
          </div>

          {/* Chuyển giao diện Sáng / Tối trên Desktop & Tablet (Mobile tùy chỉnh trong trang Tài khoản) */}
          <ThemeToggle className="hidden sm:inline-flex size-9" />

          {/* Giỏ hàng hoặc nút gọi Hotline */}
          {!isMounted || customerOrderingEnabled ? (
            <Button
              variant="ghost"
              size="icon"
              className="relative size-9"
              asChild
              title="Giỏ hàng của bạn"
            >
              <Link href="/cart" aria-label="Giỏ hàng">
                <ShoppingBag className="size-5" />
                {isMounted && totalItems > 0 && (
                  <Badge
                    variant="default"
                    className="absolute -top-1 -right-1 flex size-4 sm:size-5 items-center justify-center rounded-full p-0 text-[10px] font-bold"
                  >
                    {totalItems > 99 ? "99+" : totalItems}
                  </Badge>
                )}
              </Link>
            </Button>
          ) : (
            <a
              suppressHydrationWarning
              href={`tel:${isMounted ? contactPhoneTel : "19006868"}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-semibold transition-colors"
              title={`Hotline đặt món: ${isMounted ? contactPhone : "1900 6868"}`}
            >
              <Phone className="size-3.5" />
              <span className="hidden sm:inline">
                Hotline: {isMounted ? contactPhone : "1900 6868"}
              </span>
              <span className="sm:hidden">Gọi món</span>
            </a>
          )}

          {/* Dropdown Tài khoản trên Desktop */}
          <div className="hidden sm:inline-flex">
            <AccountDropdown />
          </div>
        </div>
      </div>
    </header>
  );
}
