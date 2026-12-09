"use client";

/** 운영 세션과 분리된 브라우저 전용 데모 저장소. 같은 브라우저의 탭끼리만 동기화한다. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { getTodayKST } from "@/lib/date";
import { createDemoState, demoReducer, DEMO_STORAGE_KEY, parseDemoState, type DemoAction, type DemoState } from "@/lib/demo/model";

interface DemoContextValue {
  state: DemoState;
  dispatch: (action: DemoAction) => void;
  reset: () => void;
  message: string;
  notify: (message: string) => void;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<DemoState | null>(null);
  const [message, setMessage] = useState("");
  const stateRef = useRef<DemoState | null>(null);

  useEffect(() => {
    function load() {
      const date = getTodayKST();
      let restored: DemoState | null = stateRef.current?.date === date ? stateRef.current : null;
      try {
        const raw = localStorage.getItem(DEMO_STORAGE_KEY);
        if (raw !== null) restored = parseDemoState(raw, date);
      } catch { /* 저장 차단 시 메모리 상태를 유지 */ }
      const next = restored ?? createDemoState(date);
      stateRef.current = next;
      setState(next);
    }
    load();
    function sync(event: StorageEvent) {
      if (event.key === DEMO_STORAGE_KEY || event.key === null) load();
    }
    function onVisible() {
      if (document.visibilityState === "visible") load();
    }
    function checkDay() {
      if (stateRef.current?.date !== getTodayKST()) load();
    }
    const timer = setInterval(checkDay, 60000);
    window.addEventListener("storage", sync);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", sync);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  function commit(next: DemoState) {
    stateRef.current = next;
    setState(next);
    try { localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(next)); }
    catch { setMessage("브라우저 저장이 차단되어 현재 화면에서만 변경됩니다."); }
  }

  if (!state) return <p className="demo-loading" role="status">데모를 준비하고 있습니다.</p>;

  return (
    <DemoContext.Provider value={{
      state,
      dispatch: action => {
        const current = stateRef.current!;
        if (current.date !== getTodayKST()) {
          commit(createDemoState(getTodayKST()));
          setMessage("날짜가 바뀌어 오늘의 데모 데이터로 갱신했습니다. 다시 시도해 주세요.");
          return;
        }
        commit(demoReducer(current, action));
      },
      reset: () => { commit(createDemoState(getTodayKST())); setMessage("가상 데이터를 초기화했습니다."); },
      message,
      notify: setMessage,
    }}>{children}</DemoContext.Provider>
  );
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("DemoProvider is required");
  return value;
}
