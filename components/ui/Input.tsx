"use client";

/** 공통 입력 필드 — label+hint+error 통합, required 표시, focus ring. */

import { forwardRef, type InputHTMLAttributes, type ReactNode } from "react";

export interface InputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, "size"> {
  label?: string;
  hint?: ReactNode;
  error?: string | null;
  /** 입력 크기: md (기본, py-3 px-4) / sm (py-2.5 px-3) */
  inputSize?: "sm" | "md";
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, inputSize = "md", id, className = "", ...rest }, ref) => {
    const inputId = id || (label ? label.replace(/\s+/g, "-").toLowerCase() : undefined);

    const sizeClass =
      inputSize === "sm"
        ? "px-3 py-2.5 text-sm"
        : "px-4 py-3 text-sm";

    const borderClass = error
      ? "border-red-500 dark:border-red-400"
      : "border-zinc-300 dark:border-zinc-600";

    const inputClass = [
      "w-full rounded-xl border bg-white dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100",
      "focus:ring-2 focus:ring-accent focus:border-transparent outline-none",
      sizeClass,
      borderClass,
      className,
    ].join(" ");

    return (
      <div>
        {label && (
          <label
            htmlFor={inputId}
            className="block text-sm font-medium text-zinc-700 dark:text-zinc-300 mb-1"
          >
            {label}
            {rest.required && <span className="text-zinc-400 ml-1">(필수)</span>}
            {hint && (
              <span className="ml-1 text-xs text-zinc-500 dark:text-zinc-400 font-normal">
                · {hint}
              </span>
            )}
          </label>
        )}
        <input ref={ref} id={inputId} className={inputClass} {...rest} />
        {error && (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{error}</p>
        )}
      </div>
    );
  },
);

Input.displayName = "Input";
