/**
 * Helper format tanggal & jam konsisten untuk seluruh UI dashboard:
 * - Tanggal: dd-mm-yyyy (07-12-2026)
 * - Jam: HH:mm 24-jam (19:30)
 * - Tanggal & Jam: dd-mm-yyyy HH:mm (07-12-2026 19:30)
 */

function parseDateValue(value) {
    if (!value) return null;

    if (value instanceof Date) {
        return Number.isNaN(value.getTime()) ? null : value;
    }

    const str = String(value).trim();
    if (!str) return null;

    // Jika format tanggal murni YYYY-MM-DD (hindari pergeseran timezone UTC -> lokal)
    const dateOnlyMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnlyMatch) {
        const [, y, m, d] = dateOnlyMatch;
        return new Date(Number(y), Number(m) - 1, Number(d));
    }

    // Jika format YYYY-MM-DD HH:mm(:ss) atau YYYY-MM-DDTHH:mm(:ss) tanpa timezone Z/+
    const localDtMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
    if (localDtMatch) {
        const [, y, m, d, hh, mm, ss = '0'] = localDtMatch;
        return new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    }

    const parsed = new Date(str);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function pad2(num) {
    return String(num).padStart(2, '0');
}

export function formatDateId(value, fallback = '-') {
    if (!value) return fallback;

    const str = String(value).trim();
    const ymdMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T00:00:00)/);
    if (ymdMatch) {
        return `${ymdMatch[3]}-${ymdMatch[2]}-${ymdMatch[1]}`;
    }

    const date = parseDateValue(value);
    if (!date) return fallback;

    return `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()}`;
}

export function formatTime24(value, fallback = '-') {
    if (!value) return fallback;

    const str = String(value).trim();
    const timeOnlyMatch = str.match(/^(\d{2}):(\d{2})(?::\d{2})?$/);
    if (timeOnlyMatch) {
        return `${timeOnlyMatch[1]}:${timeOnlyMatch[2]}`;
    }

    const date = parseDateValue(value);
    if (!date) return fallback;

    return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function formatDateTimeId(value, fallback = '-') {
    const date = parseDateValue(value);
    if (!date) return fallback;

    return `${pad2(date.getDate())}-${pad2(date.getMonth() + 1)}-${date.getFullYear()} ${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function toLocalDateTimeInput(value) {
    const date = parseDateValue(value);
    if (!date) return '';

    return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}
