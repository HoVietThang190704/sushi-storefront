"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, FileText, ShieldCheck, Truck } from "lucide-react";
import { useStoreConfig } from "@/hooks/use-store-config";
import type { StoreConfig } from "@/types/api.types";

export interface LegalPageShellProps {
  activePath: "/privacy" | "/terms" | "/policies";
  eyebrow: string;
  title: string;
  subtitle: string;
  initialStoreConfig?: StoreConfig | null;
}

const LEGAL_NAV = [
  { href: "/privacy", label: "Bảo vệ dữ liệu cá nhân", icon: ShieldCheck },
  { href: "/terms", label: "Điều kiện giao dịch", icon: FileText },
  { href: "/policies", label: "Vận chuyển & Hoàn tiền", icon: Truck },
] as const;

function renderInlineFormatting(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <strong key={index}>{part.slice(2, -2)}</strong>;
    }
    return <React.Fragment key={index}>{part}</React.Fragment>;
  });
}

function renderCustomLegalBlocks(rawText: string): React.ReactNode {
  const lines = rawText.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  let listItems: string[] = [];
  let keyCounter = 0;

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyCounter++}`}>
          {listItems.map((item, idx) => (
            <li key={idx}>{renderInlineFormatting(item)}</li>
          ))}
        </ul>
      );
      listItems = [];
    }
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      flushList();
      continue;
    }
    if (line.startsWith("## ") || line.startsWith("# ")) {
      flushList();
      blocks.push(
        <h2 key={`h2-${keyCounter++}`}>{line.replace(/^#{1,3}\s+/, "")}</h2>
      );
    } else if (line.startsWith("- ") || line.startsWith("* ")) {
      listItems.push(line.slice(2).trim());
    } else {
      flushList();
      blocks.push(
        <p key={`p-${keyCounter++}`}>{renderInlineFormatting(line)}</p>
      );
    }
  }
  flushList();

  return <section className="space-y-3">{blocks}</section>;
}

export function LegalPageShell({
  activePath,
  eyebrow,
  title,
  subtitle,
  initialStoreConfig,
}: LegalPageShellProps) {
  const { contactPhone: livePhone, footerConfig: liveFooter, data: liveStoreConfig } =
    useStoreConfig();

  const resolvedConfig = liveStoreConfig ?? initialStoreConfig ?? null;
  const footerConfig = liveFooter ?? resolvedConfig?.footerConfig ?? null;
  const brandingConfig = resolvedConfig?.brandingConfig ?? null;
  const contactPhone =
    liveStoreConfig?.contactPhone ||
    initialStoreConfig?.contactPhone ||
    livePhone;

  const businessName =
    footerConfig?.businessName?.trim() ||
    brandingConfig?.siteName?.trim() ||
    "Cửa hàng";
  const taxCode = footerConfig?.taxCode?.trim();
  const businessAddress =
    footerConfig?.businessAddress?.trim() ||
    footerConfig?.addressNote?.trim() ||
    "";
  const foodSafetyCert = footerConfig?.foodSafetyCert?.trim();
  const legalEmail = footerConfig?.legalEmail?.trim();

  const contentToRender =
    activePath === "/privacy"
      ? footerConfig?.privacyPolicyContent?.trim()
      : activePath === "/terms"
        ? footerConfig?.termsContent?.trim()
        : footerConfig?.policiesContent?.trim();

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors"
        >
          <ArrowLeft className="size-3.5" />
          <span>Quay lại trang chủ</span>
        </Link>

        <nav
          aria-label="Tài liệu pháp lý"
          className="flex flex-wrap items-center gap-1.5"
        >
          {LEGAL_NAV.map((item) => {
            const Icon = item.icon;
            const active = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                  active
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border/75 bg-card text-muted-foreground hover:text-foreground"
                }`}
              >
                <Icon className="size-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <article className="rounded-lg border border-border/80 bg-card p-6 sm:p-10 shadow-xs space-y-6">
        <header className="border-b border-border/70 pb-5 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            {eyebrow}
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground leading-relaxed">
            {subtitle}
          </p>
        </header>

        <div className="space-y-6 text-sm text-foreground/90 leading-relaxed [&_h2]:font-serif [&_h2]:text-lg [&_h2]:font-bold [&_h2]:text-foreground [&_h2]:mb-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5">
          {contentToRender ? (
            renderCustomLegalBlocks(contentToRender)
          ) : (
            <p className="text-muted-foreground italic">
              Nội dung đang được cập nhật từ cấu hình cửa hàng.
            </p>
          )}
        </div>

        <footer className="mt-8 rounded-md border border-border/70 bg-muted/35 p-4 text-xs text-muted-foreground space-y-1">
          <p className="font-semibold text-foreground">
            Thông tin đơn vị vận hành &amp; tiếp nhận yêu cầu
          </p>
          <p>Đơn vị: {businessName}</p>
          {taxCode && <p>Mã số thuế / ĐKKD: {taxCode}</p>}
          {businessAddress && <p>Địa chỉ: {businessAddress}</p>}
          {foodSafetyCert && <p>Số GCN ATTP: {foodSafetyCert}</p>}
          <p>
            Hotline: {contactPhone}
            {legalEmail ? ` · Email: ${legalEmail}` : ""}
          </p>
        </footer>
      </article>
    </main>
  );
}
