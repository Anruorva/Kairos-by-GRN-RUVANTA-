/**
 * Bilingual (ES / EN) date utilities supporting Monday-first and Sunday-first weeks.
 */

export const MONTHS_BY_LOCALE = {
  es: [
    'Enero',
    'Febrero',
    'Marzo',
    'Abril',
    'Mayo',
    'Junio',
    'Julio',
    'Agosto',
    'Septiembre',
    'Octubre',
    'Noviembre',
    'Diciembre',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};

export const MONTHS_SHORT_BY_LOCALE = {
  es: ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
};

const WEEKDAYS_MON = {
  es: {
    short: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
    full: ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'],
  },
  en: {
    short: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    full: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
  },
};

const WEEKDAYS_SUN = {
  es: {
    short: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
    full: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  },
  en: {
    short: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    full: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  },
};

// Backwards-compatible exports
export const MONTHS_ES = MONTHS_BY_LOCALE.es;
export const MONTHS_SHORT_ES = MONTHS_SHORT_BY_LOCALE.es;
export const WEEKDAYS_SHORT_MON = WEEKDAYS_MON.es.short;
export const WEEKDAYS_FULL_MON = WEEKDAYS_MON.es.full;

export function getMonthNames(locale = 'es') {
  return MONTHS_BY_LOCALE[locale === 'en' ? 'en' : 'es'];
}

export function getMonthShortNames(locale = 'es') {
  return MONTHS_SHORT_BY_LOCALE[locale === 'en' ? 'en' : 'es'];
}

export function getWeekdayHeaders(locale = 'es', weekStartsOn = 'mon') {
  const loc = locale === 'en' ? 'en' : 'es';
  return weekStartsOn === 'sun' ? WEEKDAYS_SUN[loc].short : WEEKDAYS_MON[loc].short;
}

export function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(dateKey) {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/**
 * Returns 42 calendar cells (6x7) honoring `weekStartsOn` ('mon' | 'sun').
 */
export function buildMonthGrid(year, month, weekStartsOn = 'mon') {
  const firstDay = new Date(year, month, 1);
  const startOffset =
    weekStartsOn === 'sun' ? firstDay.getDay() : (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    const dow = cellDate.getDay();
    cells.push({
      date: cellDate,
      dateKey: formatDateKey(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month,
      isWeekend: dow === 0 || dow === 6,
    });
  }
  return cells;
}

/**
 * Returns the 7 days of the week containing `referenceDate`.
 */
export function getWeekDays(referenceDate = new Date(), locale = 'es', weekStartsOn = 'mon') {
  const loc = locale === 'en' ? 'en' : 'es';
  const dayIndex =
    weekStartsOn === 'sun'
      ? referenceDate.getDay()
      : (referenceDate.getDay() + 6) % 7;

  const start = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - dayIndex
  );

  const labels = weekStartsOn === 'sun' ? WEEKDAYS_SUN[loc] : WEEKDAYS_MON[loc];
  const shortMonths = getMonthShortNames(loc);

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + idx);
    return {
      date: d,
      dateKey: formatDateKey(d),
      dayNumber: d.getDate(),
      weekdayFull: labels.full[idx],
      weekdayShort: labels.short[idx],
      monthShort: shortMonths[d.getMonth()],
    };
  });
}

/**
 * Returns last `count` days ending today (for 7-day Habit Tracker).
 */
export function getLastNDays(count = 7, locale = 'es') {
  const loc = locale === 'en' ? 'en' : 'es';
  const today = new Date();
  return Array.from({ length: count }, (_, idx) => {
    const offset = idx - (count - 1);
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
    const monIdx = (d.getDay() + 6) % 7;
    return {
      date: d,
      dateKey: formatDateKey(d),
      dayNumber: d.getDate(),
      weekdayShort: WEEKDAYS_MON[loc].short[monIdx],
      isToday: offset === 0,
    };
  });
}

export function formatLongDate(dateKey, locale = 'es') {
  const loc = locale === 'en' ? 'en' : 'es';
  const date = typeof dateKey === 'string' ? parseDateKey(dateKey) : dateKey;
  const monIdx = (date.getDay() + 6) % 7;
  const weekday = WEEKDAYS_MON[loc].full[monIdx];
  const month = getMonthNames(loc)[date.getMonth()];
  if (loc === 'en') {
    return `${weekday}, ${month} ${date.getDate()}`;
  }
  return `${weekday}, ${date.getDate()} de ${month.toLowerCase()}`;
}

export function formatLongDateES(dateKey) {
  return formatLongDate(dateKey, 'es');
}

export function formatWeekRange(weekDays, locale = 'es') {
  if (!weekDays || weekDays.length < 7) return '';
  const loc = locale === 'en' ? 'en' : 'es';
  const first = weekDays[0];
  const last = weekDays[6];
  const months = getMonthNames(loc);
  if (first.date.getMonth() === last.date.getMonth()) {
    return loc === 'en'
      ? `${months[first.date.getMonth()]} ${first.dayNumber} – ${last.dayNumber}, ${last.date.getFullYear()}`
      : `${first.dayNumber} – ${last.dayNumber} de ${months[first.date.getMonth()]} ${last.date.getFullYear()}`;
  }
  return `${first.dayNumber} ${first.monthShort} – ${last.dayNumber} ${last.monthShort} ${last.date.getFullYear()}`;
}

export function formatWeekRangeES(weekDays) {
  return formatWeekRange(weekDays, 'es');
}
