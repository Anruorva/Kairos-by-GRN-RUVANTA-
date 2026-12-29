/**
 * Kairos ✦ | GRN RUVANTA® — Multi-Country Holidays, Liturgical Dates & Seasons Engine
 * ---------------------------------------------------------------------------
 * 100% deterministic & offline (works for any year):
 * - Mexican statutory holidays (Ley Federal del Trabajo) & cultural/non-statutory observances
 * - Multi-country support: MX, US, ES, CO, AR, CL + International
 * - Exact Gregorian Computus for Ash Wednesday (Miércoles de Ceniza), Palm Sunday,
 *   Holy Week (Semana Santa: Jueves Santo, Viernes Santo, Sábado de Gloria, Pascua)
 * - Astronomical Seasons (Equinoxes & Solstices) for Northern & Southern hemispheres
 */

export const HOLIDAY_COUNTRIES = [
  { id: 'MX', flag: '🇲🇽', labelEs: 'México', labelEn: 'Mexico', hemisphere: 'north' },
  { id: 'US', flag: '🇺🇸', labelEs: 'Estados Unidos', labelEn: 'United States', hemisphere: 'north' },
  { id: 'ES', flag: '🇪🇸', labelEs: 'España', labelEn: 'Spain', hemisphere: 'north' },
  { id: 'CO', flag: '🇨🇴', labelEs: 'Colombia', labelEn: 'Colombia', hemisphere: 'north' },
  { id: 'AR', flag: '🇦🇷', labelEs: 'Argentina', labelEn: 'Argentina', hemisphere: 'south' },
  { id: 'CL', flag: '🇨🇱', labelEs: 'Chile', labelEn: 'Chile', hemisphere: 'south' },
];

function pad2(n) {
  return String(n).padStart(2, '0');
}

function iso(year, month1, day) {
  return `${year}-${pad2(month1)}-${pad2(day)}`;
}

function addDaysToIso(baseDate, offsetDays) {
  const d = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + offsetDays);
  return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/**
 * Exact Meeus/Jones/Butcher Gregorian Easter Sunday calculation.
 */
export function getEasterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31); // 3=March, 4=April
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(year, month - 1, day);
}

/**
 * Nth weekday of a month (weekday: 0=Sun, 1=Mon, ..., 6=Sat; nth: 1..5).
 */
function nthWeekday(year, month1, weekday, nth) {
  const first = new Date(year, month1 - 1, 1);
  const diff = (weekday - first.getDay() + 7) % 7;
  const day = 1 + diff + (nth - 1) * 7;
  return iso(year, month1, day);
}

/**
 * Last weekday of a month (e.g. Memorial Day = last Monday of May).
 */
function lastWeekday(year, month1, weekday) {
  const last = new Date(year, month1, 0);
  const diff = (last.getDay() - weekday + 7) % 7;
  return iso(year, month1, last.getDate() - diff);
}

/**
 * Colombia Ley Emiliani: moves holiday to following Monday unless already Monday.
 */
function nextMonday(year, month1, day) {
  const d = new Date(year, month1 - 1, day);
  const dow = d.getDay();
  const offset = dow === 1 ? 0 : (8 - dow) % 7;
  return addDaysToIso(d, offset);
}

/**
 * Liturgical calendar milestones (Ash Wednesday + complete Holy Week / Semana Santa).
 */
function buildLiturgicalEvents(year) {
  const easter = getEasterSunday(year);
  return [
    {
      date: addDaysToIso(easter, -46),
      nameEs: 'Miércoles de Ceniza',
      nameEn: 'Ash Wednesday',
      kind: 'liturgical',
      country: 'LIT',
      badge: '✝',
    },
    {
      date: addDaysToIso(easter, -7),
      nameEs: 'Domingo de Ramos (Inicio Semana Santa)',
      nameEn: 'Palm Sunday (Holy Week Begins)',
      kind: 'liturgical',
      country: 'LIT',
      badge: '🌿',
    },
    {
      date: addDaysToIso(easter, -3),
      nameEs: 'Jueves Santo · Semana Santa',
      nameEn: 'Maundy Thursday · Holy Week',
      kind: 'liturgical',
      country: 'LIT',
      badge: '✦',
    },
    {
      date: addDaysToIso(easter, -2),
      nameEs: 'Viernes Santo · Semana Santa',
      nameEn: 'Good Friday · Holy Week',
      kind: 'liturgical',
      country: 'LIT',
      badge: '✦',
    },
    {
      date: addDaysToIso(easter, -1),
      nameEs: 'Sábado de Gloria · Semana Santa',
      nameEn: 'Holy Saturday · Holy Week',
      kind: 'liturgical',
      country: 'LIT',
      badge: '✦',
    },
    {
      date: addDaysToIso(easter, 0),
      nameEs: 'Domingo de Resurrección (Pascua)',
      nameEn: 'Easter Sunday',
      kind: 'liturgical',
      country: 'LIT',
      badge: '✦',
    },
  ];
}

/**
 * Astronomical seasons (Equinoxes & Solstices) for Northern or Southern hemisphere.
 */
export function getSeasonsForYear(year, hemisphere = 'north') {
  const isSouth = hemisphere === 'south';
  return [
    {
      id: isSouth ? 'autumn' : 'spring',
      date: iso(year, 3, 20),
      nameEs: isSouth ? 'Equinoccio de Otoño' : 'Equinoccio de Primavera',
      nameEn: isSouth ? 'Autumn Equinox' : 'Spring Equinox',
      seasonEs: isSouth ? 'Otoño' : 'Primavera',
      seasonEn: isSouth ? 'Autumn' : 'Spring',
      emoji: isSouth ? '🍂' : '🌱',
      kind: 'season',
      country: 'SEASON',
    },
    {
      id: isSouth ? 'winter' : 'summer',
      date: iso(year, 6, 21),
      nameEs: isSouth ? 'Solsticio de Invierno' : 'Solsticio de Verano',
      nameEn: isSouth ? 'Winter Solstice' : 'Summer Solstice',
      seasonEs: isSouth ? 'Invierno' : 'Verano',
      seasonEn: isSouth ? 'Winter' : 'Summer',
      emoji: isSouth ? '❄️' : '☀️',
      kind: 'season',
      country: 'SEASON',
    },
    {
      id: isSouth ? 'spring' : 'autumn',
      date: iso(year, 9, 22),
      nameEs: isSouth ? 'Equinoccio de Primavera' : 'Equinoccio de Otoño',
      nameEn: isSouth ? 'Spring Equinox' : 'Autumn Equinox',
      seasonEs: isSouth ? 'Primavera' : 'Otoño',
      seasonEn: isSouth ? 'Spring' : 'Autumn',
      emoji: isSouth ? '🌱' : '🍂',
      kind: 'season',
      country: 'SEASON',
    },
    {
      id: isSouth ? 'summer' : 'winter',
      date: iso(year, 12, 21),
      nameEs: isSouth ? 'Solsticio de Verano' : 'Solsticio de Invierno',
      nameEn: isSouth ? 'Summer Solstice' : 'Winter Solstice',
      seasonEs: isSouth ? 'Verano' : 'Invierno',
      seasonEn: isSouth ? 'Summer' : 'Winter',
      emoji: isSouth ? '☀️' : '❄️',
      kind: 'season',
      country: 'SEASON',
    },
  ];
}

/**
 * Returns the active season right now + days until the next season change.
 */
export function getCurrentSeasonInfo(referenceDate = new Date(), hemisphere = 'north') {
  const year = referenceDate.getFullYear();
  const isSouth = hemisphere === 'south';
  const todayMid = new Date(year, referenceDate.getMonth(), referenceDate.getDate()).getTime();

  const transitions = [
    ...getSeasonsForYear(year - 1, hemisphere),
    ...getSeasonsForYear(year, hemisphere),
    ...getSeasonsForYear(year + 1, hemisphere),
  ].map((s) => {
    const [y, m, d] = s.date.split('-').map(Number);
    return { ...s, ts: new Date(y, m - 1, d).getTime() };
  });

  let current = transitions[0];
  let next = transitions[transitions.length - 1];

  for (let idx = 0; idx < transitions.length; idx++) {
    if (transitions[idx].ts <= todayMid) {
      current = transitions[idx];
      next = transitions[idx + 1] || transitions[idx];
    }
  }

  const daysUntilNext = Math.max(0, Math.round((next.ts - todayMid) / (1000 * 60 * 60 * 24)));

  return {
    id: current.id,
    seasonEs: current.seasonEs,
    seasonEn: current.seasonEn,
    emoji: current.emoji,
    nextNameEs: next.seasonEs,
    nextNameEn: next.seasonEn,
    nextDate: next.date,
    daysUntilNext,
    hemisphere: isSouth ? 'south' : 'north',
  };
}

function buildCountryHolidays(year, countryCode) {
  const easter = getEasterSunday(year);

  switch (countryCode) {
    case 'MX': {
      const list = [
        // Statutory / De Ley (Art. 74 Ley Federal del Trabajo)
        { date: iso(year, 1, 1), nameEs: 'Año Nuevo', nameEn: "New Year's Day", kind: 'statutory' },
        { date: nthWeekday(year, 2, 1, 1), nameEs: 'Día de la Constitución (Puente)', nameEn: 'Constitution Day (MX)', kind: 'statutory' },
        { date: nthWeekday(year, 3, 1, 3), nameEs: 'Natalicio de Benito Juárez', nameEn: "Benito Juárez's Birthday", kind: 'statutory' },
        { date: iso(year, 5, 1), nameEs: 'Día del Trabajo', nameEn: 'Labor Day', kind: 'statutory' },
        { date: iso(year, 9, 16), nameEs: 'Independencia de México', nameEn: 'Mexican Independence Day', kind: 'statutory' },
        { date: nthWeekday(year, 11, 1, 3), nameEs: 'Revolución Mexicana (Puente)', nameEn: 'Mexican Revolution Day', kind: 'statutory' },
        { date: iso(year, 12, 25), nameEs: 'Navidad', nameEn: 'Christmas Day', kind: 'statutory' },

        // Non-statutory / Culturales y Conmemorativos (MX)
        { date: iso(year, 1, 6), nameEs: 'Día de Reyes', nameEn: 'Epiphany / Three Kings Day', kind: 'observance' },
        { date: iso(year, 2, 2), nameEs: 'Día de la Candelaria', nameEn: 'Candlemas Day', kind: 'observance' },
        { date: iso(year, 2, 5), nameEs: 'Aniversario de la Constitución', nameEn: 'Constitution Anniversary', kind: 'observance' },
        { date: iso(year, 2, 14), nameEs: 'Día del Amor y la Amistad', nameEn: "Valentine's Day", kind: 'observance' },
        { date: iso(year, 2, 24), nameEs: 'Día de la Bandera', nameEn: 'Flag Day (MX)', kind: 'observance' },
        { date: iso(year, 3, 8), nameEs: 'Día Internacional de la Mujer', nameEn: "International Women's Day", kind: 'observance' },
        { date: iso(year, 4, 30), nameEs: 'Día del Niño y de la Niña', nameEn: "Children's Day (MX)", kind: 'observance' },
        { date: iso(year, 5, 5), nameEs: 'Batalla de Puebla', nameEn: 'Cinco de Mayo / Battle of Puebla', kind: 'observance' },
        { date: iso(year, 5, 10), nameEs: 'Día de las Madres', nameEn: "Mother's Day (MX)", kind: 'observance' },
        { date: iso(year, 5, 15), nameEs: 'Día del Maestro', nameEn: "Teachers' Day (MX)", kind: 'observance' },
        { date: nthWeekday(year, 6, 0, 3), nameEs: 'Día del Padre', nameEn: "Father's Day", kind: 'observance' },
        { date: iso(year, 9, 13), nameEs: 'Niños Héroes de Chapultepec', nameEn: 'Boy Heroes Day', kind: 'observance' },
        { date: iso(year, 10, 12), nameEs: 'Día de la Nación Pluricultural', nameEn: 'Pluricultural Nation Day', kind: 'observance' },
        { date: iso(year, 11, 1), nameEs: 'Día de Todos los Santos', nameEn: "All Saints' Day", kind: 'observance' },
        { date: iso(year, 11, 2), nameEs: 'Día de Muertos', nameEn: 'Day of the Dead', kind: 'observance' },
        { date: iso(year, 11, 20), nameEs: 'Aniversario Revolución Mexicana', nameEn: 'Mexican Revolution Anniversary', kind: 'observance' },
        { date: iso(year, 12, 12), nameEs: 'Día de la Virgen de Guadalupe', nameEn: 'Our Lady of Guadalupe', kind: 'observance' },
        { date: iso(year, 12, 24), nameEs: 'Nochebuena', nameEn: 'Christmas Eve', kind: 'observance' },
        { date: iso(year, 12, 31), nameEs: 'Fin de Año', nameEn: "New Year's Eve", kind: 'observance' },
      ];
      // Presidential inauguration every 6 years on Oct 1 (2024, 2030, 2036...)
      if ((year - 2024) % 6 === 0 && year >= 2024) {
        list.push({
          date: iso(year, 10, 1),
          nameEs: 'Transmisión del Poder Ejecutivo',
          nameEn: 'Presidential Inauguration (MX)',
          kind: 'statutory',
        });
      }
      return list.map((h) => ({ ...h, country: 'MX', flag: '🇲🇽' }));
    }

    case 'US':
      return [
        { date: iso(year, 1, 1), nameEs: 'Año Nuevo (EE. UU.)', nameEn: "New Year's Day", kind: 'statutory' },
        { date: nthWeekday(year, 1, 1, 3), nameEs: 'Día de Martin Luther King Jr.', nameEn: 'Martin Luther King Jr. Day', kind: 'statutory' },
        { date: nthWeekday(year, 2, 1, 3), nameEs: 'Día de los Presidentes', nameEn: "Presidents' Day", kind: 'statutory' },
        { date: lastWeekday(year, 5, 1), nameEs: 'Memorial Day', nameEn: 'Memorial Day', kind: 'statutory' },
        { date: iso(year, 6, 19), nameEs: 'Juneteenth', nameEn: 'Juneteenth', kind: 'statutory' },
        { date: iso(year, 7, 4), nameEs: 'Día de la Independencia (EE. UU.)', nameEn: 'Independence Day (US)', kind: 'statutory' },
        { date: nthWeekday(year, 9, 1, 1), nameEs: 'Labor Day (EE. UU.)', nameEn: 'Labor Day (US)', kind: 'statutory' },
        { date: nthWeekday(year, 10, 1, 2), nameEs: 'Día de los Pueblos Indígenas', nameEn: "Indigenous Peoples' Day", kind: 'statutory' },
        { date: iso(year, 11, 11), nameEs: 'Día de los Veteranos', nameEn: 'Veterans Day', kind: 'statutory' },
        { date: nthWeekday(year, 11, 4, 4), nameEs: 'Acción de Gracias (Thanksgiving)', nameEn: 'Thanksgiving Day', kind: 'statutory' },
        { date: iso(year, 12, 25), nameEs: 'Navidad (EE. UU.)', nameEn: 'Christmas Day (US)', kind: 'statutory' },
        { date: nthWeekday(year, 5, 0, 2), nameEs: 'Día de la Madre (EE. UU.)', nameEn: "Mother's Day (US)", kind: 'observance' },
        { date: iso(year, 10, 31), nameEs: 'Halloween', nameEn: 'Halloween', kind: 'observance' },
      ].map((h) => ({ ...h, country: 'US', flag: '🇺🇸' }));

    case 'ES':
      return [
        { date: iso(year, 1, 1), nameEs: 'Año Nuevo (ES)', nameEn: "New Year's Day (ES)", kind: 'statutory' },
        { date: iso(year, 1, 6), nameEs: 'Epifanía del Señor (Reyes)', nameEn: 'Epiphany (ES)', kind: 'statutory' },
        { date: addDaysToIso(easter, -2), nameEs: 'Viernes Santo (ES)', nameEn: 'Good Friday (ES)', kind: 'statutory' },
        { date: iso(year, 5, 1), nameEs: 'Fiesta del Trabajo (ES)', nameEn: 'Labor Day (ES)', kind: 'statutory' },
        { date: iso(year, 8, 15), nameEs: 'Asunción de la Virgen', nameEn: 'Assumption Day', kind: 'statutory' },
        { date: iso(year, 10, 12), nameEs: 'Fiesta Nacional de España', nameEn: 'National Day of Spain', kind: 'statutory' },
        { date: iso(year, 11, 1), nameEs: 'Todos los Santos (ES)', nameEn: "All Saints' Day (ES)", kind: 'statutory' },
        { date: iso(year, 12, 6), nameEs: 'Día de la Constitución (ES)', nameEn: 'Constitution Day (ES)', kind: 'statutory' },
        { date: iso(year, 12, 8), nameEs: 'Inmaculada Concepción', nameEn: 'Immaculate Conception', kind: 'statutory' },
        { date: iso(year, 12, 25), nameEs: 'Natividad del Señor', nameEn: 'Christmas Day (ES)', kind: 'statutory' },
        { date: iso(year, 4, 23), nameEs: 'Día del Libro / Sant Jordi', nameEn: 'World Book Day / Sant Jordi', kind: 'observance' },
      ].map((h) => ({ ...h, country: 'ES', flag: '🇪🇸' }));

    case 'CO':
      return [
        { date: iso(year, 1, 1), nameEs: 'Año Nuevo (CO)', nameEn: "New Year's Day (CO)", kind: 'statutory' },
        { date: nextMonday(year, 1, 6), nameEs: 'Día de los Reyes Magos (CO)', nameEn: 'Epiphany (CO)', kind: 'statutory' },
        { date: nextMonday(year, 3, 19), nameEs: 'Día de San José', nameEn: "Saint Joseph's Day", kind: 'statutory' },
        { date: addDaysToIso(easter, -3), nameEs: 'Jueves Santo (CO)', nameEn: 'Maundy Thursday (CO)', kind: 'statutory' },
        { date: addDaysToIso(easter, -2), nameEs: 'Viernes Santo (CO)', nameEn: 'Good Friday (CO)', kind: 'statutory' },
        { date: iso(year, 5, 1), nameEs: 'Día del Trabajo (CO)', nameEn: 'Labor Day (CO)', kind: 'statutory' },
        { date: addDaysToIso(easter, 43), nameEs: 'Ascensión del Señor', nameEn: 'Ascension Day', kind: 'statutory' },
        { date: iso(year, 7, 20), nameEs: 'Independencia de Colombia', nameEn: 'Colombian Independence Day', kind: 'statutory' },
        { date: iso(year, 8, 7), nameEs: 'Batalla de Boyacá', nameEn: 'Battle of Boyacá', kind: 'statutory' },
        { date: nextMonday(year, 8, 15), nameEs: 'Asunción de la Virgen (CO)', nameEn: 'Assumption Day (CO)', kind: 'statutory' },
        { date: nextMonday(year, 10, 12), nameEs: 'Día de la Diversidad Étnica', nameEn: 'Ethnic Diversity Day (CO)', kind: 'statutory' },
        { date: nextMonday(year, 11, 11), nameEs: 'Independencia de Cartagena', nameEn: 'Cartagena Independence', kind: 'statutory' },
        { date: iso(year, 12, 8), nameEs: 'Inmaculada Concepción (CO)', nameEn: 'Immaculate Conception (CO)', kind: 'statutory' },
        { date: iso(year, 12, 25), nameEs: 'Navidad (CO)', nameEn: 'Christmas Day (CO)', kind: 'statutory' },
      ].map((h) => ({ ...h, country: 'CO', flag: '🇨🇴' }));

    case 'AR':
      return [
        { date: iso(year, 1, 1), nameEs: 'Año Nuevo (AR)', nameEn: "New Year's Day (AR)", kind: 'statutory' },
        { date: addDaysToIso(easter, -48), nameEs: 'Carnaval (Lunes)', nameEn: 'Carnival Monday (AR)', kind: 'statutory' },
        { date: addDaysToIso(easter, -47), nameEs: 'Carnaval (Martes)', nameEn: 'Carnival Tuesday (AR)', kind: 'statutory' },
        { date: iso(year, 3, 24), nameEs: 'Día Nacional de la Memoria', nameEn: 'Truth & Justice Day (AR)', kind: 'statutory' },
        { date: iso(year, 4, 2), nameEs: 'Día del Veterano y Malvinas', nameEn: 'Malvinas Day (AR)', kind: 'statutory' },
        { date: addDaysToIso(easter, -2), nameEs: 'Viernes Santo (AR)', nameEn: 'Good Friday (AR)', kind: 'statutory' },
        { date: iso(year, 5, 1), nameEs: 'Día del Trabajador (AR)', nameEn: 'Labor Day (AR)', kind: 'statutory' },
        { date: iso(year, 5, 25), nameEs: 'Revolución de Mayo', nameEn: 'May Revolution (AR)', kind: 'statutory' },
        { date: iso(year, 6, 20), nameEs: 'Paso a la Inmortalidad de Belgrano', nameEn: 'Flag Day (AR)', kind: 'statutory' },
        { date: iso(year, 7, 9), nameEs: 'Independencia de Argentina', nameEn: 'Argentine Independence Day', kind: 'statutory' },
        { date: iso(year, 12, 8), nameEs: 'Inmaculada Concepción (AR)', nameEn: 'Immaculate Conception (AR)', kind: 'statutory' },
        { date: iso(year, 12, 25), nameEs: 'Navidad (AR)', nameEn: 'Christmas Day (AR)', kind: 'statutory' },
      ].map((h) => ({ ...h, country: 'AR', flag: '🇦🇷' }));

    case 'CL':
      return [
        { date: iso(year, 1, 1), nameEs: 'Año Nuevo (CL)', nameEn: "New Year's Day (CL)", kind: 'statutory' },
        { date: addDaysToIso(easter, -2), nameEs: 'Viernes Santo (CL)', nameEn: 'Good Friday (CL)', kind: 'statutory' },
        { date: iso(year, 5, 1), nameEs: 'Día del Trabajo (CL)', nameEn: 'Labor Day (CL)', kind: 'statutory' },
        { date: iso(year, 5, 21), nameEs: 'Día de las Glorias Navales', nameEn: 'Navy Day (CL)', kind: 'statutory' },
        { date: iso(year, 7, 16), nameEs: 'Virgen del Carmen', nameEn: 'Our Lady of Mount Carmel', kind: 'statutory' },
        { date: iso(year, 9, 18), nameEs: 'Fiestas Patrias (Independencia)', nameEn: 'Chile Independence Day', kind: 'statutory' },
        { date: iso(year, 9, 19), nameEs: 'Glorias del Ejército', nameEn: 'Army Day (CL)', kind: 'statutory' },
        { date: iso(year, 11, 1), nameEs: 'Todos los Santos (CL)', nameEn: "All Saints' Day (CL)", kind: 'statutory' },
        { date: iso(year, 12, 8), nameEs: 'Inmaculada Concepción (CL)', nameEn: 'Immaculate Conception (CL)', kind: 'statutory' },
        { date: iso(year, 12, 25), nameEs: 'Navidad (CL)', nameEn: 'Christmas Day (CL)', kind: 'statutory' },
      ].map((h) => ({ ...h, country: 'CL', flag: '🇨🇱' }));

    default:
      return [];
  }
}

/**
 * Builds a Map<YYYY-MM-DD, HolidayEvent[]> for the requested year & settings.
 */
export function buildHolidaysMapForYear(
  year,
  {
    countries = ['MX'],
    includeObservances = true,
    includeLiturgical = true,
    includeSeasons = true,
    hemisphere = 'north',
  } = {}
) {
  const events = [];

  for (const code of countries) {
    const list = buildCountryHolidays(year, code);
    for (const h of list) {
      if (h.kind === 'observance' && !includeObservances) continue;
      events.push(h);
    }
  }

  if (includeLiturgical) {
    events.push(...buildLiturgicalEvents(year));
  }

  if (includeSeasons) {
    events.push(...getSeasonsForYear(year, hemisphere));
  }

  // Group by date & deduplicate identical labels on the same day
  const map = {};
  for (const ev of events) {
    if (!map[ev.date]) map[ev.date] = [];
    const dup = map[ev.date].some(
      (existing) => existing.nameEs === ev.nameEs && existing.kind === ev.kind
    );
    if (!dup) map[ev.date].push(ev);
  }

  // Sort: statutory first, then liturgical, then season, then observance
  const rank = { statutory: 0, liturgical: 1, season: 2, observance: 3 };
  for (const key of Object.keys(map)) {
    map[key].sort((a, b) => (rank[a.kind] ?? 9) - (rank[b.kind] ?? 9));
  }

  return map;
}
