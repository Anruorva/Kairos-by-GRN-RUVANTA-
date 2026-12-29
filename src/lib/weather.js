/**
 * Kairos ✦ | GRN RUVANTA® — Live Weather (Open-Meteo, keyless) & World Clocks
 * ---------------------------------------------------------------------------
 * Uses free keyless Open-Meteo API with localStorage cache fallback so it works
 * seamlessly on GitHub Pages and degrades gracefully offline.
 */

const WEATHER_CACHE_KEY = 'kairos_weather_cache_v1';

export const WORLD_CLOCK_PRESETS = [
  { id: 'mx-cdmx', code: 'CDMX', labelEs: 'Ciudad de México', labelEn: 'Mexico City', tz: 'America/Mexico_City', flag: '🇲🇽' },
  { id: 'mx-mty', code: 'MTY', labelEs: 'Monterrey', labelEn: 'Monterrey', tz: 'America/Monterrey', flag: '🇲🇽' },
  { id: 'mx-tij', code: 'TIJ', labelEs: 'Tijuana', labelEn: 'Tijuana', tz: 'America/Tijuana', flag: '🇲🇽' },
  { id: 'us-ny', code: 'NYC', labelEs: 'Nueva York', labelEn: 'New York', tz: 'America/New_York', flag: '🇺🇸' },
  { id: 'us-la', code: 'LA', labelEs: 'Los Ángeles', labelEn: 'Los Angeles', tz: 'America/Los_Angeles', flag: '🇺🇸' },
  { id: 'es-mad', code: 'MAD', labelEs: 'Madrid', labelEn: 'Madrid', tz: 'Europe/Madrid', flag: '🇪🇸' },
  { id: 'uk-lon', code: 'LON', labelEs: 'Londres', labelEn: 'London', tz: 'Europe/London', flag: '🇬🇧' },
  { id: 'co-bog', code: 'BOG', labelEs: 'Bogotá', labelEn: 'Bogotá', tz: 'America/Bogota', flag: '🇨🇴' },
  { id: 'ar-bue', code: 'BUE', labelEs: 'Buenos Aires', labelEn: 'Buenos Aires', tz: 'America/Argentina/Buenos_Aires', flag: '🇦🇷' },
  { id: 'cl-scl', code: 'SCL', labelEs: 'Santiago', labelEn: 'Santiago', tz: 'America/Santiago', flag: '🇨🇱' },
  { id: 'jp-tyo', code: 'TYO', labelEs: 'Tokio', labelEn: 'Tokyo', tz: 'Asia/Tokyo', flag: '🇯🇵' },
  { id: 'fr-par', code: 'PAR', labelEs: 'París', labelEn: 'Paris', tz: 'Europe/Paris', flag: '🇫🇷' },
];

export const WEATHER_CITY_PRESETS = [
  { name: 'Ciudad de México', lat: 19.4326, lon: -99.1332, country: 'MX' },
  { name: 'Monterrey', lat: 25.6866, lon: -100.3161, country: 'MX' },
  { name: 'Guadalajara', lat: 20.6597, lon: -103.3496, country: 'MX' },
  { name: 'Cancún', lat: 21.1619, lon: -86.8515, country: 'MX' },
  { name: 'New York', lat: 40.7128, lon: -74.006, country: 'US' },
  { name: 'Los Angeles', lat: 34.0522, lon: -118.2437, country: 'US' },
  { name: 'Madrid', lat: 40.4168, lon: -3.7038, country: 'ES' },
  { name: 'Bogotá', lat: 4.711, lon: -74.0721, country: 'CO' },
  { name: 'Buenos Aires', lat: -34.6037, lon: -58.3816, country: 'AR' },
  { name: 'Santiago', lat: -33.4489, lon: -70.6693, country: 'CL' },
];

export function describeWeatherCode(code, locale = 'es') {
  const isEn = locale === 'en';
  if (code === 0) return { label: isEn ? 'Clear sky' : 'Despejado', icon: '☀️' };
  if (code <= 2) return { label: isEn ? 'Partly cloudy' : 'Parcialmente nublado', icon: '⛅' };
  if (code === 3) return { label: isEn ? 'Overcast' : 'Nublado', icon: '☁️' };
  if (code === 45 || code === 48) return { label: isEn ? 'Foggy' : 'Neblina', icon: '🌫️' };
  if (code >= 51 && code <= 57) return { label: isEn ? 'Light drizzle' : 'Llovizna', icon: '🌦️' };
  if (code >= 61 && code <= 67) return { label: isEn ? 'Rain' : 'Lluvia', icon: '🌧️' };
  if (code >= 71 && code <= 77) return { label: isEn ? 'Snow' : 'Nieve', icon: '❄️' };
  if (code >= 80 && code <= 82) return { label: isEn ? 'Rain showers' : 'Chubascos', icon: '🌦️' };
  if (code >= 95) return { label: isEn ? 'Thunderstorm' : 'Tormenta eléctrica', icon: '⛈️' };
  return { label: isEn ? 'Fair weather' : 'Clima templado', icon: '🌤️' };
}

export function formatTimeInZone(date, timeZone, use24h = false, showSeconds = false) {
  try {
    return new Intl.DateTimeFormat(use24h ? 'en-GB' : 'en-US', {
      timeZone,
      hour: '2-digit',
      minute: '2-digit',
      ...(showSeconds ? { second: '2-digit' } : {}),
      hour12: !use24h,
    }).format(date);
  } catch {
    return date.toLocaleTimeString();
  }
}

export function getShortTimezoneName(timeZone) {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      timeZoneName: 'short',
    }).formatToParts(new Date());
    return parts.find((p) => p.type === 'timeZoneName')?.value || timeZone;
  } catch {
    return timeZone;
  }
}

export function readCachedWeather(cityName) {
  try {
    const raw = window.localStorage.getItem(WEATHER_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.cityName === cityName) return parsed;
    return null;
  } catch {
    return null;
  }
}

export async function fetchLiveWeather({ name, lat, lon, unit = 'C' }) {
  const tempUnit = unit === 'F' ? 'fahrenheit' : 'celsius';
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(lat)}` +
    `&longitude=${encodeURIComponent(lon)}` +
    `&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m` +
    `&daily=temperature_2m_max,temperature_2m_min` +
    `&temperature_unit=${tempUnit}&timezone=auto&forecast_days=1`;

  const res = await fetch(url);
  if (!res.ok) throw new Error(`Weather HTTP ${res.status}`);
  const data = await res.json();

  const payload = {
    cityName: name,
    unit,
    temp: Math.round(data.current?.temperature_2m ?? 20),
    feelsLike: Math.round(data.current?.apparent_temperature ?? 20),
    humidity: Math.round(data.current?.relative_humidity_2m ?? 50),
    windKmh: Math.round(data.current?.wind_speed_10m ?? 8),
    weatherCode: data.current?.weather_code ?? 0,
    high: Math.round(data.daily?.temperature_2m_max?.[0] ?? 24),
    low: Math.round(data.daily?.temperature_2m_min?.[0] ?? 12),
    fetchedAt: new Date().toISOString(),
  };

  try {
    window.localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore quota warnings
  }
  return payload;
}

export async function searchCityCoordinates(query) {
  const q = String(query || '').trim();
  if (!q) return null;
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=1&language=es&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Geocode HTTP ${res.status}`);
  const data = await res.json();
  const hit = data?.results?.[0];
  if (!hit) return null;
  return {
    name: hit.name,
    lat: hit.latitude,
    lon: hit.longitude,
    country: hit.country_code || '',
  };
}
