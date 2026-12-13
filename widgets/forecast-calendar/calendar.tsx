import { getCurrentWindow } from "@tauri-apps/api/window";
import { useState } from "preact/hooks";
import t from "./i18n/en.json";
import { type getForecast, monthGrid, weekGrid } from "./weather.ts";

type ForecastDays = Awaited<ReturnType<typeof getForecast>>;

const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" });
const title = new Intl.DateTimeFormat(undefined, { month: "long", year: "numeric", timeZone: "UTC" });
const weekTitle = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeZone: "UTC" });
const locale = new Intl.Locale(navigator.language);
const week = locale as Intl.Locale & { getWeekInfo?(): { firstDay: number }; weekInfo?: { firstDay: number } };
const firstDay = week.getWeekInfo?.().firstDay ?? week.weekInfo?.firstDay ?? 0;

export function Calendar(
  { today, forecast, fahrenheit, compact, setCompact }: {
    today: string;
    forecast: ForecastDays;
    fahrenheit: boolean;
    compact: boolean;
    setCompact: (compact: boolean) => void;
  },
) {
  const [selected, setSelected] = useState<Date | null>(null);
  const month = selected ?? new Date(today);
  const days = compact ? weekGrid(month, firstDay) : monthGrid(month, firstDay);
  const weatherByDate = new Map(forecast.map((day) => [day.date, day]));
  const temperature = (c: number) => `${Math.round(fahrenheit ? c * 1.8 + 32 : c)}°`;

  function move(delta: number) {
    setSelected(
      compact
        ? new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), month.getUTCDate() + delta * 7))
        : new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + delta, 1)),
    );
  }

  return (
    <>
      <header>
        <strong
          onMouseDown={(event) => {
            if (event.button === 0) void getCurrentWindow().startDragging();
          }}
        >
          {compact ? weekTitle.formatRange(days[0]!, days[6]!) : title.format(month)}
        </strong>
        <button data-skin="default" aria-label={compact ? t.previousWeek : t.previous} onClick={() => move(-1)}>
          ‹
        </button>
        <button data-skin="default" onClick={() => setSelected(null)}>{t.today}</button>
        <button data-skin="default" aria-label={compact ? t.nextWeek : t.next} onClick={() => move(1)}>›</button>
        <button data-skin="default" onClick={() => setCompact(!compact)}>
          {compact ? t.monthView : t.weekView}
        </button>
      </header>
      <div class="month">
        {days.slice(0, 7).map((day) => <small key={day.getUTCDay()}>{weekday.format(day)}</small>)}
        {days.map((day) => {
          const date = day.toISOString().slice(0, 10);
          const weather = weatherByDate.get(date);
          return (
            <div
              key={date}
              class={`calendar-day${!compact && day.getUTCMonth() !== month.getUTCMonth() ? " outside" : ""}`}
            >
              <time
                dateTime={date}
                aria-label={fullDate.format(day)}
                aria-current={date === today ? "date" : undefined}
              >
                {day.getUTCDate()}
              </time>
              {weather && (
                <>
                  <span role="img" aria-label={t.conditions[weather.key]} title={t.conditions[weather.key]}>
                    {weather.icon}
                  </span>
                  {compact && <span>{temperature(weather.high)} / {temperature(weather.low)}</span>}
                </>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
