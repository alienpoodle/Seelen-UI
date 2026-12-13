import { z } from "zod";

export const citySchema = z.object({
  name: z.string(),
  admin1: z.string().optional(),
  country: z.string().optional(),
  latitude: z.number(),
  longitude: z.number(),
  timezone: z.string(),
});

export type City = z.infer<typeof citySchema>;

export function cityName(city: City) {
  return [...new Set([city.name, city.admin1, city.country].filter(Boolean))].join(", ");
}

async function request(endpoint: string, params: URLSearchParams, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(`${endpoint}?${params}`, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(15000)]),
  });
  if (!response.ok) throw new Error(`Open-Meteo: HTTP ${response.status}`);
  return response.json();
}

export async function searchCities(name: string, signal: AbortSignal) {
  const params = new URLSearchParams({ name, count: "5", language: new Intl.Locale(navigator.language).language });
  const data = await request("https://geocoding-api.open-meteo.com/v1/search", params, signal);
  return z.object({ results: citySchema.array().optional() }).parse(data).results ?? [];
}

const conditions = {
  clear: ["☀", [0, 1]],
  cloud: ["⛅", [2]],
  overcast: ["☁", [3]],
  fog: ["🌫", [45, 48]],
  drizzle: ["🌦", [51, 53, 55]],
  ice: ["🌨", [56, 57, 66, 67]],
  rain: ["🌧", [61, 63, 65, 80, 81, 82]],
  snow: ["❄", [71, 73, 75, 77, 85, 86]],
  storm: ["⛈", [95, 96, 99]],
} as const;

function condition(code: number) {
  for (const key of Object.keys(conditions) as (keyof typeof conditions)[]) {
    const [icon, codes] = conditions[key];
    if (codes.some((value) => value === code)) return { icon, key };
  }
  throw new Error(`Unknown weather code: ${code}`);
}

const dailySchema = z.object({
  time: z.iso.date().array().length(10),
  temperature_2m_max: z.number().array().length(10),
  temperature_2m_min: z.number().array().length(10),
  weather_code: z.number().array().length(10),
});

export async function getForecast(city: City, today: string, signal: AbortSignal) {
  const params = new URLSearchParams({
    latitude: String(city.latitude),
    longitude: String(city.longitude),
    timezone: city.timezone,
    daily: "temperature_2m_max,temperature_2m_min,weather_code",
    forecast_days: "10",
  });
  const data = await request("https://api.open-meteo.com/v1/forecast", params, signal);
  const { daily } = z.object({ daily: dailySchema }).parse(data);
  if (daily.time.some((date, i) => Date.parse(date) !== Date.parse(today) + i * 86400000)) {
    throw new Error("Unexpected forecast dates");
  }
  return daily.time.map((date, i) => ({
    date,
    high: daily.temperature_2m_max[i]!,
    low: daily.temperature_2m_min[i]!,
    ...condition(daily.weather_code[i]!),
  }));
}

export function monthGrid(month: Date, firstDay: number) {
  const year = month.getUTCFullYear();
  const index = month.getUTCMonth();
  const offset = (new Date(Date.UTC(year, index, 1)).getUTCDay() - firstDay + 7) % 7;
  return Array.from({ length: 42 }, (_, i) => new Date(Date.UTC(year, index, 1 + i - offset)));
}

export function weekGrid(date: Date, firstDay: number) {
  const offset = (date.getUTCDay() - firstDay + 7) % 7;
  return Array.from(
    { length: 7 },
    (_, i) => new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + i - offset)),
  );
}
