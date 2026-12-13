import assert from "node:assert/strict";
import test from "node:test";
import { render } from "preact-render-to-string";
import { Calendar } from "./calendar.tsx";
import { type getForecast } from "./weather.ts";

const forecast: Awaited<ReturnType<typeof getForecast>> = [
  { date: "2026-12-13", high: 10, low: 0, icon: "☀", key: "clear" },
  { date: "2026-12-14", high: 5, low: -2, icon: "🌧", key: "rain" },
];

test("month view places forecast icons on matching dates only", () => {
  const html = render(
    <Calendar today="2026-12-13" forecast={forecast} fahrenheit={false} compact={false} setCompact={() => {}} />,
  );
  assert.match(html, /datetime="2026-12-13"[^>]*>13<\/time><span[^>]*aria-label="Clear"/);
  assert.match(html, /datetime="2026-12-14"[^>]*>14<\/time><span[^>]*aria-label="Rain"/);
  assert.match(html, /datetime="2026-12-15"[^>]*>15<\/time><\/div>/);
  assert.equal((html.match(/class="calendar-day/g) ?? []).length, 42);
});

test("week view renders seven dates with matching weather and converted temperatures", () => {
  const html = render(
    <Calendar today="2026-12-13" forecast={forecast} fahrenheit compact setCompact={() => {}} />,
  );
  assert.equal((html.match(/class="calendar-day/g) ?? []).length, 7);
  assert.match(
    html,
    /datetime="2026-12-13"[^>]*>13<\/time><span[^>]*aria-label="Clear"[^>]*>☀<\/span><span>50° \/ 32°/,
  );
  assert.match(html, /aria-label="Previous week"/);
  assert.match(html, />Month<\/button>/);
});
