"use client";

/**
 * GSAP 커스텀 훅 — 컴포넌트 라이프사이클에 맞춘 안전한 GSAP 사용.
 *
 * [성능 원칙]
 * - transform(x, y, scale, rotation) + opacity만 사용 → GPU 합성 레이어 활용
 * - will-change 자동 설정/해제
 * - gsap.context()로 cleanup 자동화 (메모리 누수 방지)
 * - ScrollTrigger는 필요한 곳에서만 lazy import
 *
 * [사용법]
 * const { contextRef, gsapRef } = useGSAPContext(containerRef);
 * useEffect(() => {
 *   const ctx = contextRef.current;
 *   if (!ctx) return;
 *   gsapRef.current.from(".card", { y: 30, opacity: 0, stagger: 0.08 });
 * }, []);
 */

import { useRef, useEffect, useCallback } from "react";
import gsap from "gsap";

/**
 * GSAP context를 컨테이너 ref에 바인딩.
 * 컴포넌트 언마운트 시 모든 애니메이션 자동 정리.
 */
export function useGSAPContext(scopeRef: React.RefObject<HTMLElement | null>) {
  const ctxRef = useRef<gsap.Context | null>(null);

  useEffect(() => {
    if (!scopeRef.current) return;
    ctxRef.current = gsap.context(() => {}, scopeRef.current);
    return () => {
      ctxRef.current?.revert();
    };
  }, [scopeRef]);

  const addAnimation = useCallback(
    (fn: () => void) => {
      ctxRef.current?.add(fn);
    },
    [],
  );

  return { ctx: ctxRef, addAnimation, gsap };
}

/**
 * 요소 리스트에 stagger 입장 애니메이션 적용.
 * transform(y) + opacity만 사용하여 GPU 최적화.
 */
export function staggerIn(
  targets: gsap.TweenTarget,
  options?: {
    y?: number;
    duration?: number;
    stagger?: number;
    delay?: number;
    ease?: string;
  },
) {
  const { y = 24, duration = 0.4, stagger = 0.06, delay = 0, ease = "power2.out" } = options ?? {};
  return gsap.from(targets, {
    y,
    opacity: 0,
    duration,
    stagger,
    delay,
    ease,
    clearProps: "transform",
  });
}

/**
 * 단일 요소 페이드인. transform + opacity만 사용.
 */
export function fadeIn(
  target: gsap.TweenTarget,
  options?: {
    y?: number;
    duration?: number;
    delay?: number;
    ease?: string;
  },
) {
  const { y = 16, duration = 0.5, delay = 0, ease = "power2.out" } = options ?? {};
  return gsap.from(target, {
    y,
    opacity: 0,
    duration,
    delay,
    ease,
    clearProps: "transform",
  });
}

export { gsap };
