"use client";
/**
 * 현재 날짜·시각 훅 — 1초 간격 KST 기반 갱신.
 * dateLabel(오늘 날짜), currentTime(시:분), currentTimeWithSeconds(시:분:초) 제공.
 */

import { useState, useEffect } from "react";
import { formatToday, formatTime, formatTimeWithSeconds } from "@/lib/date";

export function useToday() {
  const [dateLabel, setDateLabel] = useState(formatToday());
  const [currentTime, setCurrentTime] = useState(formatTime(new Date()));
  const [currentTimeWithSeconds, setCurrentTimeWithSeconds] = useState(
    formatTimeWithSeconds(new Date())
  );

  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setDateLabel(formatToday());
      setCurrentTime(formatTime(now));
      setCurrentTimeWithSeconds(formatTimeWithSeconds(now));
    };
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  return { dateLabel, currentTime, currentTimeWithSeconds };
}
