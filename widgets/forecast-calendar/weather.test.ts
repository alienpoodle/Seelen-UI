import assert from "node:assert/strict";
import test from "node:test";
import { getForecast, monthGrid, weekGrid } from "./weather.ts";

test("calendar aligns leap day and adjacent months to the local week start", () => {
  const days = monthGrid(new Date("2024-02-29"), 1);
  assert.equal(days[0]?.toISOString().slice(0, 10), "2024-01-29");
  assert.equal(days[31]?.toISOString().slice(0, 10), "2024-02-29");
  assert.equal(days[32]?.toISOString().slice(0, 10), "2024-03-01");
});

test("compact week respects locale week start across a year boundary", () => {
  const date = new Date("2025-01-01");
  assert.deepEqual(weekGrid(date, 1).map((day) => day.toISOString().slice(0, 10)), [
    "2024-12-30",
    "2024-12-31",
    "2025-01-01",
    "2025-01-02",
    "2025-01-03",
    "2025-01-04",
    "2025-01-05",
  ]);
  assert.equal(weekGrid(date, 0)[0]?.toISOString().slice(0, 10), "2024-12-29");
});

test("forecast covers ten city-local dates across New Year and rejects partial data", async (context) => {
  const city = { name: "Tokyo", latitude: 35.68, longitude: 139.69, timezone: "Asia/Tokyo" };
  const daily = {
    time: Array.from({ length: 10 }, (_, i) => new Date(Date.UTC(2026, 11, 30 + i)).toISOString().slice(0, 10)),
    temperature_2m_max: Array(10).fill(8),
    temperature_2m_min: Array(10).fill(-1),
    weather_code: [0, 1, 2, 3, 45, 51, 71, 80, 85, 95],
  };
  context.mock.method(globalThis, "fetch", (url: string) => {
    const params = new URL(url).searchParams;
    assert.equal(params.get("forecast_days"), "10");
    assert.equal(params.get("timezone"), city.timezone);
    return Promise.resolve(Response.json({ daily }));
  });
  const load = () => getForecast(city, "2026-12-30", new AbortController().signal);
  const days = await load();
  assert.equal(days.length, 10);
  assert.equal(days[9]?.date, "2027-01-08");
  assert.equal(days[9]?.key, "storm");
  daily.temperature_2m_min.pop();
  await assert.rejects(load(), { name: "ZodError" });
});
