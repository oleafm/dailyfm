"use client";
import { useRef } from "react";
import { Area, Task } from "@/lib/prototype/types";
import { TimerPreferences } from "@/lib/prototype/timer-preferences";
import TimerCard from "./TimerCard";
import { Modal } from "./UI";

export default function TimerStartModal({ task, projectName, area, preferences, onChange, onStart, onClose, onPreviewSound }: {
  task?: Task;
  projectName?: string;
  area: Area;
  preferences: TimerPreferences;
  onChange: (preferences: TimerPreferences) => void;
  onStart: () => void;
  onClose: () => void;
  onPreviewSound: () => void;
}) {
  const clockRef = useRef<HTMLSpanElement>(null);
  return <Modal title={task?.title || projectName || "Start a focus session"} eyebrow={task ? projectName : undefined} className="timer-start-modal" onClose={onClose}>
    <TimerCard clockRef={clockRef} tasks={task ? [task] : []} projectName={projectName} area={area}
      timer={null} seconds={0} remainingSeconds={0}
      mode={preferences.mode} onModeChange={mode => onChange({ ...preferences, mode })}
      countdownMinutes={preferences.minutes} onMinutesChange={minutes => onChange({ ...preferences, minutes })}
      pomodoroSettings={preferences.pomodoro} onPomodoroChange={pomodoro => onChange({ ...preferences, pomodoro })}
      soundEnabled={preferences.sound} onSoundChange={sound => onChange({ ...preferences, sound })} onPreviewSound={onPreviewSound}
      onStart={onStart} onPause={() => {}} onStop={() => {}} />
  </Modal>;
}
