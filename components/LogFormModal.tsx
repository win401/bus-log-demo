"use client";

/**
 * 운행 실적 작성 모달 — 출발km/도착km/승객수 입력 폼.
 *
 * [C안 하이브리드 km 제안 로직]
 * - start_km 기본값: 기사의 가장 최근 end_km (lastEndKm).
 * - end_km 실시간 연동: start_km가 바뀔 때마다 (start_km + 가중평균 주행거리)로 자동 갱신.
 * - 기사가 end_km을 직접 수정하면 자동 갱신 중단 (수동 모드).
 * - start_km을 다시 수정하면 자동 갱신 재개.
 */

import { useEffect, useState, useRef, useCallback } from "react";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import type { DailyLog, ScheduleItem } from "@/types/bus";

interface LogFormModalProps {
  item: ScheduleItem | null;
  onClose: () => void;
  onSubmit: (log: DailyLog) => void;
  initialValues?: Partial<DailyLog> & {
    /** 가중 평균 주행거리 — end_km 자동 계산에 사용 */
    weightedDistance?: number;
  };
}

/** 문자열 → 정수 파싱. 빈 문자열·NaN → undefined. 소수점 버림. */
function safeParseInt(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return undefined;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0) return undefined;
  return Math.round(n);
}

export function LogFormModal({
  item,
  onClose,
  onSubmit,
  initialValues,
}: LogFormModalProps) {
  const weightedDistance = initialValues?.weightedDistance ?? null;

  /* ── Controlled 상태 ── */
  const [startKmStr, setStartKmStr] = useState("");
  const [endKmStr, setEndKmStr] = useState("");
  const [passengerStr, setPassengerStr] = useState("");
  const [endKmError, setEndKmError] = useState<string | null>(null);

  /**
   * end_km 자동 갱신 모드 추적.
   * true: start_km 변경 시 end_km 자동 계산.
   * false: 사용자가 end_km을 직접 수정한 상태 → 자동 갱신 중단.
   */
  const endKmAutoMode = useRef(true);

  /*
   * initialValues/weightedDistance는 부모(app/page.tsx)가 렌더될 때마다 새 객체 리터럴로
   * 내려오는 값이라 항상 참조가 바뀐다. 아래 초기화 effect의 deps에 그대로 넣으면
   * 모달이 열려있는 동안 부모가 재렌더링될 때마다(30초 알림 폴링 등) 초기화가 다시 실행되어
   * 기사가 입력 중인 startKm/endKm/passengerCount가 지워지는 버그가 있었다.
   * → 최신 값은 ref로만 추적하고, 실제 초기화는 "다른 노선을 열었을 때"(item?.id 변경)에만 실행한다.
   */
  const initialValuesRef = useRef(initialValues);
  const weightedDistanceRef = useRef(weightedDistance);
  useEffect(() => {
    initialValuesRef.current = initialValues;
    weightedDistanceRef.current = weightedDistance;
  });

  /* ── 모달이 새 노선으로 열릴 때만 초기값 설정 ── */
  useEffect(() => {
    if (!item) return;
    const initStart = initialValuesRef.current?.startKm;
    const initEnd = initialValuesRef.current?.endKm;
    const wd = weightedDistanceRef.current;

    setStartKmStr(initStart != null ? String(Math.round(initStart)) : "");
    setPassengerStr(
      initialValuesRef.current?.passengerCount != null
        ? String(initialValuesRef.current.passengerCount)
        : "",
    );
    setEndKmError(null);

    if (initEnd != null) {
      setEndKmStr(String(Math.round(initEnd)));
      endKmAutoMode.current = false;
    } else if (initStart != null && wd != null) {
      setEndKmStr(String(Math.round(initStart + wd)));
      endKmAutoMode.current = true;
    } else {
      setEndKmStr("");
      endKmAutoMode.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  /**
   * start_km 변경 핸들러.
   * 자동 모드일 때: end_km = 입력된 start_km + 가중평균 주행거리.
   */
  const handleStartKmChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    setStartKmStr(raw);
    setEndKmError(null);

    if (!endKmAutoMode.current || weightedDistance == null) return;
    const parsed = safeParseInt(raw);
    if (parsed == null) {
      setEndKmStr("");
      return;
    }
    setEndKmStr(String(Math.round(parsed + weightedDistance)));
  }, [weightedDistance]);

  /**
   * end_km 변경 핸들러.
   * 사용자 직접 입력 → 자동 모드 해제.
   */
  const handleEndKmChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    endKmAutoMode.current = false;
    setEndKmStr(e.target.value);
    setEndKmError(null);
  }, []);

  /* ── 제출 ── */
  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setEndKmError(null);

    const startKm = safeParseInt(startKmStr);
    if (startKm == null) return;

    const endKm = safeParseInt(endKmStr);
    const passengerCount = safeParseInt(passengerStr);

    if (endKm != null && endKm < startKm) {
      setEndKmError("키로수를 다시 확인해주세요. 도착 km는 출발 km보다 작을 수 없습니다.");
      return;
    }

    const cappedPassenger = passengerCount != null ? Math.min(passengerCount, 50) : undefined;
    const log: DailyLog = {
      startKm,
      ...(endKm != null && { endKm }),
      ...(cappedPassenger != null && { passengerCount: cappedPassenger }),
    };
    onSubmit(log);
    onClose();
  }

  /* ── 힌트 텍스트 생성 ── */
  const startHint = initialValues?.startKm != null
    ? "최근 종료 km 기준"
    : undefined;

  const endHint = weightedDistance != null
    ? `평균 주행거리: ${Math.round(weightedDistance).toLocaleString()}km`
    : "도착 후 입력";

  return (
    <Modal
      open={!!item}
      onClose={onClose}
      title={item ? `실적 작성 · ${item.route}` : ""}
    >
      <form onSubmit={handleSubmit} className="p-4 space-y-4">
        <Input
          name="startKm"
          label="출발 km"
          required
          hint={startHint}
          type="number"
          inputMode="decimal"
          step="1"
          min="0"
          value={startKmStr}
          onChange={handleStartKmChange}
          placeholder="0"
        />
        <Input
          name="endKm"
          label="도착 km"
          hint={endHint}
          type="number"
          inputMode="decimal"
          step="1"
          min="0"
          value={endKmStr}
          onChange={handleEndKmChange}
          error={endKmError}
          placeholder="나중에 입력"
        />
        <Input
          name="passengerCount"
          label="승객 수"
          hint="도착 후 입력, 최대 50명"
          type="number"
          inputMode="numeric"
          min="0"
          max="50"
          value={passengerStr}
          onChange={(e) => setPassengerStr(e.target.value)}
          placeholder="나중에 입력"
        />
        <div className="flex gap-3 pt-2">
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="flex-1"
            onClick={onClose}
          >
            취소
          </Button>
          <Button type="submit" size="lg" className="flex-1">
            저장
          </Button>
        </div>
      </form>
    </Modal>
  );
}
