"use client";

import React from "react";
import { LucideIcon, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/lib/i18n/context";

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  icon: Icon = Inbox,
  title,
  description,
  action,
  className,
}: EmptyStateProps) {
  const { tr } = useLanguage();
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center p-8 text-center bg-white rounded-lg border border-[#EEE7E9]",
        className
      )}
    >
      <div className="w-12 h-12 rounded-full bg-[#FAF1F3] text-[#9B6672] flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-sm font-semibold text-[#25232A] mb-1">{tr(title)}</h3>
      {description && (
        <p className="text-xs text-[#77727A] max-w-sm mb-4">{tr(description)}</p>
      )}
      {action && <div>{action}</div>}
    </div>
  );
}
