/** 공개 데모 전용 가상 데이터와 상태 전이. 운영 DB·계정·알림에 접근하지 않는다. */
import type { DailyLog, ScheduleItem } from "../../types/bus";
import { computeAutoTransition } from "../driverStatus";
import type { DrivingStatus } from "../driverStatus";

export const DEMO_STORAGE_KEY = "dispatch_public_demo_v1";

export interface DemoDriver {
  id: string;
  name: string;
  vehicle: string;
  group: "fixed" | "tour";
  status: DrivingStatus;
  startKm: number | null;
  endKm: number | null;
}

export interface DemoAssignment extends ScheduleItem {
  driverId: string;
  date: string;
}

export interface DemoState {
  version: 1;
  date: string;
  drivers: DemoDriver[];
  assignments: DemoAssignment[];
}

export type DemoAction =
  | { type: "log"; id: string; log: DailyLog }
  | { type: "dispatch"; date: string }
  | { type: "start" | "complete"; driverId: string; km: number };

const names = ["김민수", "이서연", "박준호", "최지우", "정하늘", "윤도현"];

export function makeDemoPlan(driver: DemoDriver, date: string): DemoAssignment[] {
  const stops = driver.group === "fixed"
    ? ["새봄역 - 푸른산업단지", "푸른마을 - 새봄연구원", "새봄연구원 - 푸른마을", "푸른산업단지 - 새봄역"]
    : ["새봄역 - 호수공원", "호수공원 - 문화마을", "문화마을 - 새봄역"];
  const times = driver.group === "fixed" ? ["07:10", "08:20", "17:20", "18:30"] : ["09:00", "13:30", "17:00"];
  return stops.map((route, index) => ({
    id: `demo-${driver.id}-${date}-${index}`,
    driverId: driver.id,
    date,
    time: times[index],
    route,
    memo: index === 0 ? "출발 5분 전 승차 확인" : "지정 승강장 정차",
    status: "대기",
  }));
}

export function createDemoState(date: string): DemoState {
  const statuses: DrivingStatus[] = ["resting", "driving", "completed", "idle", "driving", "idle"];
  const drivers: DemoDriver[] = names.map((name, index) => ({
    id: `driver-${index + 1}`,
    name,
    vehicle: String(1001 + index),
    group: index < 4 ? "fixed" : "tour",
    status: statuses[index],
    startKm: statuses[index] === "idle" ? null : 24000 + index * 1000,
    endKm: statuses[index] === "completed" ? 26088 : null,
  }));
  const assignments = drivers.flatMap((driver, index) => {
    if (index === 5) return [];
    return makeDemoPlan(driver, date).map((item, routeIndex) => {
      const done = index === 2 || (index === 0 && routeIndex < 2) || (index === 1 && routeIndex === 0);
      const underway = (index === 1 && routeIndex === 1) || (index === 4 && routeIndex === 0);
      const startKm = 24000 + index * 1000 + routeIndex * 22;
      return {
        ...item,
        status: done ? "완료" as const : underway ? "운행중" as const : "대기" as const,
        ...(done ? { log: { startKm, endKm: startKm + 22, passengerCount: 18 + routeIndex * 3 } }
          : underway ? { log: { startKm } } : {}),
      };
    });
  });
  return { version: 1, date, drivers, assignments };
}

export function getDemoSchedule(state: DemoState, driverId: string, date = state.date): DemoAssignment[] {
  return state.assignments.filter(item => item.driverId === driverId && item.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));
}

export function validDemoLog(log: DailyLog): boolean {
  return Number.isInteger(log.startKm) && log.startKm >= 0 &&
    (log.endKm === undefined || (Number.isInteger(log.endKm) && log.endKm >= log.startKm)) &&
    (log.passengerCount === undefined || (Number.isInteger(log.passengerCount) && log.passengerCount >= 0 && log.passengerCount <= 50));
}

export function demoReducer(state: DemoState, action: DemoAction): DemoState {
  if (action.type === "dispatch") {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(action.date) || action.date < state.date) return state;
    const additions = state.drivers.filter(driver => driver.group === "fixed")
      .flatMap(driver => makeDemoPlan(driver, action.date))
      .filter(item => !state.assignments.some(existing => existing.id === item.id));
    return additions.length ? { ...state, assignments: [...state.assignments, ...additions] } : state;
  }
  if (action.type === "log") {
    const target = state.assignments.find(item => item.id === action.id && item.date === state.date);
    const driver = state.drivers.find(item => item.id === target?.driverId);
    if (!target || !driver || driver.status === "idle" || driver.status === "completed" || !validDemoLog(action.log)) return state;
    const assignments = state.assignments.map(item => item.id === action.id ? {
      ...item,
      log: { ...action.log },
      status: action.log.endKm !== undefined && action.log.passengerCount !== undefined ? "완료" as const : "운행중" as const,
    } : item);
    const schedule = assignments.filter(item => item.driverId === driver.id && item.date === state.date);
    return { ...state, assignments, drivers: state.drivers.map(item => item.id === driver.id
      ? { ...item, status: computeAutoTransition(schedule, item.status) } : item) };
  }
  const driver = state.drivers.find(item => item.id === action.driverId);
  if (!driver || !Number.isInteger(action.km) || action.km < 0) return state;
  const schedule = getDemoSchedule(state, driver.id);
  if (action.type === "start" && driver.status === "idle" && schedule.length > 0) {
    return { ...state, drivers: state.drivers.map(item => item.id === driver.id
      ? { ...item, status: "driving", startKm: action.km, endKm: null } : item) };
  }
  const minimumKm = Math.max(driver.startKm ?? 0, ...schedule.map(item => item.log?.endKm ?? item.log?.startKm ?? 0));
  if (action.type === "complete" && (driver.status === "driving" || driver.status === "resting") &&
    schedule.length > 0 && schedule.every(item => item.status === "완료") && action.km >= minimumKm) {
    return { ...state, drivers: state.drivers.map(item => item.id === driver.id
      ? { ...item, status: "completed", endKm: action.km } : item) };
  }
  return state;
}

/** 브라우저 저장값도 당일 날짜·고정 가상 ID·값의 형태를 검증한다. */
export function parseDemoState(raw: string | null, date: string): DemoState | null {
  if (!raw || raw.length > 200000) return null;
  try {
    const value = JSON.parse(raw) as DemoState;
    const seed = createDemoState(date);
    if (value.version !== 1 || value.date !== date || !Array.isArray(value.drivers) || value.drivers.length !== seed.drivers.length ||
      !Array.isArray(value.assignments) || value.assignments.length > 300) return null;
    const ids = new Set(seed.drivers.map(driver => driver.id));
    if (new Set(value.drivers.map(driver => driver.id)).size !== ids.size) return null;
    if (!value.drivers.every(driver => ids.has(driver.id) &&
      ["idle", "driving", "resting", "completed"].includes(driver.status) &&
      [driver.startKm, driver.endKm].every(km => km === null || (Number.isInteger(km) && km! >= 0)))) return null;
    if (new Set(value.assignments.map(item => item.id)).size !== value.assignments.length) return null;
    for (const item of value.assignments) {
      const driver = seed.drivers.find(driver => driver.id === item.driverId);
      if (!driver || !/^\d{4}-\d{2}-\d{2}$/.test(item.date)) return null;
      const expected = makeDemoPlan(driver, item.date).find(plan => plan.id === item.id);
      if (!expected || item.route !== expected.route || item.time !== expected.time || item.memo !== expected.memo ||
        !["대기", "운행중", "완료"].includes(item.status) || (item.log && !validDemoLog(item.log))) return null;
      if (item.status === "완료" && (item.log?.endKm === undefined || item.log.passengerCount === undefined)) return null;
    }
    // 이름·차량번호는 저장값 대신 고정된 가상 프로필로 복구한다.
    return {
      version: 1, date,
      drivers: seed.drivers.map(driver => {
        const saved = value.drivers.find(item => item.id === driver.id)!;
        return { ...driver, status: saved.status, startKm: saved.startKm, endKm: saved.endKm };
      }),
      assignments: value.assignments.map(item => ({
        id: item.id, driverId: item.driverId, date: item.date, time: item.time,
        route: item.route, memo: item.memo, status: item.status,
        ...(item.log ? { log: { startKm: item.log.startKm, endKm: item.log.endKm, passengerCount: item.log.passengerCount } } : {}),
      })),
    };
  } catch { return null; }
}
