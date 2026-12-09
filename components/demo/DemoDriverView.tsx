"use client";

/** 기존 기사 헤더·노선 카드·실적 입력을 재사용하는 DB 없는 운행 데모. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Flag, Play, Sun, CheckCircle2 } from "lucide-react";
import { DriverHeader } from "@/components/DriverHeader";
import { ScheduleCard } from "@/components/ScheduleCard";
import { LogFormModal } from "@/components/LogFormModal";
import { GarageStatusCard } from "@/components/GarageStatusCard";
import { Modal } from "@/components/ui/Modal";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { formatDateLabel, getTomorrowKST } from "@/lib/date";
import { getDemoSchedule } from "@/lib/demo/model";
import type { ScheduleItem } from "@/types/bus";
import { useDemo } from "./DemoProvider";

export function DemoDriverView({ driverId }: { driverId: string }) {
  const router = useRouter();
  const { state, dispatch, notify } = useDemo();
  const [tab, setTab] = useState<"today" | "next" | "logs">("today");
  const [editing, setEditing] = useState<ScheduleItem | null>(null);
  const [operation, setOperation] = useState<"start" | "complete" | null>(null);
  const [km, setKm] = useState("");
  const [error, setError] = useState("");
  const driver = state.drivers.find(item => item.id === driverId);
  if (!driver) return <main className="demo-loading"><h1>기사를 찾을 수 없습니다.</h1><Link href="/demo">배차 현황으로 돌아가기</Link></main>;

  const schedule = getDemoSchedule(state, driver.id);
  const next = getDemoSchedule(state, driver.id, getTomorrowKST());
  const done = schedule.filter(item => item.status === "완료").length;
  const progress = schedule.length ? Math.round(done / schedule.length * 100) : 0;
  const lastKm = Math.max(driver.startKm ?? 24000, ...schedule.map(item => item.log?.endKm ?? item.log?.startKm ?? 0));
  const canComplete = schedule.length > 0 && done === schedule.length;
  const active = driver.status === "driving" || driver.status === "resting";

  function openOperation(type: "start" | "complete") {
    setError(""); setKm(String(type === "start" ? 24000 : lastKm)); setOperation(type);
  }

  return (
    <main className="demo-driver">
      <div className="demo-driver-back"><Link href="/demo"><ArrowLeft size={15} aria-hidden />배차 현황</Link><label>기사<select aria-label="가상 기사 선택" value={driver.id} onChange={e => { setEditing(null); setOperation(null); router.push(`/demo/driver?id=${encodeURIComponent(e.target.value)}`); }}>{state.drivers.map(item => <option key={item.id} value={item.id}>{item.name} · {item.vehicle}호</option>)}</select></label></div>
      <DriverHeader driverName={driver.name} vehicleId={driver.vehicle} driverStatus={driver.status} progressPercent={progress} />
      <div className="demo-driver-body">
        <div className="demo-weather"><Sun size={20} className="text-amber-500" aria-hidden /><span>맑음 · 7°C</span><small>날씨 예시</small></div>
        <div className="demo-driver-progress"><div><h1>오늘 운행 진행</h1><strong>{done} / {schedule.length} 완료</strong></div><progress max={100} value={progress} aria-label="오늘 운행 완료율" /><small>{formatDateLabel(state.date)}</small></div>
        {driver.status !== "idle" && <GarageStatusCard status={driver.status} garageStartKm={driver.startKm} garageEndKm={driver.endKm} />}
        {driver.status === "idle" && <Button fullWidth disabled={!schedule.length} icon={<Play size={16} />} onClick={() => openOperation("start")}>운행 시작</Button>}
        {active && <Button fullWidth disabled={!canComplete} icon={<Flag size={16} />} onClick={() => openOperation("complete")}>운행 완료</Button>}
        {active && !canComplete && <p className="demo-operation-hint">모든 노선의 도착 km와 승객 수를 입력하면 운행을 완료할 수 있습니다.</p>}
        {driver.status === "completed" && <p className="demo-complete-note"><CheckCircle2 size={17} aria-hidden />오늘 운행을 모두 마쳤습니다.</p>}
        <nav className="demo-driver-tabs" aria-label="기사 운행 조회">
          <button aria-pressed={tab === "today"} onClick={() => setTab("today")}>오늘의 운행</button>
          <button aria-pressed={tab === "next"} onClick={() => setTab("next")}>다음 운행</button>
          <button aria-pressed={tab === "logs"} onClick={() => setTab("logs")}>운행일지</button>
        </nav>
        {tab === "today" && <div className="demo-schedules">{schedule.map(item => <ScheduleCard key={item.id} item={item} readOnly={!active} onWrite={setEditing} />)}{!schedule.length && <p className="demo-empty">오늘 등록된 배차가 없습니다.</p>}</div>}
        {tab === "next" && <section><h2 className="demo-next-title">{formatDateLabel(getTomorrowKST())}</h2><div className="demo-schedules">{next.map(item => <ScheduleCard key={item.id} item={item} readOnly onWrite={() => {}} />)}{!next.length && <p className="demo-empty">다음 운행 배차가 없습니다.</p>}</div></section>}
        {tab === "logs" && <section><h2 className="demo-next-title">오늘의 운행일지</h2><ul className="demo-driver-logs">{schedule.filter(item => item.log).map(item => <li key={item.id}><strong>{item.time} · {item.route}</strong><dl><div><dt>출발</dt><dd>{item.log!.startKm.toLocaleString()} km</dd></div><div><dt>도착</dt><dd>{item.log!.endKm?.toLocaleString() ?? "미입력"}{item.log!.endKm !== undefined ? " km" : ""}</dd></div><div><dt>승객</dt><dd>{item.log!.passengerCount === undefined ? "미입력" : `${item.log!.passengerCount}명`}</dd></div></dl></li>)}</ul>{!schedule.some(item => item.log) && <p className="demo-empty">작성된 운행 실적이 없습니다.</p>}</section>}
      </div>
      <LogFormModal item={editing} onClose={() => setEditing(null)} initialValues={editing?.log ?? { startKm: lastKm }} onSubmit={log => {
        if (editing) { dispatch({ type: "log", id: editing.id, log }); notify("가상 운행 실적을 저장했습니다."); }
      }} />
      <Modal open={operation !== null} onClose={() => setOperation(null)} title={operation === "start" ? "차고지 출발" : "차고지 복귀"} maxWidth="sm">
        <form className="p-4 space-y-4" onSubmit={e => {
          e.preventDefault();
          const value = Number(km);
          if (!km.trim() || !Number.isInteger(value) || value < 0) { setError("0 이상의 정수 km를 입력해 주세요."); return; }
          if (operation === "complete" && value < lastKm) { setError(`최근 기록 ${lastKm.toLocaleString()} km 이상을 입력해 주세요.`); return; }
          if (operation) { dispatch({ type: operation, driverId: driver.id, km: value }); notify(operation === "start" ? "가상 운행을 시작했습니다." : "오늘의 가상 운행을 완료했습니다."); setOperation(null); }
        }}>
          <Input name="garageKm" label={operation === "start" ? "차고지 출발 km" : "차고지 도착 km"} type="number" min="0" step="1" required value={km} onChange={e => { setKm(e.target.value); setError(""); }} error={error} />
          <div className="demo-actions"><Button type="button" variant="secondary" onClick={() => setOperation(null)}>취소</Button><Button type="submit" icon={operation === "start" ? <Play size={16} /> : <Flag size={16} />}>{operation === "start" ? "운행 시작" : "운행 완료"}</Button></div>
        </form>
      </Modal>
    </main>
  );
}
