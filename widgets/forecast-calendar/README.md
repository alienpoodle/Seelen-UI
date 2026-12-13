# Forecast Calendar

With Seelen UI running, run these commands from the repository root after the usual project setup:

```powershell
.\node_modules\.bin\esbuild.cmd widgets\forecast-calendar\index.tsx --bundle --format=esm --minify --outdir=widgets\forecast-calendar\dist
slu resource load widget "$PWD\widgets\forecast-calendar"
```

Enable **Forecast Calendar** in Widgets if needed. Drag the month heading to move it. Search for a city and select a
match. Click the city to change it or the temperature unit to switch between Celsius and Fahrenheit. The city and unit
are stored locally. Today and the ten forecast dates follow the selected city's time zone, independent of month
browsing.

The month calendar shows weather icons on dates covered by the forecast. Select **Week** for a compact seven-day view
with forecast highs and lows; use the arrows to browse weeks and **Month** to return to the full calendar and 10-day
forecast. Dates outside the 10-day forecast have no weather data.

City searches and forecast coordinates are sent to [Open-Meteo](https://open-meteo.com/). Forecasts refresh hourly and
at the start of a new day. No API key or device location permission is needed.

Run `.\node_modules\.bin\tsx.cmd --test widgets\forecast-calendar\*.test.ts*` to test without network access.
