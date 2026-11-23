"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getKolkataMonthBoundaries = getKolkataMonthBoundaries;
function getKolkataMonthBoundaries(referenceDate = new Date()) {
    const formatter = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        year: 'numeric',
        month: 'numeric',
    });
    const parts = formatter.formatToParts(referenceDate);
    const year = parseInt(parts.find((p) => p.type === 'year').value, 10);
    const month = parseInt(parts.find((p) => p.type === 'month').value, 10);
    const monthStr = month < 10 ? `0${month}` : `${month}`;
    const startOfCurrentMonthUtc = new Date(`${year}-${monthStr}-01T00:00:00+05:30`);
    const nextMonth = month === 12 ? 1 : month + 1;
    const nextYear = month === 12 ? year + 1 : year;
    const nextMonthStr = nextMonth < 10 ? `0${nextMonth}` : `${nextMonth}`;
    const startOfNextMonthUtc = new Date(`${nextYear}-${nextMonthStr}-01T00:00:00+05:30`);
    return { startOfCurrentMonthUtc, startOfNextMonthUtc };
}
//# sourceMappingURL=timezone.util.js.map