"use client";

/**
 * 공통 모달 — 모바일 bottom sheet / 데스크톱 centered.
 * ESC·배경 클릭 닫기, body scroll lock 내장.
 * 열림/닫힘 시 슬라이드 업/다운 + 페이드 애니메이션 적용 (iOS 네이티브 급).
 */

import { useRef, useState, useEffect, useCallback, type ReactNode } from "react";
import { X } from "lucide-react";
import { useLockBodyScroll } from "@/hooks/useLockBodyScroll";

const ANIM_DURATION = 300;

const maxWidthMap = {
  sm: "max-w-sm",
  md: "max-w-md",
  lg: "max-w-lg",
  xl: "max-w-xl",
  "2xl": "max-w-2xl",
  "4xl": "max-w-4xl",
} as const;

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  maxWidth?: keyof typeof maxWidthMap;
  children: ReactNode;
  /** 패널 전체 높이를 사용할지 (목록형 모달 등) */
  fullHeight?: boolean;
  /** 헤더 영역 커스텀 (title 대신 사용) */
  header?: ReactNode;
  /** 하단 고정 영역 (버튼 그룹 등) */
  footer?: ReactNode;
}

export function Modal({
  open,
  onClose,
  title,
  maxWidth = "lg",
  children,
  fullHeight,
  header,
  footer,
}: ModalProps) {
  const overlayRef = useRef<HTMLDivElement>(null);

  /* ── 마운트/언마운트 제어: 닫힘 애니메이션 완료 후 DOM 제거 ── */
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (open) {
      setMounted(true);
      requestAnimationFrame(() => {
        requestAnimationFrame(() => setVisible(true));
      });
    } else {
      setVisible(false);
      const timer = setTimeout(() => setMounted(false), ANIM_DURATION);
      return () => clearTimeout(timer);
    }
  }, [open]);

  useLockBodyScroll(mounted);

  const handleEscape = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    },
    [onClose],
  );

  useEffect(() => {
    if (!mounted) return;
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [mounted, handleEscape]);

  if (!mounted) return null;

  const heightClass = fullHeight ? "h-[90vh] max-h-[90vh]" : "max-h-[90vh]";

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className={[
        "fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4",
        "transition-colors",
        visible ? "bg-black/50" : "bg-black/0",
      ].join(" ")}
      style={{ transitionDuration: `${ANIM_DURATION}ms` }}
      onClick={(e) => e.target === overlayRef.current && onClose()}
    >
      <div
        className={[
          `w-full ${maxWidthMap[maxWidth]} ${heightClass}`,
          "bg-surface-card dark:bg-zinc-800 rounded-t-2xl sm:rounded-2xl shadow-xl flex flex-col overflow-hidden",
          "transition-all ease-[cubic-bezier(0.25,0.46,0.45,0.94)]",
          visible ? "translate-y-0 opacity-100" : "translate-y-full opacity-0 sm:translate-y-8",
        ].join(" ")}
        style={{ transitionDuration: `${ANIM_DURATION}ms` }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        {header ?? (
          title && (
            <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-200 dark:border-zinc-700 shrink-0">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-700 text-zinc-500"
                aria-label="닫기"
              >
                <X size={20} />
              </button>
            </div>
          )
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto min-h-0">{children}</div>

        {/* Footer */}
        {footer && (
          <div className="border-t border-zinc-200 dark:border-zinc-700 shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
