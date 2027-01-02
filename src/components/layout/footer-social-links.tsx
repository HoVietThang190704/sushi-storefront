"use client";

import * as React from "react";
import type { FooterConfig } from "@/types/api.types";

function resolveSocialHref(raw?: string, isZalo = false): string | null {
  const value = raw?.trim();
  if (!value) return null;

  if (isZalo) {
    const compactDigits = value.replace(/[\s.-]+/g, "");
    if (/^(0|\+?84)\d{8,10}$/.test(compactDigits)) {
      return `https://zalo.me/${compactDigits.replace(/^\+/, "")}`;
    }
  }

  if (/^https?:\/\//i.test(value)) return value;
  if (/^[a-z0-9.-]+\.[a-z]{2,}(\/|$)/i.test(value)) {
    return `https://${value}`;
  }
  return null;
}

interface SocialItem {
  key: string;
  label: string;
  href: string;
  icon: React.ReactNode;
}

export function FooterSocialLinks({
  footer,
}: {
  footer: Pick<
    FooterConfig,
    "facebookUrl" | "zaloUrl" | "tiktokUrl" | "instagramUrl" | "youtubeUrl"
  >;
}) {
  const items = React.useMemo<SocialItem[]>(() => {
    const candidates: Array<Omit<SocialItem, "href"> & { href: string | null }> =
      [
        {
          key: "facebook",
          label: "Facebook",
          href: resolveSocialHref(footer.facebookUrl),
          icon: (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-current"
              aria-hidden="true"
            >
              <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.7V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H8v3h2.5v8h3z" />
            </svg>
          ),
        },
        {
          key: "zalo",
          label: "Zalo",
          href: resolveSocialHref(footer.zaloUrl, true),
          icon: (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-none"
              aria-hidden="true"
            >
              <path
                d="M12 3.2c-5 0-9 3.5-9 7.9 0 2.5 1.3 4.7 3.4 6.1L5.5 20.8l3.7-1.6c.9.2 1.8.4 2.8.4 5 0 9-3.5 9-7.9S17 3.2 12 3.2Z"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
              />
              <text
                x="12"
                y="13.4"
                textAnchor="middle"
                fill="currentColor"
                fontSize="6.4"
                fontWeight="700"
                fontFamily="sans-serif"
              >
                Zalo
              </text>
            </svg>
          ),
        },
        {
          key: "tiktok",
          label: "TikTok",
          href: resolveSocialHref(footer.tiktokUrl),
          icon: (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-current"
              aria-hidden="true"
            >
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.3 0 .59.05.86.14V8.98a6.34 6.34 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.28 6.34 6.34 0 0 0 9.34 21.6a6.34 6.34 0 0 0 6.34-6.34V8.76a8.28 8.28 0 0 0 4.77 1.52V6.84c-.3 0-.59-.05-.86-.15z" />
            </svg>
          ),
        },
        {
          key: "instagram",
          label: "Instagram",
          href: resolveSocialHref(footer.instagramUrl),
          icon: (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-none stroke-current"
              strokeWidth="1.8"
              aria-hidden="true"
            >
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle
                cx="17.5"
                cy="6.5"
                r="1"
                className="fill-current stroke-none"
              />
            </svg>
          ),
        },
        {
          key: "youtube",
          label: "YouTube",
          href: resolveSocialHref(footer.youtubeUrl),
          icon: (
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4 fill-current"
              aria-hidden="true"
            >
              <path d="M21.6 7.2a2.7 2.7 0 0 0-1.9-1.9C18 4.8 12 4.8 12 4.8s-6 0-7.7.5a2.7 2.7 0 0 0-1.9 1.9C2 8.9 2 12 2 12s0 3.1.4 4.8a2.7 2.7 0 0 0 1.9 1.9c1.7.5 7.7.5 7.7.5s6 0 7.7-.5a2.7 2.7 0 0 0 1.9-1.9c.4-1.7.4-4.8.4-4.8s0-3.1-.4-4.8zM10 15V9l5.2 3L10 15z" />
            </svg>
          ),
        },
      ];

    return candidates.flatMap((item) =>
      item.href ? [{ ...item, href: item.href }] : []
    );
  }, [
    footer.facebookUrl,
    footer.instagramUrl,
    footer.tiktokUrl,
    footer.youtubeUrl,
    footer.zaloUrl,
  ]);

  if (items.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-2.5 pt-2">
      {items.map((item) => (
        <a
          key={item.key}
          href={item.href}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={item.label}
          title={item.label}
          className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-amber-400/25 bg-white/5 text-stone-200 transition-colors hover:border-amber-300/70 hover:bg-amber-400/15 hover:text-amber-200"
        >
          {item.icon}
        </a>
      ))}
    </div>
  );
}
