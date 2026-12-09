"use client";

/** 가상 기사 목록·배차 미리보기·일괄 배차·운행 실적 내보내기. */
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Check, Download, Search, Send, Bus, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { DriverAvatar } from "@/components/DriverAvatar";
import { formatDateLabel, getTomorrowKST } from "@/lib/date";
import { getDrivingStatusLabel, type DrivingStatus } from "@/lib/driverStatus";
import { getDemoSchedule, makeDemoPlan } from "@/lib/demo/model";
import type { ExcelExportRow } from "@/types/bus";
import { useDemo } from "./DemoProvider";

export function StatusBadge({ status }: { status: DrivingStatus }) {
  return <span className={`demo-badge demo-status-${status}`}><span aria-hidden />{getDrivingStatusLabel(status)}</span>;
}

export function DemoAdmin() {
  const { state, dispatch, notify } = useDemo();
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [tab, setTab] = useState<"assignments" | "logs">("assignments");
  const [selectedId, setSelectedId] = useState("driver-1");
  const [sendOpen, setSendOpen] = useState(false);
  const [selectedDate, setDate] = useState(state.date);
  const date = selectedDate < state.date ? state.date : selectedDate;
  const [exporting, setExporting] = useState(false);
  const selected = state.drivers.find(driver => driver.id === selectedId)!;
  const schedule = getDemoSchedule(state, selected.id, date);
  const filtered = state.drivers.filter(driver => (group === "all" || driver.group === group) &&
    `${driver.name} ${driver.vehicle}`.includes(search.trim()));
  const dated = state.assignments.filter(item => item.date === date);
  const today = state.assignments.filter(item => item.date === state.date);
  const done = today.filter(item => item.status === "완료").length;
  const logRows = dated.filter(item => item.log && filtered.some(driver => driver.id === item.driverId));
  const fixedDrivers = state.drivers.filter(driver => driver.group === "fixed");
  const proposed = fixedDrivers.flatMap(driver => makeDemoPlan(driver, date));
  const added = proposed.filter(item => !state.assignments.some(existing => existing.id === item.id)).length;

  async function exportLogs() {
    setExporting(true);
    try {
      const rows: ExcelExportRow[] = logRows.map(item => {
        const driver = state.drivers.find(driver => driver.id === item.driverId)!;
        return { 날짜: item.date, 기사명: driver.name, 차량번호: driver.vehicle, 노선명: item.route,
          시간: item.time, 출발km: item.log!.startKm, 도착km: item.log!.endKm ?? "",
          주행거리: item.log!.endKm === undefined ? "" : item.log!.endKm - item.log!.startKm,
          승객수: item.log!.passengerCount ?? "" };
      });
      const { downloadOperationLogsExcel } = await import("@/lib/exportExcel");
      await downloadOperationLogsExcel(rows, `데모_운행일지_${date}.xlsx`);
      notify("가상 운행일지를 다운로드했습니다.");
    } catch { notify("내보내기에 실패했습니다. 다시 시도해 주세요."); }
    finally { setExporting(false); }
  }

  return (
    <main className="demo-admin">
      <div className="demo-page-heading"><div><p className="demo-eyebrow">운영 현황</p><h1>배차 현황</h1><p className="demo-muted">{formatDateLabel(state.date)} · 새봄 모빌리티</p></div>
        <div className="demo-actions"><Button variant="secondary" icon={<Download size={16} />} disabled={!logRows.length || exporting} loading={exporting} onClick={exportLogs}>실적 내보내기</Button>
          <Button icon={<Send size={16} />} onClick={() => setSendOpen(true)}>일괄 배차</Button></div>
      </div>
      <dl className="demo-metrics">
        <div><dt>전체 기사</dt><dd>{state.drivers.length}<small>명</small></dd></div>
        <div><dt>운행 중</dt><dd className="demo-green">{state.drivers.filter(driver => driver.status === "driving").length}<small>명</small></dd></div>
        <div><dt>오늘 배차</dt><dd>{today.length}<small>건</small></dd></div>
        <div><dt>노선 운행 완료</dt><dd>{done}<small>/ {today.length}건</small></dd></div>
      </dl>
      <div className="demo-tabs" role="tablist" aria-label="관리자 조회 항목">
        <button role="tab" aria-selected={tab === "assignments"} aria-controls="demo-admin-panel" id="tab-assignments" onClick={() => setTab("assignments")}>기사별 배차</button>
        <button role="tab" aria-selected={tab === "logs"} aria-controls="demo-admin-panel" id="tab-logs" onClick={() => setTab("logs")}>운행 실적</button>
      </div>
      <div className="demo-filters">
        <label className="demo-search"><Search size={17} aria-hidden /><input aria-label="기사명 또는 차량번호 검색" value={search} onChange={e => setSearch(e.target.value)} placeholder="기사명, 차량번호 검색" /></label>
        <label className="demo-field-label">구분<select aria-label="기사 구분" value={group} onChange={e => setGroup(e.target.value)}><option value="all">전체</option><option value="fixed">고정 노선</option><option value="tour">관광팀</option></select></label>
        <label className="demo-field-label">배차일<select aria-label="배차일" value={date} onChange={e => setDate(e.target.value)}><option value={state.date}>오늘 · {formatDateLabel(state.date)}</option><option value={getTomorrowKST()}>내일 · {formatDateLabel(getTomorrowKST())}</option></select></label>
      </div>
      <div role="tabpanel" id="demo-admin-panel" aria-labelledby={`tab-${tab}`}>
      {tab === "assignments" ? <div className="demo-admin-grid">
        <div className="demo-table-scroll"><table className="demo-table"><caption className="sr-only">기사별 {date} 배차 현황</caption>
          <thead><tr><th scope="col">기사 / 차량</th><th scope="col">구분</th><th scope="col">오늘 상태</th><th scope="col">노선 완료</th><th scope="col">첫 배차</th><th scope="col"><span className="sr-only">상세</span></th></tr></thead>
          <tbody>{filtered.map(driver => {
            const items = getDemoSchedule(state, driver.id, date);
            const count = items.filter(item => item.status === "완료").length;
            return <tr key={driver.id} data-selected={driver.id === selectedId}>
              <td><button className="demo-driver-select" aria-label={`${driver.name} 배차 보기`} aria-pressed={driver.id === selectedId} onClick={() => setSelectedId(driver.id)}><DriverAvatar size={36} /><span><strong>{driver.name}</strong><small>{driver.vehicle}호</small></span></button></td>
              <td>{driver.group === "fixed" ? "고정 노선" : "관광팀"}</td><td><StatusBadge status={driver.status} /></td>
              <td><span className="demo-count">{count} / {items.length}</span><progress aria-label={`${driver.name} 노선 완료`} max={Math.max(1, items.length)} value={count} /></td>
              <td className="demo-numeric">{items[0]?.time ?? "미배차"}</td><td><button className="demo-icon" title={`${driver.name} 배차 보기`} aria-label={`${driver.name} 상세 보기`} onClick={() => setSelectedId(driver.id)}><ChevronRight size={17} /></button></td>
            </tr>;
          })}</tbody>
        </table>{!filtered.length && <p className="demo-empty">검색 결과가 없습니다.</p>}<p className="demo-table-footer">가상 기사 {filtered.length}명</p></div>
        <aside className="demo-detail" aria-label="선택한 기사 배차">
          <div className="demo-detail-heading"><DriverAvatar size={44} /><div><h2>{selected.name}</h2><p className="demo-muted">{selected.vehicle}호 · {formatDateLabel(date)}</p></div><StatusBadge status={selected.status} /></div>
          <Link href={`/demo/driver?id=${selected.id}`} className="demo-driver-link">기사 화면 열기<ArrowUpRight size={16} aria-hidden /></Link>
          <ol className="demo-route-list">{schedule.map(item => <li key={item.id}><span className={`demo-route-dot ${item.status === "완료" ? "is-done" : ""}`}>{item.status === "완료" ? <Check size={12} /> : <Bus size={12} />}</span><div><div className="demo-route-meta"><time>{item.time}</time><span>{item.status}</span></div><p>{item.route}</p><small>{item.memo}</small></div></li>)}</ol>
          {!schedule.length && <p className="demo-empty">이 날짜에 등록된 배차가 없습니다.</p>}
        </aside>
      </div> : <div className="demo-table-scroll"><table className="demo-table"><caption className="sr-only">{date} 가상 운행 실적</caption><thead><tr><th>기사</th><th>시간 / 노선</th><th>출발 km</th><th>도착 km</th><th>승객</th><th>상태</th></tr></thead><tbody>{logRows.map(item => <tr key={item.id}><td>{state.drivers.find(driver => driver.id === item.driverId)!.name}</td><td><small>{item.time}</small><br />{item.route}</td><td>{item.log!.startKm.toLocaleString()}</td><td>{item.log!.endKm?.toLocaleString() ?? "미입력"}</td><td>{item.log!.passengerCount === undefined ? "미입력" : `${item.log!.passengerCount}명`}</td><td>{item.status}</td></tr>)}</tbody></table>{!logRows.length && <p className="demo-empty">조회 조건에 맞는 운행 실적이 없습니다.</p>}</div>}
      </div>
      <Modal open={sendOpen} onClose={() => setSendOpen(false)} title="고정 노선 일괄 배차" maxWidth="lg">
        <div className="p-4 space-y-4"><p><strong>{formatDateLabel(date)}</strong> · 고정 노선 {fixedDrivers.length}명</p><ul className="demo-send-list">{fixedDrivers.map(driver => <li key={driver.id}><span>{driver.name} · {driver.vehicle}호</span><span>{makeDemoPlan(driver, date).filter(item => !state.assignments.some(existing => existing.id === item.id)).length}건 추가</span></li>)}</ul>
          <p className="demo-muted">신규 {added}건 · 기존 배차 {proposed.length - added}건 제외</p>
          <div className="demo-actions"><Button variant="secondary" onClick={() => setSendOpen(false)}>취소</Button><Button disabled={added === 0} icon={<Send size={16} />} onClick={() => { dispatch({ type: "dispatch", date }); notify(`가상 배차 ${added}건을 추가했습니다. 실제 알림은 발송하지 않습니다.`); setSendOpen(false); }}>배차 확정</Button></div>
        </div>
      </Modal>
    </main>
  );
}
