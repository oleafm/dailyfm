"use client";

import { useEffect, useState } from "react";

function FlipDigit({ value }: { value: string }) {
  const [digits, setDigits] = useState({
    previous: value,
    current: value,
  });

  useEffect(() => {
    setDigits(previous =>
      previous.current === value
        ? previous
        : { previous: previous.current, current: value },
    );
  }, [value]);

  function half(
    digit: string,
    position: "top" | "bottom",
    extra = "",
  ) {
    return (
      <span className={"home-flip-half home-flip-" + position + " " + extra}>
        <span>{digit}</span>
      </span>
    );
  }

  return (
    <span className="home-flip-digit">
      {half(digits.current, "top")}
      {half(digits.current, "bottom")}

      {digits.previous !== digits.current && (
        <span className="home-flip-motion" key={digits.current}>
          {half(digits.previous, "bottom", "home-flip-old-bottom")}
          {half(digits.previous, "top", "home-flip-falling-top")}
          {half(digits.current, "bottom", "home-flip-falling-bottom")}
        </span>
      )}
    </span>
  );
}

export default function HomeFlipClock() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    function update() {
      const current = new Date();

      setNow(previous =>
        previous &&
        Math.floor(previous.getTime() / 60000) ===
          Math.floor(current.getTime() / 60000) &&
        previous.getTimezoneOffset() === current.getTimezoneOffset()
          ? previous
          : current,
      );
    }

    update();

    const interval = window.setInterval(update, 1000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);

    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const hours = now
    ? String(now.getHours() % 12 || 12).padStart(2, "0")
    : "--";

  const minutes = now
    ? String(now.getMinutes()).padStart(2, "0")
    : "--";

  const period = now ? (now.getHours() < 12 ? "AM" : "PM") : "--";

  const dateKey = now
    ? [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-")
    : undefined;

  const dateLabel = now
    ? now.toLocaleDateString("en-US", {
        weekday: "short",
        month: "short",
        day: "numeric",
        year: "numeric",
      })
    : "\u00a0";

  function pair(value: string, prefix: string) {
    return (
      <span className="home-flip-pair" aria-hidden="true">
        {value.split("").map((digit, index) => (
          <FlipDigit
            key={prefix + "-" + Boolean(now) + "-" + index}
            value={digit}
          />
        ))}
      </span>
    );
  }

  return (
    <div className="home-flip-clock">
      <div className="home-flip-period" aria-hidden="true">
        {period}
      </div>

      <time
        className="home-flip-time"
        dateTime={now?.toISOString()}
        aria-live="off"
      >
        <span className="home-flip-sr-only">
          {now
            ? now.toLocaleTimeString("en-US", {
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })
            : "Loading current time"}
        </span>

        {pair(hours, "hours")}
        <span className="home-flip-colon" aria-hidden="true">:</span>
        {pair(minutes, "minutes")}
      </time>

      <time className="home-flip-date" dateTime={dateKey}>
        {dateLabel}
      </time>
    </div>
  );
}
