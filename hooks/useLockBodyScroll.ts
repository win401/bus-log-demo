"use client";
/**
 * body 스크롤 잠금 훅 — 모달·패널 열림 시 배경 스크롤 방지.
 * id 기반 Set 방식: 여러 모달이 동시에 열려도 모두 닫힌 뒤에만 스크롤 복원.
 *
 * 이전에는 모듈 레벨 `let lockCount` 증감 카운터를 썼는데, 개발 중 Fast Refresh(HMR)로
 * 이 모듈이 다시 평가되면 lockCount만 0으로 리셋되고 이미 열려있던 모달은 그대로 마운트된
 * 상태가 되어, 다음 모달 하나만 닫혀도 카운트가 음수로 내려가며 클램프되어 다른 모달이
 * 열려있는데도 배경 스크롤이 풀리는 문제가 있었다. window에 보관한 id Set으로 바꿔
 * "지금 잠금을 요청 중인 인스턴스가 실제로 몇 개인지"를 항상 정확히 추적한다.
 */

import { useEffect, useId } from "react";

function getLockRegistry(): Set<string> {
  if (typeof window === "undefined") return new Set();
  const w = window as unknown as { __bodyScrollLocks?: Set<string> };
  if (!w.__bodyScrollLocks) w.__bodyScrollLocks = new Set();
  return w.__bodyScrollLocks;
}

/**
 * 모달 열림 시 배경(body) 스크롤 방지.
 * id 기반이라 모달 A→B 전환처럼 동시 마운트 시에도, HMR로 모듈이 재평가되어도 안전하게 동작한다.
 */
export function useLockBodyScroll(locked: boolean): void {
  const id = useId();

  useEffect(() => {
    if (typeof document === "undefined") return;
    if (!locked) return;

    const registry = getLockRegistry();
    registry.add(id);
    document.body.style.overflow = "hidden";

    return () => {
      registry.delete(id);
      if (registry.size === 0) {
        document.body.style.overflow = "";
      }
    };
  }, [locked, id]);
}
