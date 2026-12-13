import { Widget } from "@seelen-ui/lib";
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import t from "./i18n/en.json";
import { Calendar } from "./calendar.tsx";
import { type City, cityName, citySchema, getForecast, searchCities } from "./weather.ts";
import "./style.css";

const storageKey = "@local/forecast-calendar";
const weekday = new Intl.DateTimeFormat(undefined, { weekday: "short", timeZone: "UTC" });

function savedCity() {
  const stored = localStorage.getItem(storageKey);
  if (!stored) return null;
  try {
    return citySchema.parse(JSON.parse(stored));
  } catch (error) {
    console.error("Invalid saved city", error);
    return null;
  }
}

type ForecastDays = Awaited<ReturnType<typeof getForecast>>;

function CitySearch({ choose, cancel }: { choose: (city: City) => void; cancel?: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<City[]>([]);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    setStatus(t.loading);
    searchCities(query, controller.signal).then((cities) => {
      if (controller.signal.aborted) return;
      setResults(cities);
      setStatus(cities.length ? "" : t.empty);
    }).catch((error) => {
      if (controller.signal.aborted) return;
      console.error(error);
      setStatus(t.searchError);
      setQuery("");
    });
    return () => controller.abort();
  }, [query]);

  return (
    <section>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          const name = String(new FormData(event.currentTarget).get("city")).trim();
          if (name !== query) {
            setResults([]);
            setQuery(name);
          }
        }}
      >
        <input
          type="search"
          data-skin="default"
          name="city"
          placeholder={t.city}
          aria-label={t.city}
          required
          pattern=".*\S.*"
        />
        <button data-skin="solid">{t.search}</button>
        {cancel && <button type="button" data-skin="default" onClick={cancel}>{t.cancel}</button>}
      </form>
      {status && <span role="status">{status}</span>}
      {results.map((city) => (
        <button key={`${city.latitude},${city.longitude}`} data-skin="default" onClick={() => choose(city)}>
          {cityName(city)}
        </button>
      ))}
    </section>
  );
}

function App() {
  const [city, setCity] = useState(savedCity);
  const [editing, setEditing] = useState(!city);
  const [now, setNow] = useState(Date.now);
  const [compact, setCompact] = useState(false);
  const [result, setResult] = useState<{ city: City; today: string; days: ForecastDays } | null>(null);
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [fahrenheit, setFahrenheit] = useState(localStorage.getItem(`${storageKey}:unit`) === "F");
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: city?.timezone }).format(now);
  const days = result?.city === city && result.today === today ? result.days : [];
  const refresh = () => setRevision((n) => n + 1);
  const temperature = (c: number) => `${Math.round(fahrenheit ? c * 1.8 + 32 : c)}°`;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const timer = setInterval(refresh, 3600000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!city) return;
    const controller = new AbortController();
    setFailed(false);
    getForecast(city, today, controller.signal).then((forecast) => {
      if (!controller.signal.aborted) setResult({ city, today, days: forecast });
    }).catch((error) => {
      if (controller.signal.aborted) return;
      console.error(error);
      setFailed(true);
    });
    return () => controller.abort();
  }, [city, today, revision]);

  return (
    <>
      <Calendar today={today} forecast={days} compact={compact} setCompact={setCompact} />
      {editing || !city
        ? (
          <CitySearch
            cancel={city ? () => setEditing(false) : undefined}
            choose={(choice) => {
              localStorage.setItem(storageKey, JSON.stringify(choice));
              setCity(choice);
              setEditing(false);
              setNow(Date.now());
            }}
          />
        )
        : (
          <>
            <button data-skin="default" title={t.change} onClick={() => setEditing(true)}>{cityName(city)}</button>
            {(!compact || failed || !days.length) && (
              <section>
                {!compact && (
                  <header>
                    <strong>{t.forecast}</strong>
                    <button
                      data-skin="default"
                      aria-label={t.units}
                      onClick={() => {
                        localStorage.setItem(`${storageKey}:unit`, fahrenheit ? "C" : "F");
                        setFahrenheit(!fahrenheit);
                      }}
                    >
                      {fahrenheit ? "°F" : "°C"}
                    </button>
                  </header>
                )}
                {failed && (
                  <div role="alert">
                    {t.forecastError} <button data-skin="default" onClick={refresh}>{t.retry}</button>
                  </div>
                )}
                {days.length
                  ? !compact && (
                    <div class="forecast">
                      {days.map((day) => (
                        <article key={day.date}>
                          <time dateTime={day.date}>
                            {weekday.format(new Date(day.date))} {Number(day.date.slice(-2))}
                          </time>
                          <span role="img" aria-label={t.conditions[day.key]} title={t.conditions[day.key]}>
                            {day.icon}
                          </span>
                          <div>
                            {temperature(day.high)} <small>{temperature(day.low)}</small>
                          </div>
                        </article>
                      ))}
                    </div>
                  )
                  : !failed && <span role="status">{t.loading}</span>}
              </section>
            )}
          </>
        )}
      <small>{t.source}</small>
    </>
  );
}

const root = document.getElementById("forecast-calendar")!;
const widget = Widget.getCurrent();
await widget.init({ autoSizeByContent: root });
render(<App />, root);
await widget.ready();
