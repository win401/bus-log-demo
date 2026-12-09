/**
 * 차고지 중심 운행 상태 관리 로직.
 *
 * [상태 전환 흐름]
 * idle(대기) → driving(운행중) → resting(휴식) → driving(운행중) → completed(운행완료)
 *
 * [전환 조건]
 * idle → driving     : 기사가 [운행 시작] 버튼 클릭 (차고지 출발 km 입력) ── 명시적
 * driving → resting   : 오전(AM) 노선 전부 완료 + 오후(PM) 노선 존재 + 오후 미시작 ── 자동
 * resting → driving   : 오후 노선 실적 작성 시작 (start_km 입력) ── 자동
 * driving → completed : 기사가 [운행 완료] 버튼 클릭 (차고지 도착 km 입력) ── 명시적
 *
 * [핵심 규칙]
 * - 상태는 drivers 테이블의 driving_status 컬럼에 저장 → Supabase Realtime으로 관리자에 즉시 동기화.
 * - 날짜가 바뀌면 driving_status_date 불일치로 idle 리셋.
 * - 시간 판단은 KST 기준, AM = time < "12:00", PM = time >= "12:00".
 */

import type { ScheduleItem } from "@/types/bus";

export type DrivingStatus = "idle" | "driving" | "resting" | "completed";

/* ────────────────────────────────────────────────
 * 유틸: 노선 분류 및 완료 판별
 * ──────────────────────────────────────────────── */

/**
 * "H:MM"/"HH:MM" 문자열에서 시(時) 정수만 안전하게 추출.
 * 문자열 사전식 비교("time < \"12:00\"")는 "9:00"처럼 앞자리 0이 없는 값에서
 * "9:00" > "12:00"으로 잘못 판정되는 문제가 있어 숫자로 파싱해 비교한다.
 */
function parseHour(time: string): number {
  const h = parseInt(time.split(":")[0] ?? "", 10);
  return Number.isFinite(h) ? h : 0;
}

/** 오전 노선 여부 (0~11시) */
export function isAmRoute(item: ScheduleItem): boolean {
  return parseHour(item.time) < 12;
}

/** 오후 노선 여부 (12시 이후) */
export function isPmRoute(item: ScheduleItem): boolean {
  return parseHour(item.time) >= 12;
}

/** 노선 1건 완료 여부: end_km + passenger_count 모두 존재 → status === "완료" */
export function isRouteComplete(item: ScheduleItem): boolean {
  return item.status === "완료";
}

/** 오전 노선이 1개 이상 있고, 전부 완료 */
export function isAllAmComplete(items: ScheduleItem[]): boolean {
  const am = items.filter(isAmRoute);
  return am.length > 0 && am.every(isRouteComplete);
}

/** 오후 노선 중 하나라도 실적 작성 시작 (start_km 존재) */
export function isAnyPmStarted(items: ScheduleItem[]): boolean {
  return items.filter(isPmRoute).some((i) => i.log?.startKm != null);
}

/** 오늘 배차된 전체 노선이 완료 */
export function isAllComplete(items: ScheduleItem[]): boolean {
  return items.length > 0 && items.every(isRouteComplete);
}

/**
 * 누락된 기록이 있는지 검사 (운행 완료 버튼 비활성화 판단용).
 * end_km 또는 passenger_count가 하나라도 null이면 누락.
 */
export function hasIncompleteRecords(items: ScheduleItem[]): boolean {
  return items.some(
    (i) => i.log?.endKm == null || i.log?.passengerCount == null,
  );
}

/* ────────────────────────────────────────────────
 * 자동 상태 전환 계산
 * ──────────────────────────────────────────────── */

/**
 * 실적 저장 직후 호출: 현재 상태와 스케줄 상태를 보고 자동 전환 여부를 결정.
 *
 * - driving → resting : 오전 전부 완료 + 오후 존재 + 오후 미시작
 * - resting → driving : 오후 실적 작성 시작
 * - idle, completed   : 변하지 않음 (명시적 버튼으로만 전환)
 *
 * @returns 전환 후 상태 (바뀌지 않으면 currentStatus 그대로 반환)
 */
export function computeAutoTransition(
  items: ScheduleItem[],
  currentStatus: DrivingStatus,
): DrivingStatus {
  /* idle, completed는 명시적 전환만 허용 → 건드리지 않음 */
  if (currentStatus === "idle" || currentStatus === "completed") {
    return currentStatus;
  }

  const pmRoutes = items.filter(isPmRoute);

  /* driving → resting: 오전 전부 완료 + 오후 노선 존재 + 오후 아직 미시작 */
  if (currentStatus === "driving") {
    if (isAllAmComplete(items) && pmRoutes.length > 0 && !isAnyPmStarted(items)) {
      return "resting";
    }
  }

  /* resting → driving: 오후 노선 실적 작성 시작됨 */
  if (currentStatus === "resting") {
    if (isAnyPmStarted(items)) {
      return "driving";
    }
  }

  return currentStatus;
}

/* ────────────────────────────────────────────────
 * 관리자용 표시 텍스트
 * ──────────────────────────────────────────────── */

const STATUS_LABEL: Record<DrivingStatus, string> = {
  idle: "대기",
  driving: "운행중",
  resting: "휴식중",
  completed: "운행완료",
};

export function getDrivingStatusLabel(status: DrivingStatus): string {
  return STATUS_LABEL[status] ?? "대기";
}
