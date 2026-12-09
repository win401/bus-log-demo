"use client";

/** 공통 카드 — 기본 카드 + section variant(타이틀 헤더+본문 분리). */

import type { HTMLAttributes, ReactNode } from "react";

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** "section" 은 설정 페이지 스타일 (타이틀 헤더 + 본문 분리) */
  variant?: "default" | "section";
  title?: string;
  icon?: ReactNode;
  /** section variant 에서 제목 우측에 표시할 액션 영역 */
  headerAction?: ReactNode;
}

export function Card({
  variant = "default",
  title,
  icon,
  headerAction,
  className = "",
  children,
  ...rest
}: CardProps) {
  const base =
    "rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-surface-card shadow-sm";

  if (variant === "section") {
    return (
      <div className={`${base} overflow-hidden ${className}`} {...rest}>
        {title && (
          <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-700">
            <h2 className="flex items-center gap-2 text-sm font-medium text-zinc-500 dark:text-zinc-400">
              {icon && <span className="shrink-0" aria-hidden>{icon}</span>}
              {title}
            </h2>
            {headerAction}
          </div>
        )}
        <div className="p-4">{children}</div>
      </div>
    );
  }

  return (
    <div className={`${base} ${className}`} {...rest}>
      {children}
    </div>
  );
}
