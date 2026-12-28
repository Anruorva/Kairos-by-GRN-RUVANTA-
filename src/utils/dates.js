/**
 * Editorial Spanish date utilities for Kairos ✦ | GRN RUVANTA®
 */

export const MONTHS_ES = [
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
];

export const MONTHS_SHORT_ES = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
];

export const WEEKDAYS_SHORT_MON = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export const WEEKDAYS_FULL_MON = [
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
  'Domingo',
];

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
 * Returns 42 calendar cells (6 weeks x 7 days, Monday-first) for a given year & month (0-11).
 */
export function buildMonthGrid(year, month) {
  const firstDay = new Date(year, month, 1);
  // Convert Sunday (0) -> 6, Monday (1) -> 0 ...
  const startOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - startOffset);

  const cells = [];
  for (let i = 0; i < 42; i++) {
    const cellDate = new Date(
      gridStart.getFullYear(),
      gridStart.getMonth(),
      gridStart.getDate() + i
    );
    cells.push({
      date: cellDate,
      dateKey: formatDateKey(cellDate),
      dayNumber: cellDate.getDate(),
      inCurrentMonth: cellDate.getMonth() === month,
    });
  }
  return cells;
}

/**
 * Returns the 7 days (Monday through Sunday) containing `referenceDate`.
 */
export function getWeekDays(referenceDate = new Date()) {
  const dayIndex = (referenceDate.getDay() + 6) % 7; // Mon = 0, Sun = 6
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - dayIndex
  );

  return Array.from({ length: 7 }, (_, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    return {
      date: d,
      dateKey: formatDateKey(d),
      dayNumber: d.getDate(),
      weekdayFull: WEEKDAYS_FULL_MON[idx],
      weekdayShort: WEEKDAYS_SHORT_MON[idx],
      monthShort: MONTHS_SHORT_ES[d.getMonth()],
    };
  });
}

export function formatLongDateES(dateKey) {
  const date = typeof dateKey === 'string' ? parseDateKey(dateKey) : dateKey;
  const weekdayIdx = (date.getDay() + 6) % 7;
  return `${WEEKDAYS_FULL_MON[weekdayIdx]}, ${date.getDate()} de ${MONTHS_ES[date.getMonth()].toLowerCase()}`;
}

export function formatWeekRangeES(weekDays) {
  if (!weekDays || weekDays.length < 7) return '';
  const first = weekDays[0];
  const last = weekDays[6];
  if (first.date.getMonth() === last.date.getMonth()) {
    return `${first.dayNumber} – ${last.dayNumber} de ${MONTHS_ES[first.date.getMonth()]} ${last.date.getFullYear()}`;
  }
  return `${first.dayNumber} ${first.monthShort} – ${last.dayNumber} ${last.monthShort} ${last.date.getFullYear()}`;
}
