export function formatIdr(value) {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(Number(value || 0));
}

export function formatTanggal(dateStr) {
    if (!dateStr) return '-';
    const clean = String(dateStr).trim();
    const ymdMatch = clean.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (ymdMatch) {
        return `${ymdMatch[3]}-${ymdMatch[2]}-${ymdMatch[1]}`;
    }
    const parsed = new Date(clean);
    if (Number.isNaN(parsed.getTime())) return clean;
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    return `${dd}-${mm}-${parsed.getFullYear()}`;
}

export function formatDateTimeId(value) {
    if (!value) return '-';
    const parsed = new Date(value);
    if (Number.isNaN(parsed.getTime())) return String(value);
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const hh = String(parsed.getHours()).padStart(2, '0');
    const min = String(parsed.getMinutes()).padStart(2, '0');
    return `${dd}-${mm}-${parsed.getFullYear()} ${hh}:${min}`;
}

export function todayString() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

export function addDaysString(dateStr, days = 1) {
    const clean = String(dateStr || todayString()).substring(0, 10);
    const [y, m, d] = clean.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, (d || 1) + days);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

export function calculateLocalPricing({
    basePrice,
    nights,
    breakfastIncluded,
    includeExtrabed,
    includeBreakfast,
    extrabedPrice = 200000,
    breakfastPrice = 150000,
    serviceChargeRate = 10,
    taxRate = 11,
}) {
    const safeNights = Math.max(1, Number(nights || 1));
    const roomSubtotal = Math.round(safeNights * Number(basePrice || 0));
    const extrabedSubtotal = includeExtrabed ? Math.round(safeNights * Number(extrabedPrice)) : 0;
    const breakfastSubtotal = includeBreakfast && !breakfastIncluded ? Math.round(safeNights * Number(breakfastPrice)) : 0;
    const subtotal = roomSubtotal + extrabedSubtotal + breakfastSubtotal;
    const serviceChargeAmount = Math.round(subtotal * (Number(serviceChargeRate) / 100));
    const taxAmount = Math.round(subtotal * (Number(taxRate) / 100));
    const totalAmount = subtotal + serviceChargeAmount + taxAmount;

    return {
        nights: safeNights,
        roomSubtotal,
        extrabedSubtotal,
        breakfastSubtotal,
        subtotal,
        serviceChargeAmount,
        taxAmount,
        totalAmount,
    };
}

export function buildWhatsappHref(phone, text = '') {
    const digits = String(phone || '').replace(/\D/g, '');
    if (!digits) return null;
    const normalized = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
    const query = text ? `?text=${encodeURIComponent(text)}` : '';
    return `https://wa.me/${normalized}${query}`;
}

export const RESERVATION_STATUS_STYLES = {
    pending: 'bg-[#E8F1ED] text-[#134E3A] border-[#BDD7CA]',
    confirmed: 'bg-[#134E3A] text-white border-[#134E3A]',
    checked_in: 'bg-[#111815] text-white border-[#111815]',
    checked_out: 'bg-[#EEF2F0] text-[#55635D] border-[#DCE3DF]',
    cancelled: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
    no_show: 'bg-[#FEF2F2] text-[#991B1B] border-[#FECACA]',
};
