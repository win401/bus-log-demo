/**
 * 버스 배차 및 운행일지 - 공통 타입
 * 사용처: 기사용(/), 관리자(/admin)
 *
 * [핵심 규칙] driver_id = drivers.car_number (문자열, 차량번호).
 * UUID가 아님. assignments.driver_id, notifications.driver_id 등 모든 driver_id는 차량번호.
 */

/** 노선 일정 항목 (관리자가 전송한 상세 스케줄) */
export interface ScheduleItem {
  id: string;
  /** 출발 시각 "07:56" */
  time: string;
  /** 노선명 */
  route: string;
  /** 정차 위치 등 상세 안내 */
  memo?: string;
  /** 대기 | 운행중 | 완료 */
  status: ScheduleItemStatus;
  /** 작성한 실적 (작성 시 연결) */
  log?: DailyLog;
}

export type ScheduleItemStatus = "대기" | "운행중" | "완료";

/** 일지 실적 (기사가 노선별로 작성, 출발 시 출발km만·도착 후 나머지 추가 가능) */
export interface DailyLog {
  /** 출발 전 km (필수) */
  startKm: number;
  /** 도착 후 km (도착 후 입력) */
  endKm?: number;
  /** 승객 수 (도착 후 입력) */
  passengerCount?: number;
}

/** DB 저장용 운행 로그 (기사 실적 1건 = 1행, 엑셀/통합 조회 기반) */
export interface OperationLogRecord {
  id: string;
  /** 운행일 YYYY-MM-DD */
  date: string;
  /** 기사 식별자 = assignments.driver_id = drivers.car_number (차량번호, 문자열) */
  driverId: string;
  /** 기사 이름 */
  driverName: string;
  /** 배차 항목 ID (assignments.id, UUID) */
  scheduleItemId: string;
  /** 노선명 */
  route: string;
  /** 출발 시각 "07:56" */
  time: string;
  /** DailyLog 실적 */
  startKm: number;
  endKm?: number;
  passengerCount?: number;
  createdAt: string;
}

/** 엑셀 다운로드용 1행 (주행거리 계산값 포함) */
export interface ExcelExportRow {
  날짜: string;
  기사명: string;
  차량번호: string;
  노선명: string;
  시간: string;
  출발km: number;
  도착km: number | "";
  주행거리: number | "";
  승객수: number | "";
}
