/**
 * 날짜/시간 포맷 유틸 — 모든 날짜 계산은 KST(Asia/Seoul) 기준
 */

const KST = "Asia/Seoul";

/** KST 기준 날짜 구성 요소 (연/월/일/요일). 달력 초기값, 월간 조회 등에 사용 */
export function getKSTDateParts(d: Date = new Date()): {
  year: number;
  month: number;
  day: number;
  dayOfWeek: number;
} {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: KST,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    weekday: "short",
  });
  const parts = formatter.formatToParts(d);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  const dayMap: Record<string, number> = {
    Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
  };
  return {
    year: parseInt(get("year")),
    month: parseInt(get("month")),
    day: parseInt(get("day")),
    dayOfWeek: dayMap[get("weekday")] ?? 0,
  };
}

export function formatToday(): string {
  const { year, month, day, dayOfWeek } = getKSTDateParts();
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  return `${year}년 ${month}월 ${day}일 (${weekdays[dayOfWeek]})`;
}

export function formatTime(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    timeZone: KST,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** HH:mm:ss (초 단위) */
export function formatTimeWithSeconds(date: Date): string {
  return date.toLocaleTimeString("en-GB", {
    timeZone: KST,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/**
 * YYYY-MM-DD 문자열을 "2월 24일(월)" 형태로 포맷 (기사 앱 다음 운행 예정 표시용)
 */
export function formatDateLabel(dateStr: string): string {
  const d = new Date(dateStr + "T12:00:00+09:00");
  if (isNaN(d.getTime())) return dateStr;
  const { month, day, dayOfWeek } = getKSTDateParts(d);
  const weekdays = ["일", "월", "화", "수", "목", "금", "토"];
  return `${month}월 ${day}일(${weekdays[dayOfWeek]})`;
}

/**
 * 오늘 날짜 YYYY-MM-DD in Asia/Seoul (KST).
 * 기사/관리자 운행 상태 판별 시 서버·클라이언트 동기화용.
 */
export function getTodayKST(): string {
  return new Date().toLocaleDateString("sv-SE", { timeZone: KST });
}

/**
 * 내일 날짜 YYYY-MM-DD in Asia/Seoul (KST).
 * KST에는 DST가 없으므로 24시간 가산으로 안전하게 계산.
 */
export function getTomorrowKST(): string {
  const tomorrow = new Date(Date.now() + 86_400_000);
  return tomorrow.toLocaleDateString("sv-SE", { timeZone: KST });
}

/**
 * KST 기준 날짜 YYYY-MM-DD.
 * toISOString()은 UTC라 한국 새벽에 하루 밀릴 수 있음 → KST 명시.
 * 신규 코드에서는 getTodayKST() / getTomorrowKST()를 우선 사용할 것.
 */
export function toLocalDateString(d: Date): string {
  return d.toLocaleDateString("sv-SE", { timeZone: KST });
}

/**
 * 시각 입력 포맷: 숫자만 입력해도 "06:45" 형태로 변환
 * - "0645" → "06:45", "123" → "12:3" (입력 중), "1234" → "12:34"
 * - 첫 자리가 3~9면 시(時)가 한 자리라는 뜻으로 판단 (24시간제 시의 십의 자리는 0~2뿐이므로
 *   3 이상이면 두 자리 시일 수 없음). 이 경우 "905" → "9:05"처럼 시 1자리 + 분 2자리로 자른다.
 *   과거에는 이 케이스도 무조건 앞 2자리를 시로 잘라 "905" → "90:5" 같은 잘못된 시각이 만들어졌었다.
 */
export function formatTimeInput(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  if (digits.length === 0) return "";

  const isSingleDigitHour = !["0", "1", "2"].includes(digits[0]);
  if (isSingleDigitHour) {
    const limited = digits.slice(0, 3); // 시 1자리 + 분 2자리
    if (limited.length <= 1) return limited;
    return `${limited.slice(0, 1)}:${limited.slice(1)}`;
  }

  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

/** route 문자열을 출발 / 경유 / 도착으로 분리 ( " - " 또는 "-" 기준) */
export function parseRouteParts(route: string): { departure: string; via: string; destination: string } {
  const parts = route.split(/\s*-\s*/).map((p) => p.trim()).filter(Boolean);
  if (parts.length === 0) return { departure: "", via: "", destination: "" };
  if (parts.length === 1) return { departure: parts[0], via: "", destination: "" };
  if (parts.length === 2) return { departure: parts[0], via: "", destination: parts[1] };
  return {
    departure: parts[0],
    via: parts.slice(1, -1).join(" - "),
    destination: parts[parts.length - 1],
  };
}

/** 출발·경유·도착을 route 한 문자열로 조합 */
export function joinRouteParts(departure: string, via: string, destination: string): string {
  return [departure, via, destination].filter(Boolean).join(" - ");
}
