import React, { useEffect, useMemo, useState } from 'react';
import {
  WEATHER_CITY_PRESETS,
  WORLD_CLOCK_PRESETS,
  describeWeatherCode,
  fetchLiveWeather,
  formatTimeInZone,
  readCachedWeather,
} from '../lib/weather';
import { getCurrentSeasonInfo } from '../lib/holidays';

/**
 * Architectural editorial timepiece, live weather & season whisper
 * seamlessly embedded inside the GRN RUVANTA® Monthly Cover Plate.
 * Zero configuration controls here — all customization lives cleanly in Settings.
 */
export default function CoverTimeWeatherOverlay({
  locale = 'es',
  clockWeather,
  hemisphere = 'north',
}) {
  const isEn = locale === 'en';
  const [now, setNow] = useState(() => new Date());

  const city = clockWeather?.weatherCity || WEATHER_CITY_PRESETS[0];
  const tempUnit = clockWeather?.tempUnit === 'F' ? 'F' : 'C';
  const use24h = Boolean(clockWeather?.use24h);
  const selectedClockIds = clockWeather?.clocks || ['mx-cdmx', 'us-ny', 'es-mad'];

  const [weather, setWeather] = useState(() => readCachedWeather(city.name));

  // Smooth clock tick
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Silent background weather refresh with offline cache fallback
  useEffect(() => {
    let active = true;
    fetchLiveWeather({
      name: city.name,
      lat: city.lat,
      lon: city.lon,
      unit: tempUnit,
    })
      .then((fresh) => {
        if (active) setWeather(fresh);
      })
      .catch(() => {
        // Silently keep cached value if offline
      });
    return () => {
      active = false;
    };
  }, [city.name, city.lat, city.lon, tempUnit]);

  const localTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Mexico_City';
    } catch {
      return 'America/Mexico_City';
    }
  }, []);

  const activeClocks = useMemo(
    () =>
      selectedClockIds
        .map((id) => WORLD_CLOCK_PRESETS.find((p) => p.id === id))
        .filter(Boolean)
        .slice(0, 3),
    [selectedClockIds]
  );

  const season = useMemo(
    () => getCurrentSeasonInfo(now, hemisphere),
    [now.toDateString(), hemisphere]
  );

  const weatherDesc = weather
    ? describeWeatherCode(weather.weatherCode, locale)
    : null;

  return (
    <div className="flex flex-col items-start lg:items-end gap-3 select-none">
      {/* Primary Editorial Timepiece + Quiet Weather & Season */}
      <div className="rounded-2xl border border-white/15 bg-[#0B1E42]/50 backdrop-blur-md px-4 py-3 text-[#F6F4EC]">
        <div className="flex items-baseline justify-between lg:justify-end gap-4">
          <span className="font-serif text-[28px] sm:text-[32px] font-bold leading-none tracking-tight tabular-nums text-white">
            {formatTimeInZone(now, localTimeZone, use24h, false)}
          </span>

          <div className="flex items-center gap-2 text-xs text-white/85">
            {weather && weatherDesc && (
              <span
                className="inline-flex items-center gap-1 tabular-nums"
                title={`${city.name} · ${weatherDesc.label}`}
              >
                <span className="text-sm leading-none">{weatherDesc.icon}</span>
                <span className="font-medium">{weather.temp}°{weather.unit}</span>
              </span>
            )}
            {weather && weatherDesc && <span className="text-white/25">·</span>}
            <span className="inline-flex items-center gap-1 text-[11px] text-[#E5A93C] font-medium">
              <span>{season.emoji}</span>
              <span>{isEn ? season.seasonEn : season.seasonEs}</span>
            </span>
          </div>
        </div>

        {/* Quiet World Clocks Hairline Row */}
        {activeClocks.length > 0 && (
          <div className="mt-2.5 pt-2 border-t border-white/12 flex flex-wrap items-center lg:justify-end gap-x-4 gap-y-1">
            {activeClocks.map((clk) => (
              <div
                key={clk.id}
                title={isEn ? clk.labelEn : clk.labelEs}
                className="inline-flex items-baseline gap-1.5"
              >
                <span className="font-display text-[9px] font-bold uppercase tracking-[0.14em] text-white/55">
                  {clk.code || (isEn ? clk.labelEn : clk.labelEs)}
                </span>
                <span className="font-display text-[11px] font-bold tabular-nums text-white/90">
                  {formatTimeInZone(now, clk.tz, use24h, false)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
