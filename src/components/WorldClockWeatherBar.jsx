import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Globe,
  RefreshCw,
  MapPin,
  Search,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  WEATHER_CITY_PRESETS,
  WORLD_CLOCK_PRESETS,
  describeWeatherCode,
  fetchLiveWeather,
  formatTimeInZone,
  getShortTimezoneName,
  readCachedWeather,
  searchCityCoordinates,
} from '../lib/weather';
import { getCurrentSeasonInfo } from '../lib/holidays';

/**
 * Compact Editorial Ambient Bar showing:
 * - Local live clock + automatic timezone
 * - Customizable World Clocks
 * - Live Weather (keyless Open-Meteo with offline cache fallback)
 * - Current Astronomical Season + countdown to next solstice/equinox
 */
export default function WorldClockWeatherBar({
  locale = 'es',
  clockWeather,
  hemisphere = 'north',
  onUpdateClockWeather,
}) {
  const isEn = locale === 'en';
  const [now, setNow] = useState(() => new Date());
  const [expanded, setExpanded] = useState(false);

  const city = clockWeather?.weatherCity || WEATHER_CITY_PRESETS[0];
  const tempUnit = clockWeather?.tempUnit === 'F' ? 'F' : 'C';
  const use24h = Boolean(clockWeather?.use24h);
  const selectedClockIds = clockWeather?.clocks || ['mx-cdmx', 'us-ny', 'es-mad'];

  const [weather, setWeather] = useState(() => readCachedWeather(city.name));
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [cityQuery, setCityQuery] = useState('');
  const [cityStatus, setCityStatus] = useState('');

  // Live 1-second clock tick
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Fetch live weather when city or unit changes
  useEffect(() => {
    let active = true;
    const load = async () => {
      setWeatherLoading(true);
      try {
        const fresh = await fetchLiveWeather({
          name: city.name,
          lat: city.lat,
          lon: city.lon,
          unit: tempUnit,
        });
        if (active) setWeather(fresh);
      } catch {
        // Keep cached weather silently if offline
      } finally {
        if (active) setWeatherLoading(false);
      }
    };
    load();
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

  const localTzShort = useMemo(() => getShortTimezoneName(localTimeZone), [localTimeZone]);

  const season = useMemo(
    () => getCurrentSeasonInfo(now, hemisphere),
    [now.toDateString(), hemisphere]
  );

  const activeClocks = useMemo(
    () =>
      selectedClockIds
        .map((id) => WORLD_CLOCK_PRESETS.find((p) => p.id === id))
        .filter(Boolean),
    [selectedClockIds]
  );

  const weatherDesc = weather
    ? describeWeatherCode(weather.weatherCode, locale)
    : { label: isEn ? 'Local weather' : 'Clima local', icon: '🌤️' };

  const handleToggleClock = (id) => {
    const exists = selectedClockIds.includes(id);
    const next = exists
      ? selectedClockIds.filter((c) => c !== id)
      : [...selectedClockIds, id].slice(0, 5);
    onUpdateClockWeather({ clocks: next });
  };

  const handleSearchCity = async (e) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setCityStatus(isEn ? 'Searching...' : 'Buscando...');
    try {
      const found = await searchCityCoordinates(cityQuery);
      if (found) {
        onUpdateClockWeather({ weatherCity: found });
        setCityQuery('');
        setCityStatus('');
      } else {
        setCityStatus(isEn ? 'City not found' : 'Ciudad no encontrada');
      }
    } catch {
      setCityStatus(isEn ? 'Offline — pick a preset' : 'Sin conexión — elige una ciudad');
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setCityStatus(isEn ? 'Locating...' : 'Ubicando...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onUpdateClockWeather({
          weatherCity: {
            name: isEn ? 'My Location' : 'Mi ubicación',
            lat: Number(pos.coords.latitude.toFixed(4)),
            lon: Number(pos.coords.longitude.toFixed(4)),
            country: '',
          },
        });
        setCityStatus('');
      },
      () => setCityStatus(isEn ? 'Location permission denied' : 'Permiso de ubicación denegado')
    );
  };

  const handleManualRefresh = async () => {
    setWeatherLoading(true);
    try {
      const fresh = await fetchLiveWeather({
        name: city.name,
        lat: city.lat,
        lon: city.lon,
        unit: tempUnit,
      });
      setWeather(fresh);
    } catch {
      // Keep last known reading
    } finally {
      setWeatherLoading(false);
    }
  };

  return (
    <div className="mb-5 rounded-2xl border border-black/[0.08] bg-white/90 backdrop-blur-sm shadow-card overflow-hidden">
      {/* Compact Always-Visible Top Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5">
        {/* Local Clock + Timezone */}
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#0B1E42] text-[#E5A93C]">
            <Clock className="h-4 w-4" />
          </span>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="font-display text-sm sm:text-base font-bold tabular-nums text-[#0B1E42]">
                {formatTimeInZone(now, localTimeZone, use24h, true)}
              </span>
              <span className="rounded bg-[#F6F4EC] px-1.5 py-0.5 font-display text-[9px] font-bold uppercase text-ink-muted">
                {localTzShort}
              </span>
            </div>
            <p className="text-[10px] text-ink-subtle truncate max-w-[170px]">
              {localTimeZone.replace(/_/g, ' ')}
            </p>
          </div>
        </div>

        {/* World Clocks Strip (desktop/tablet) */}
        <div className="hidden md:flex items-center gap-3 border-x border-black/[0.07] px-4">
          {activeClocks.slice(0, 3).map((clk) => (
            <div key={clk.id} className="text-left">
              <p className="text-[9.5px] font-display font-bold uppercase tracking-wider text-ink-subtle">
                {clk.flag} {isEn ? clk.labelEn : clk.labelEs}
              </p>
              <p className="font-display text-xs font-bold tabular-nums text-[#0B1E42]">
                {formatTimeInZone(now, clk.tz, use24h, false)}
              </p>
            </div>
          ))}
        </div>

        {/* Live Weather + Current Astronomical Season */}
        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          {/* Weather Pill */}
          <div className="inline-flex items-center gap-2 rounded-xl border border-black/[0.07] bg-[#FAF9F4] px-3 py-1.5">
            <span className="text-base leading-none">{weatherDesc.icon}</span>
            <div className="leading-tight">
              <div className="flex items-baseline gap-1">
                <span className="font-display text-xs font-bold tabular-nums text-[#0B1E42]">
                  {weather ? `${weather.temp}°${weather.unit}` : `--°${tempUnit}`}
                </span>
                <span className="text-[10px] text-ink-subtle truncate max-w-[96px]">
                  {city.name}
                </span>
              </div>
              <p className="text-[9.5px] text-ink-muted">
                {weatherDesc.label}
                {weather ? ` · ${weather.low}°/${weather.high}°` : ''}
              </p>
            </div>
          </div>

          {/* Season Pill */}
          <div
            className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-[#E5A93C]/35 bg-[#FFFBF2] px-3 py-1.5"
            title={
              isEn
                ? `${season.daysUntilNext} days until ${season.nextNameEn}`
                : `${season.daysUntilNext} días para ${season.nextNameEs}`
            }
          >
            <span className="text-sm leading-none">{season.emoji}</span>
            <div className="leading-tight">
              <p className="font-display text-[10px] font-bold uppercase tracking-wider text-[#0B1E42]">
                {isEn ? season.seasonEn : season.seasonEs}
              </p>
              <p className="text-[9.5px] text-[#8A5A10] tabular-nums">
                {season.daysUntilNext}d → {isEn ? season.nextNameEn : season.nextNameEs}
              </p>
            </div>
          </div>

          {/* Expand / Configure Button */}
          <button
            type="button"
            onClick={() => setExpanded((e) => !e)}
            className="inline-flex h-8 items-center gap-1 rounded-xl border border-black/10 bg-[#FAF9F4] px-2.5 text-[11px] font-medium text-[#0B1E42] hover:border-[#1554D6] hover:text-[#1554D6] transition"
            aria-expanded={expanded}
            title={isEn ? 'World clocks & weather settings' : 'Configurar relojes y clima'}
          >
            <Globe className="h-3.5 w-3.5" />
            {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        </div>
      </div>

      {/* Expandable World Clocks, Weather & Season Studio Drawer */}
      {expanded && (
        <div className="border-t border-black/[0.07] bg-[#FAF9F4]/85 px-4 py-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* World Clocks Manager */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
                ✦ {isEn ? 'World Clocks & Timezones' : 'Relojes Mundiales y Zonas Horarias'}
              </span>
              <button
                type="button"
                onClick={() => onUpdateClockWeather({ use24h: !use24h })}
                className="rounded-lg border border-black/12 bg-white px-2 py-0.5 font-display text-[10px] font-bold text-[#0B1E42] hover:border-[#1554D6]"
              >
                {use24h ? '24h' : '12h AM/PM'}
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {activeClocks.map((clk) => (
                <div
                  key={clk.id}
                  className="rounded-xl border border-black/[0.08] bg-white px-3 py-2"
                >
                  <p className="text-[10px] font-medium text-ink-muted truncate">
                    {clk.flag} {isEn ? clk.labelEn : clk.labelEs}
                  </p>
                  <p className="mt-0.5 font-display text-sm font-bold tabular-nums text-[#0B1E42]">
                    {formatTimeInZone(now, clk.tz, use24h, false)}
                  </p>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              {WORLD_CLOCK_PRESETS.map((preset) => {
                const active = selectedClockIds.includes(preset.id);
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleToggleClock(preset.id)}
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition ${
                      active
                        ? 'bg-[#0B1E42] text-[#E5A93C]'
                        : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                    }`}
                  >
                    {preset.flag} {isEn ? preset.labelEn : preset.labelEs}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weather City & Season Controls */}
          <div className="lg:col-span-6 space-y-2.5 lg:border-l lg:border-black/[0.07] lg:pl-4">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[10px] font-bold uppercase tracking-[0.16em] text-[#0B1E42]">
                ✦ {isEn ? 'Live Weather & Season' : 'Clima en Vivo y Estación'}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateClockWeather({ tempUnit: tempUnit === 'C' ? 'F' : 'C' })
                  }
                  className="rounded-lg border border-black/12 bg-white px-2 py-0.5 font-display text-[10px] font-bold text-[#0B1E42]"
                >
                  °{tempUnit}
                </button>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  className="inline-flex items-center gap-1 rounded-lg border border-black/12 bg-white px-2 py-0.5 text-[10px] font-medium text-[#1554D6] hover:bg-[#EEF4FF]"
                >
                  <MapPin className="h-3 w-3" />
                  {isEn ? 'My location' : 'Mi ubicación'}
                </button>
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  className="rounded-lg border border-black/12 bg-white p-1 text-ink-muted hover:text-[#0B1E42]"
                  aria-label="Refresh weather"
                >
                  <RefreshCw className={`h-3 w-3 ${weatherLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            <form onSubmit={handleSearchCity} className="flex gap-1.5">
              <input
                type="text"
                value={cityQuery}
                onChange={(e) => setCityQuery(e.target.value)}
                placeholder={isEn ? 'Search any city...' : 'Buscar cualquier ciudad...'}
                className="min-w-0 flex-1 rounded-xl border border-black/12 bg-white px-3 py-1.5 text-xs text-[#1C1B18] focus:border-[#1554D6] focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-[#0B1E42] px-3 py-1.5 font-display text-[10px] font-bold uppercase text-white hover:bg-[#1554D6]"
              >
                <Search className="h-3 w-3" />
              </button>
            </form>

            {cityStatus && <p className="text-[11px] text-[#1554D6]">{cityStatus}</p>}

            <div className="flex flex-wrap gap-1.5">
              {WEATHER_CITY_PRESETS.map((preset) => {
                const selected = preset.name === city.name;
                return (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => onUpdateClockWeather({ weatherCity: preset })}
                    className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-medium transition ${
                      selected
                        ? 'bg-[#1554D6] text-white'
                        : 'bg-white border border-black/10 text-ink-muted hover:text-[#0B1E42]'
                    }`}
                  >
                    {preset.name}
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[#E5A93C]/35 bg-[#FFFBF2] px-3 py-2 flex items-center justify-between text-xs">
              <span className="font-medium text-[#0B1E42]">
                {season.emoji}{' '}
                <strong>{isEn ? season.seasonEn : season.seasonEs}</strong>
              </span>
              <span className="text-[11px] text-[#8A5A10] tabular-nums">
                {isEn
                  ? `${season.daysUntilNext} days to ${season.nextNameEn} (${season.nextDate})`
                  : `${season.daysUntilNext} días para ${season.nextNameEs} (${season.nextDate})`}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
