"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ProjectRecency, parseProjectRecency, projectSignatures } from "@/lib/prototype/project-recency";
import { PrototypeState } from "@/lib/prototype/types";

export function useProjectRecency(state: PrototypeState, accountId: string, ready: boolean) {
  const key = `dailyfm-project-recency-v1:${accountId}`;
  const [recency, setRecency] = useState<ProjectRecency>({});
  const [loaded, setLoaded] = useState(false);
  const previous = useRef<Record<string, string> | null>(null);
  useEffect(() => {
    try { setRecency(parseProjectRecency(localStorage.getItem(key))); } catch { setRecency({}); }
    setLoaded(true);
  }, [key]);
  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(key, JSON.stringify(recency)); } catch { /* Shortcuts still work in memory. */ }
  }, [key, loaded, recency]);
  useEffect(() => {
    if (!ready || !loaded) return;
    const next = projectSignatures(state), before = previous.current;
    previous.current = next;
    if (!before) return;
    const changed = Object.keys(next).filter(id => next[id] !== before[id]);
    if (!changed.length && !Object.keys(before).some(id => !(id in next))) return;
    const now = Date.now();
    setRecency(current => Object.fromEntries([
      ...Object.entries(current).filter(([id]) => Object.hasOwn(next, id)),
      ...changed.map(id => [id, now] as const),
    ]));
  }, [state, ready, loaded]);
  const recordOpen = useCallback((id: string) => {
    if (loaded) setRecency(current => ({ ...current, [id]: Date.now() }));
  }, [loaded]);
  return { recency, recordOpen };
}
