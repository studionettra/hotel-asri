import { useEffect, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import {
    Bed,
    Check,
    CheckCircle,
    Clock,
    Coffee,
    Copy,
    WhatsappLogo,
    X,
} from '@phosphor-icons/react';
import {
    buildWhatsappHref,
    calculateLocalPricing,
    formatDateTimeId,
    formatIdr,
    formatTanggal,
} from './formatters';

function useCountdown(isoTarget) {
    const [remaining, setRemaining] = useState('');

    useEffect(() => {
        if (!isoTarget) {
            setRemaining('');
            return;
        }

        const update = () => {
            const diffMs = new Date(isoTarget).getTime() - Date.now();
            if (Number.isNaN(diffMs) || diffMs <= 0) {
                setRemaining('Kedaluwarsa');
                return;
            }
            const totalSeconds = Math.floor(diffMs / 1000);
            const hrs = Math.floor(totalSeconds / 3600);
            const mins = Math.floor((totalSeconds % 3600) / 60);
            const secs = totalSeconds % 60;
            setRemaining(
                `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
            );
        };

        update();
        const timer = setInterval(update, 1000);
        return () => clearInterval(timer);
    }, [isoTarget]);

    return remaining;
}

export default function BookingDrawer({
    roomType,
    searchParams,
    meta,
    hotelInfo,
    onClose,
    onBooked,
}) {
    const reduceMotion = useReducedMotion();
    const [includeExtrabed, setIncludeExtrabed] = useState(false);
    const [includeBreakfast, setIncludeBreakfast] = useState(false);
    const [guest, setGuest] = useState({
        full_name: '',
        id_type: 'ktp',
        id_number: '',
        phone: '',
        email: '',
        address: '',
    });
    const [specialRequest, setSpecialRequest] = useState('');
    const [honeypot, setHoneypot] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errors, setErrors] = useState({});
    const [serverError, setServerError] = useState('');
    const [createdReservation, setCreatedReservation] = useState(null);
    const [copied, setCopied] = useState(false);

    const countdown = useCountdown(createdReservation?.expires_at);

    useEffect(() => {
        if (!roomType) return;
        const handleKey = (e) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', handleKey);
        return () => window.removeEventListener('keydown', handleKey);
    }, [roomType, onClose]);

    useEffect(() => {
        setIncludeExtrabed(false);
        setIncludeBreakfast(false);
        setErrors({});
        setServerError('');
        setCreatedReservation(null);
        setCopied(false);
    }, [roomType?.id]);

    if (!roomType) return null;

    const pricing = calculateLocalPricing({
        basePrice: roomType.base_price,
        nights: meta?.nights ?? 1,
        breakfastIncluded: roomType.breakfast_included,
        includeExtrabed,
        includeBreakfast,
        extrabedPrice: meta?.extrabed_price ?? 200000,
        breakfastPrice: meta?.breakfast_price ?? 150000,
        serviceChargeRate: meta?.service_charge_rate ?? 10,
        taxRate: meta?.tax_rate ?? 11,
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setErrors({});
        setServerError('');

        try {
            const response = await fetch('/api/v1/reservations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                },
                body: JSON.stringify({
                    website_url: honeypot,
                    room_type_id: roomType.id,
                    check_in: searchParams.check_in,
                    check_out: searchParams.check_out,
                    guests: Number(searchParams.guests),
                    include_extrabed: includeExtrabed,
                    include_breakfast: includeBreakfast,
                    special_request: specialRequest || null,
                    guest,
                }),
            });

            const payload = await response.json();

            if (!response.ok) {
                if (payload?.errors) {
                    setErrors(payload.errors);
                }
                setServerError(payload?.message || 'Pemesanan tidak dapat diproses. Periksa kembali data Anda.');
                if (response.status === 409) {
                    onBooked?.();
                }
                return;
            }

            setCreatedReservation(payload.data);
            onBooked?.();
        } catch {
            setServerError('Terjadi gangguan koneksi ke server. Silakan coba beberapa saat lagi.');
        } finally {
            setSubmitting(false);
        }
    };

    const copyCode = async () => {
        if (!createdReservation?.reservation_code) return;
        try {
            await navigator.clipboard.writeText(createdReservation.reservation_code);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // Clipboard tidak tersedia
        }
    };

    const waHref = createdReservation
        ? buildWhatsappHref(
            hotelInfo?.hotel_phone,
            `Halo ${hotelInfo?.hotel_name || 'Hotel Asri'}, saya ingin mengonfirmasi reservasi ${createdReservation.reservation_code} untuk tipe kamar ${createdReservation.room_type?.name} (${formatTanggal(createdReservation.check_in_date)} - ${formatTanggal(createdReservation.check_out_date)}).`
        )
        : null;

    const fieldError = (key) => (Array.isArray(errors[key]) ? errors[key][0] : errors[key]);

    return (
        <AnimatePresence>
            <div className="fixed inset-0 z-50 flex justify-end">
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.2 }}
                    onClick={onClose}
                    className="fixed inset-0 bg-[#111815]/50 backdrop-blur-[2px]"
                    aria-hidden="true"
                />

                <motion.aside
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Reservasi ${roomType.name}`}
                    initial={reduceMotion ? { opacity: 0 } : { x: '100%' }}
                    animate={reduceMotion ? { opacity: 1 } : { x: 0 }}
                    exit={reduceMotion ? { opacity: 0 } : { x: '100%' }}
                    transition={{ type: 'spring', stiffness: 280, damping: 30 }}
                    className="relative z-10 flex h-full w-full max-w-2xl flex-col bg-[#F7F9F8] shadow-2xl"
                >
                    <div className="flex items-center justify-between border-b border-[#DCE3DF] bg-white px-6 py-4">
                        <div>
                            <h2 className="text-lg font-bold tracking-tight text-[#111815]">
                                {createdReservation ? 'Reservasi Dibuat' : `Pesan ${roomType.name}`}
                            </h2>
                            <p className="text-xs text-[#55635D]">
                                {formatTanggal(searchParams.check_in)} s/d {formatTanggal(searchParams.check_out)} ({pricing.nights} malam, {searchParams.guests} tamu)
                            </p>
                        </div>
                        <button
                            type="button"
                            onClick={onClose}
                            aria-label="Tutup panel pemesanan"
                            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE3DF] bg-white text-[#111815] transition hover:bg-[#EEF2F0]"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto p-6">
                        {createdReservation ? (
                            <div className="space-y-6">
                                <div className="rounded-2xl border border-[#BDD7CA] bg-[#E8F1ED] p-6">
                                    <div className="flex items-start gap-3">
                                        <CheckCircle size={26} weight="fill" className="mt-0.5 shrink-0 text-[#134E3A]" />
                                        <div className="min-w-0 flex-1">
                                            <p className="text-sm font-semibold text-[#134E3A]">
                                                {createdReservation.status_label}
                                            </p>
                                            <p className="mt-1 text-sm text-[#111815]">
                                                Kamar sementara ditahan untuk Anda. Simpan kode reservasi berikut dan hubungi Front Office sebelum batas waktu berakhir.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#DCE3DF] bg-white px-4 py-3">
                                        <div>
                                            <div className="text-xs font-medium text-[#55635D]">Kode Reservasi</div>
                                            <div className="font-mono text-xl font-semibold tracking-tight text-[#111815]">
                                                {createdReservation.reservation_code}
                                            </div>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={copyCode}
                                            className="inline-flex items-center gap-2 rounded-full border border-[#DCE3DF] bg-[#F7F9F8] px-4 py-2 text-xs font-semibold text-[#111815] transition hover:bg-[#EEF2F0]"
                                        >
                                            {copied ? <Check size={15} className="text-[#134E3A]" /> : <Copy size={15} />}
                                            <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
                                        </button>
                                    </div>

                                    {(createdReservation.expires_at || createdReservation.expires_at_label) && (
                                        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-[#134E3A]">
                                            <span className="inline-flex items-center gap-1.5 font-medium">
                                                <Clock size={15} />
                                                Batas Hold s/d {createdReservation.expires_at ? formatDateTimeId(createdReservation.expires_at) : createdReservation.expires_at_label} WIB
                                            </span>
                                            {countdown && (
                                                <span className="rounded-full bg-white px-3 py-1 font-mono font-semibold text-[#134E3A]">
                                                    Sisa waktu: {countdown}
                                                </span>
                                            )}
                                        </div>
                                    )}
                                </div>

                                <div className="rounded-2xl border border-[#DCE3DF] bg-white p-6">
                                    <h3 className="text-sm font-bold text-[#111815]">Rincian Pemesanan</h3>
                                    <dl className="mt-4 space-y-2.5 text-sm">
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#55635D]">Tipe Kamar</dt>
                                            <dd className="font-semibold text-[#111815]">{createdReservation.room_type?.name}</dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#55635D]">Periode</dt>
                                            <dd className="font-medium text-[#111815]">
                                                {formatTanggal(createdReservation.check_in_date)} - {formatTanggal(createdReservation.check_out_date)} ({createdReservation.nights} malam)
                                            </dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#55635D]">Sewa Kamar</dt>
                                            <dd className="font-mono text-[#111815]">{formatIdr(createdReservation.pricing?.room_subtotal)}</dd>
                                        </div>
                                        {Number(createdReservation.pricing?.extrabed_subtotal) > 0 && (
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[#55635D]">Extra Bed</dt>
                                                <dd className="font-mono text-[#111815]">{formatIdr(createdReservation.pricing?.extrabed_subtotal)}</dd>
                                            </div>
                                        )}
                                        {Number(createdReservation.pricing?.breakfast_subtotal) > 0 && (
                                            <div className="flex justify-between gap-4">
                                                <dt className="text-[#55635D]">Sarapan</dt>
                                                <dd className="font-mono text-[#111815]">{formatIdr(createdReservation.pricing?.breakfast_subtotal)}</dd>
                                            </div>
                                        )}
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#55635D]">Service Charge (10%)</dt>
                                            <dd className="font-mono text-[#111815]">{formatIdr(createdReservation.pricing?.service_charge_amount)}</dd>
                                        </div>
                                        <div className="flex justify-between gap-4">
                                            <dt className="text-[#55635D]">PPN</dt>
                                            <dd className="font-mono text-[#111815]">{formatIdr(createdReservation.pricing?.tax_amount)}</dd>
                                        </div>
                                        <div className="flex justify-between gap-4 border-t border-[#DCE3DF] pt-3 text-base font-bold">
                                            <dt className="text-[#111815]">Total Estimasi</dt>
                                            <dd className="font-mono text-[#134E3A]">{formatIdr(createdReservation.pricing?.total_amount)}</dd>
                                        </div>
                                    </dl>
                                </div>

                                <div className="flex flex-wrap gap-3">
                                    {waHref && (
                                        <a
                                            href={waHref}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#134E3A] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#0E3C2D] active:scale-[0.98]"
                                        >
                                            <WhatsappLogo size={18} weight="fill" />
                                            <span>Konfirmasi via WhatsApp</span>
                                        </a>
                                    )}
                                    <button
                                        type="button"
                                        onClick={onClose}
                                        className="inline-flex items-center justify-center rounded-full border border-[#DCE3DF] bg-white px-6 py-3 text-sm font-semibold text-[#111815] transition hover:bg-[#EEF2F0]"
                                    >
                                        Selesai
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <form id="public-booking-form" onSubmit={handleSubmit} className="space-y-6">
                                {serverError && (
                                    <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
                                        {serverError}
                                    </div>
                                )}

                                {/* Ringkasan & Add-on */}
                                <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5">
                                    <div className="flex items-center gap-4">
                                        {roomType.image_url && (
                                            <img
                                                src={roomType.image_url}
                                                alt={roomType.name}
                                                className="h-16 w-24 shrink-0 rounded-xl object-cover"
                                            />
                                        )}
                                        <div className="min-w-0 flex-1">
                                            <div className="text-base font-bold text-[#111815]">{roomType.name}</div>
                                            <div className="mt-0.5 text-xs text-[#55635D]">
                                                Maks. {roomType.max_capacity} tamu | {formatIdr(roomType.base_price)} / malam
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-4 grid grid-cols-1 gap-3 border-t border-[#DCE3DF] pt-4 sm:grid-cols-2">
                                        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#DCE3DF] bg-[#F7F9F8] p-3 transition hover:border-[#134E3A]">
                                            <input
                                                type="checkbox"
                                                checked={includeExtrabed}
                                                onChange={(e) => setIncludeExtrabed(e.target.checked)}
                                                className="mt-1 h-4 w-4 accent-[#134E3A]"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#111815]">
                                                    <Bed size={16} className="text-[#134E3A]" />
                                                    <span>Extra Bed</span>
                                                </div>
                                                <div className="text-xs text-[#55635D]">
                                                    +{formatIdr(meta?.extrabed_price ?? 200000)} / malam
                                                </div>
                                            </div>
                                        </label>

                                        <label
                                            className={`flex items-start gap-3 rounded-xl border border-[#DCE3DF] p-3 transition ${
                                                roomType.breakfast_included
                                                    ? 'bg-[#E8F1ED]/60 cursor-default'
                                                    : 'cursor-pointer bg-[#F7F9F8] hover:border-[#134E3A]'
                                            }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={roomType.breakfast_included || includeBreakfast}
                                                disabled={roomType.breakfast_included}
                                                onChange={(e) => setIncludeBreakfast(e.target.checked)}
                                                className="mt-1 h-4 w-4 accent-[#134E3A]"
                                            />
                                            <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 text-sm font-semibold text-[#111815]">
                                                    <Coffee size={16} className="text-[#134E3A]" />
                                                    <span>Sarapan</span>
                                                </div>
                                                <div className="text-xs text-[#55635D]">
                                                    {roomType.breakfast_included
                                                        ? 'Sudah termasuk dalam kamar'
                                                        : `+${formatIdr(meta?.breakfast_price ?? 150000)} / malam`}
                                                </div>
                                            </div>
                                        </label>
                                    </div>

                                    <dl className="mt-4 space-y-2 border-t border-[#DCE3DF] pt-4 text-sm">
                                        <div className="flex justify-between">
                                            <dt className="text-[#55635D]">Kamar ({pricing.nights} malam)</dt>
                                            <dd className="font-mono text-[#111815]">{formatIdr(pricing.roomSubtotal)}</dd>
                                        </div>
                                        {pricing.extrabedSubtotal > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-[#55635D]">Extra Bed ({pricing.nights} malam)</dt>
                                                <dd className="font-mono text-[#111815]">{formatIdr(pricing.extrabedSubtotal)}</dd>
                                            </div>
                                        )}
                                        {pricing.breakfastSubtotal > 0 && (
                                            <div className="flex justify-between">
                                                <dt className="text-[#55635D]">Sarapan ({pricing.nights} hari)</dt>
                                                <dd className="font-mono text-[#111815]">{formatIdr(pricing.breakfastSubtotal)}</dd>
                                            </div>
                                        )}
                                        <div className="flex justify-between">
                                            <dt className="text-[#55635D]">Service Charge ({meta?.service_charge_rate ?? 10}%)</dt>
                                            <dd className="font-mono text-[#111815]">{formatIdr(pricing.serviceChargeAmount)}</dd>
                                        </div>
                                        <div className="flex justify-between">
                                            <dt className="text-[#55635D]">PPN ({meta?.tax_rate ?? 11}%)</dt>
                                            <dd className="font-mono text-[#111815]">{formatIdr(pricing.taxAmount)}</dd>
                                        </div>
                                        <div className="flex justify-between border-t border-[#DCE3DF] pt-2.5 text-base font-bold">
                                            <dt className="text-[#111815]">Total Estimasi</dt>
                                            <dd className="font-mono text-[#134E3A]">{formatIdr(pricing.totalAmount)}</dd>
                                        </div>
                                    </dl>
                                </div>

                                {/* Form Data Tamu */}
                                <div className="rounded-2xl border border-[#DCE3DF] bg-white p-5 space-y-4">
                                    <h3 className="text-sm font-bold text-[#111815]">Data Tamu</h3>

                                    {/* Honeypot tersembunyi untuk anti-bot */}
                                    <div className="hidden" aria-hidden="true">
                                        <label htmlFor="website_url">Website</label>
                                        <input
                                            id="website_url"
                                            type="text"
                                            tabIndex={-1}
                                            autoComplete="off"
                                            value={honeypot}
                                            onChange={(e) => setHoneypot(e.target.value)}
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label htmlFor="guest-full-name" className="text-sm font-semibold text-[#111815]">
                                            Nama Lengkap *
                                        </label>
                                        <input
                                            id="guest-full-name"
                                            type="text"
                                            required
                                            placeholder="Sesuai kartu identitas"
                                            value={guest.full_name}
                                            onChange={(e) => setGuest({ ...guest, full_name: e.target.value })}
                                            className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                        />
                                        {fieldError('guest.full_name') && (
                                            <p className="text-xs text-[#991B1B]">{fieldError('guest.full_name')}</p>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                        <div className="flex flex-col gap-2">
                                            <label htmlFor="guest-id-type" className="text-sm font-semibold text-[#111815]">
                                                Jenis ID *
                                            </label>
                                            <select
                                                id="guest-id-type"
                                                value={guest.id_type}
                                                onChange={(e) => setGuest({ ...guest, id_type: e.target.value })}
                                                className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                            >
                                                <option value="ktp">KTP</option>
                                                <option value="passport">Passport</option>
                                                <option value="sim">SIM</option>
                                            </select>
                                        </div>

                                        <div className="flex flex-col gap-2 sm:col-span-2">
                                            <label htmlFor="guest-id-number" className="text-sm font-semibold text-[#111815]">
                                                Nomor Identitas *
                                            </label>
                                            <input
                                                id="guest-id-number"
                                                type="text"
                                                required
                                                placeholder="Contoh: 317509..."
                                                value={guest.id_number}
                                                onChange={(e) => setGuest({ ...guest, id_number: e.target.value })}
                                                className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                            />
                                            {fieldError('guest.id_number') && (
                                                <p className="text-xs text-[#991B1B]">{fieldError('guest.id_number')}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div className="flex flex-col gap-2">
                                            <label htmlFor="guest-phone" className="text-sm font-semibold text-[#111815]">
                                                No. WhatsApp / Telepon *
                                            </label>
                                            <input
                                                id="guest-phone"
                                                type="tel"
                                                required
                                                placeholder="0812..."
                                                value={guest.phone}
                                                onChange={(e) => setGuest({ ...guest, phone: e.target.value })}
                                                className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                            />
                                            {fieldError('guest.phone') && (
                                                <p className="text-xs text-[#991B1B]">{fieldError('guest.phone')}</p>
                                            )}
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            <label htmlFor="guest-email" className="text-sm font-semibold text-[#111815]">
                                                Email *
                                            </label>
                                            <input
                                                id="guest-email"
                                                type="email"
                                                required
                                                placeholder="nama@email.com"
                                                value={guest.email}
                                                onChange={(e) => setGuest({ ...guest, email: e.target.value })}
                                                className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                            />
                                            {fieldError('guest.email') && (
                                                <p className="text-xs text-[#991B1B]">{fieldError('guest.email')}</p>
                                            )}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label htmlFor="guest-address" className="text-sm font-semibold text-[#111815]">
                                            Alamat (Opsional)
                                        </label>
                                        <input
                                            id="guest-address"
                                            type="text"
                                            placeholder="Kota atau alamat domisili"
                                            value={guest.address}
                                            onChange={(e) => setGuest({ ...guest, address: e.target.value })}
                                            className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                        />
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <label htmlFor="special-request" className="text-sm font-semibold text-[#111815]">
                                            Permintaan Khusus (Opsional)
                                        </label>
                                        <textarea
                                            id="special-request"
                                            rows={2}
                                            placeholder="Misal: kamar tenang, perkiraan jam tiba"
                                            value={specialRequest}
                                            onChange={(e) => setSpecialRequest(e.target.value)}
                                            className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                        />
                                    </div>
                                </div>
                            </form>
                        )}
                    </div>

                    {!createdReservation && (
                        <div className="border-t border-[#DCE3DF] bg-white px-6 py-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <div className="text-xs text-[#55635D]">
                                        Hold otomatis selama {meta?.booking_hold_hours ?? 6} jam tanpa biaya di muka
                                    </div>
                                    <div className="font-mono text-base font-bold text-[#134E3A]">
                                        {formatIdr(pricing.totalAmount)}
                                    </div>
                                </div>
                                <button
                                    type="submit"
                                    form="public-booking-form"
                                    disabled={submitting}
                                    className="inline-flex items-center justify-center rounded-full bg-[#134E3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0E3C2D] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {submitting ? 'Memproses...' : 'Kirim Reservasi'}
                                </button>
                            </div>
                        </div>
                    )}
                </motion.aside>
            </div>
        </AnimatePresence>
    );
}
