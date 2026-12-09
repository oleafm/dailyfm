"use client";
import { useEffect, useState } from "react";
import { relativeDay } from "@/lib/prototype/seed";

/** Refresh date-derived UI without changing or resaving task records. */
export function useLocalToday() {
  const [today, setToday] = useState(() => relativeDay(0));
  useEffect(() => {
    const refresh = () => setToday(relativeDay(0));
    refresh();
    const interval = window.setInterval(refresh, 30_000);
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => { window.clearInterval(interval); window.removeEventListener("focus", refresh); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  return today;
}
