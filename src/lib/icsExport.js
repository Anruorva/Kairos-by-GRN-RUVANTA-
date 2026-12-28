/**
 * Kairos ✦ | GRN RUVANTA® — RFC-5545 iCalendar (.ics) Exporter
 * Lets any user import their Kairos tasks & Teams/Meet/Zoom meetings directly
 * into Apple Calendar, Google Calendar, or Microsoft Outlook (100% offline).
 */

function escapeIcsText(str = '') {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

function formatIcsDateCompact(dateIso) {
  return dateIso.replace(/-/g, '');
}

function buildTimedRange(dateIso, timeStr, durationMins = 45) {
  const [y, m, d] = dateIso.split('-').map(Number);
  const [hh, mm] = timeStr.split(':').map(Number);
  const start = new Date(y, m - 1, d, hh, mm, 0);
  const end = new Date(start.getTime() + durationMins * 60000);

  const pad = (n) => String(n).padStart(2, '0');
  const fmt = (dt) =>
    `${dt.getFullYear()}${pad(dt.getMonth() + 1)}${pad(dt.getDate())}T${pad(
      dt.getHours()
    )}${pad(dt.getMinutes())}00`;

  return { dtStart: fmt(start), dtEnd: fmt(end) };
}

export function generateIcsCalendar(items = []) {
  const nowStamp = new Date()
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}Z$/, 'Z');

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//GRN RUVANTA//Kairos Editorial Planner//ES',
    'CALSCALE:GREGORIAN',
    'X-WR-CALNAME:Kairos ✦ | GRN RUVANTA®',
  ];

  items.forEach((item) => {
    if (!item?.date) return;
    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${item.id}@kairos.grnruvanta`);
    lines.push(`DTSTAMP:${nowStamp}`);

    if (item.time && /^\d{1,2}:\d{2}$/.test(item.time)) {
      const { dtStart, dtEnd } = buildTimedRange(item.date, item.time, 45);
      lines.push(`DTSTART:${dtStart}`);
      lines.push(`DTEND:${dtEnd}`);
    } else {
      lines.push(`DTSTART;VALUE=DATE:${formatIcsDateCompact(item.date)}`);
    }

    const prefix = item.pinnedForDay ? '✦ ' : '';
    lines.push(`SUMMARY:${escapeIcsText(`${prefix}${item.title}`)}`);

    const descParts = [];
    if (item.project) descParts.push(`Categoría: ${item.project}`);
    if (item.notes) descParts.push(item.notes);
    if (item.meetingUrl) descParts.push(`Enlace de reunión: ${item.meetingUrl}`);
    if (descParts.length > 0) {
      lines.push(`DESCRIPTION:${escapeIcsText(descParts.join('\n\n'))}`);
    }
    if (item.meetingUrl) {
      lines.push(`LOCATION:${escapeIcsText(item.meetingUrl)}`);
    }
    if (item.prepMinutes > 0) {
      lines.push('BEGIN:VALARM');
      lines.push(`TRIGGER:-PT${item.prepMinutes}M`);
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(`Preparación Kairos: ${item.title}`)}`);
      lines.push('END:VALARM');
    }

    lines.push('END:VEVENT');
  });

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsCalendar(items = [], filename = 'kairos-agenda.ics') {
  const ics = generateIcsCalendar(items);
  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
