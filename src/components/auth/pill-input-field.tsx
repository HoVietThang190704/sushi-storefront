"use client";

import * as React from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const PILL_INPUT_CLASS =
  "h-12 lg:h-11 w-full rounded-md border border-border/80 bg-card pl-11 pr-4 text-sm text-foreground shadow-xs placeholder:text-muted-foreground/75 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 outline-none transition-all disabled:cursor-not-allowed disabled:opacity-60";

export interface PillInputFieldProps {
  id: string;
  label: string;
  type: React.HTMLInputTypeAttribute;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  autoComplete?: string;
  disabled?: boolean;
  icon: React.ComponentType<{ className?: string }>;
  rightSlot?: React.ReactNode;
  hasRightSlot?: boolean;
}

export function PillInputField({
  id,
  label,
  type,
  value,
  onChange,
  placeholder,
  autoComplete,
  disabled,
  icon: Icon,
  rightSlot,
  hasRightSlot = false,
}: PillInputFieldProps) {
  return (
    <div className="relative group">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 flex size-6.5 items-center justify-center rounded-sm bg-muted/70 text-muted-foreground transition-colors group-focus-within:bg-primary/10 group-focus-within:text-primary"
      >
        <Icon className="size-3.5 stroke-[2.2]" />
      </span>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        aria-label={label}
        disabled={disabled}
        className={cn(PILL_INPUT_CLASS, hasRightSlot && "pr-10")}
      />
      {rightSlot}
    </div>
  );
}
