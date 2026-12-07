import { StrictMode, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { motion, useReducedMotion } from 'framer-motion';
import {
    ArrowRight,
    Bed,
    CalendarBlank,
    Clock,
    Coffee,
    EnvelopeSimple,
    List,
    MapPin,
    Phone,
    ShieldCheck,
    Users,
    X,
} from '@phosphor-icons/react';
import BookingDrawer from './Booking/BookingDrawer';
import StatusLookupSection from './Booking/StatusLookupSection';
import {
    addDaysString,
    formatIdr,
    todayString,
} from './Booking/formatters';

function BookingPage() {
    const reduceMotion = useReducedMotion();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const [hotelInfo, setHotelInfo] = useState(null);
    const [checkIn, setCheckIn] = useState(todayString);
    const [checkOut, setCheckOut] = useState(() => addDaysString(todayString(), 1));
    const [guests, setGuests] = useState(2);

    const [appliedSearch, setAppliedSearch] = useState(() => ({
        check_in: todayString(),
        check_out: addDaysString(todayString(), 1),
        guests: 2,
    }));

    const [rooms, setRooms] = useState([]);
    const [meta, setMeta] = useState(null);
    const [loadingRooms, setLoadingRooms] = useState(true);
    const [fetchError, setFetchError] = useState('');
    const [selectedRoomType, setSelectedRoomType] = useState(null);

    useEffect(() => {
        fetch('/api/v1/hotel-info', { headers: { Accept: 'application/json' } })
            .then((res) => (res.ok ? res.json() : null))
            .then((payload) => {
                if (payload?.data) setHotelInfo(payload.data);
            })
            .catch(() => {});
    }, []);

    const fetchAvailability = useCallback(async (params) => {
        setLoadingRooms(true);
        setFetchError('');
        try {
            const query = new URLSearchParams({
                check_in: params.check_in,
                check_out: params.check_out,
                guests: String(params.guests),
            });
            const res = await fetch(`/api/v1/availability?${query.toString()}`, {
                headers: { Accept: 'application/json' },
            });
            const payload = await res.json();
            if (!res.ok) {
                setFetchError(payload?.message || 'Gagal memeriksa ketersediaan kamar.');
                setRooms([]);
                return;
            }
            setRooms(payload.data || []);
            setMeta(payload.meta || null);
        } catch {
            setFetchError('Tidak dapat terhubung ke server untuk memuat ketersediaan kamar.');
        } finally {
            setLoadingRooms(false);
        }
    }, []);

    useEffect(() => {
        fetchAvailability(appliedSearch);
    }, [appliedSearch, fetchAvailability]);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const nextParams = {
            check_in: checkIn,
            check_out: checkOut <= checkIn ? addDaysString(checkIn, 1) : checkOut,
            guests: Number(guests || 1),
        };
        setCheckOut(nextParams.check_out);
        setAppliedSearch(nextParams);

        const catalogEl = document.getElementById('kamar');
        if (catalogEl) {
            catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    };

    const handleCheckInChange = (val) => {
        setCheckIn(val);
        if (val && (!checkOut || checkOut <= val)) {
            setCheckOut(addDaysString(val, 1));
        }
    };

    const hotelName = hotelInfo?.hotel_name || 'Hotel Asri Jakarta';
    const holdHours = meta?.booking_hold_hours ?? hotelInfo?.booking_hold_hours ?? 6;
    const taxRate = meta?.tax_rate ?? hotelInfo?.tax_rate ?? 11;
    const serviceRate = meta?.service_charge_rate ?? hotelInfo?.service_charge_rate ?? 10;

    return (
        <div className="min-h-[100dvh] bg-[#F7F9F8] font-sans text-[#111815]">
            {/* Top Bar (1 line, <= 72px) */}
            <header className="sticky top-0 z-40 h-[72px] border-b border-[#DCE3DF] bg-[#F7F9F8]/90 backdrop-blur-md">
                <div className="mx-auto flex h-full max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
                    <a href="/booking" className="flex items-center gap-3">
                        <img
                            src="/mazer/images/logo/logo-hotel-asri.png"
                            alt={hotelName}
                            className="h-10 w-auto object-contain"
                        />
                    </a>

                    <nav className="hidden items-center gap-8 md:flex">
                        <a href="#kamar" className="text-sm font-medium text-[#55635D] transition hover:text-[#111815]">
                            Pilihan Kamar
                        </a>
                        <a href="#kebijakan" className="text-sm font-medium text-[#55635D] transition hover:text-[#111815]">
                            Kebijakan
                        </a>
                        <a href="#cek-status" className="text-sm font-medium text-[#55635D] transition hover:text-[#111815]">
                            Cek Status
                        </a>
                    </nav>

                    <div className="hidden items-center gap-3 md:flex">
                        <a
                            href="#kamar"
                            className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#134E3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E3C2D] active:scale-[0.98]"
                        >
                            <span>Pesan Kamar</span>
                            <ArrowRight size={16} />
                        </a>
                    </div>

                    <button
                        type="button"
                        onClick={() => setMobileMenuOpen((v) => !v)}
                        aria-label="Toggle navigasi"
                        className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE3DF] bg-white text-[#111815] md:hidden"
                    >
                        {mobileMenuOpen ? <X size={18} /> : <List size={18} />}
                    </button>
                </div>

                {mobileMenuOpen && (
                    <div className="border-b border-[#DCE3DF] bg-white px-4 py-4 md:hidden">
                        <div className="flex flex-col gap-3">
                            <a href="#kamar" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-[#111815]">
                                Pilihan Kamar
                            </a>
                            <a href="#kebijakan" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-[#111815]">
                                Kebijakan
                            </a>
                            <a href="#cek-status" onClick={() => setMobileMenuOpen(false)} className="text-sm font-medium text-[#111815]">
                                Cek Status
                            </a>
                        </div>
                    </div>
                )}
            </header>

            {/* Hero Section (Asymmetric Split, fits viewport, max 4 text elements) */}
            <section className="mx-auto max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8 lg:pt-16">
                <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
                    <motion.div
                        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45 }}
                        className="lg:col-span-6"
                    >
                        <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#134E3A]">
                            {hotelName}
                        </p>
                        <h1 className="mt-4 text-4xl font-bold leading-[1.12] tracking-tight text-[#111815] sm:text-5xl">
                            Kenyamanan tenang di tengah Jakarta Timur
                        </h1>
                        <p className="mt-4 max-w-[46ch] text-base leading-relaxed text-[#55635D]">
                            Pilih tipe kamar sesuai rencana menginap Anda, cek kuota secara langsung, dan dapatkan kode reservasi instan.
                        </p>

                        <form
                            onSubmit={handleSearchSubmit}
                            className="mt-8 rounded-2xl border border-[#DCE3DF] bg-white p-4 shadow-[0_12px_36px_rgba(17,24,21,0.06)]"
                        >
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="search-checkin" className="flex items-center gap-1.5 text-xs font-semibold text-[#111815]">
                                        <CalendarBlank size={14} className="text-[#134E3A]" />
                                        <span>Check-In</span>
                                    </label>
                                    <input
                                        id="search-checkin"
                                        type="date"
                                        min={todayString()}
                                        value={checkIn}
                                        onChange={(e) => handleCheckInChange(e.target.value)}
                                        className="w-full rounded-xl border border-[#B8C4BE] bg-[#F7F9F8] px-3 py-2 text-sm text-[#111815] focus:border-[#134E3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="search-checkout" className="flex items-center gap-1.5 text-xs font-semibold text-[#111815]">
                                        <CalendarBlank size={14} className="text-[#134E3A]" />
                                        <span>Check-Out</span>
                                    </label>
                                    <input
                                        id="search-checkout"
                                        type="date"
                                        min={addDaysString(checkIn, 1)}
                                        value={checkOut}
                                        onChange={(e) => setCheckOut(e.target.value)}
                                        className="w-full rounded-xl border border-[#B8C4BE] bg-[#F7F9F8] px-3 py-2 text-sm text-[#111815] focus:border-[#134E3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                    />
                                </div>

                                <div className="flex flex-col gap-1.5">
                                    <label htmlFor="search-guests" className="flex items-center gap-1.5 text-xs font-semibold text-[#111815]">
                                        <Users size={14} className="text-[#134E3A]" />
                                        <span>Tamu</span>
                                    </label>
                                    <select
                                        id="search-guests"
                                        value={guests}
                                        onChange={(e) => setGuests(Number(e.target.value))}
                                        className="w-full rounded-xl border border-[#B8C4BE] bg-[#F7F9F8] px-3 py-2 text-sm text-[#111815] focus:border-[#134E3A] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                                    >
                                        {[1, 2, 3, 4].map((n) => (
                                            <option key={n} value={n}>{n} Tamu</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#DCE3DF] pt-3">
                                <span className="text-xs text-[#55635D]">
                                    Check-in {hotelInfo?.checkin_time || '14:00'} | Check-out {hotelInfo?.checkout_time || '12:00'}
                                </span>
                                <button
                                    type="submit"
                                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#134E3A] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E3C2D] active:scale-[0.98]"
                                >
                                    <span>Cek Ketersediaan</span>
                                    <ArrowRight size={16} />
                                </button>
                            </div>
                        </form>
                    </motion.div>

                    <motion.div
                        initial={reduceMotion ? false : { opacity: 0, scale: 0.98 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={{ duration: 0.5, delay: 0.08 }}
                        className="lg:col-span-6"
                    >
                        <div className="overflow-hidden rounded-2xl border border-[#DCE3DF] bg-[#111815] shadow-[0_24px_60px_rgba(17,24,21,0.12)]">
                            <video
                                autoPlay
                                loop
                                muted
                                playsInline
                                poster="/images/room-types/sui.jpg"
                                className="aspect-[4/3] w-full object-cover"
                            >
                                <source src="/mazer/video/video_hotel_asri.mp4" type="video/mp4" />
                            </video>
                        </div>
                    </motion.div>
                </div>
            </section>

            {/* Room Catalog Section */}
            <section id="kamar" className="border-t border-[#DCE3DF] bg-white py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="max-w-[65ch]">
                        <h2 className="text-3xl font-bold tracking-tight text-[#111815] sm:text-4xl">
                            Pilihan Tipe Kamar
                        </h2>
                        <p className="mt-3 text-base leading-relaxed text-[#55635D]">
                            Menampilkan kuota langsung untuk {meta?.nights ?? 1} malam ({appliedSearch.guests} tamu). Tarif di bawah sudah memperhitungkan estimasi Service Charge {serviceRate}% dan PPN {taxRate}%.
                        </p>
                    </div>

                    {fetchError && (
                        <div className="mt-8 rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#991B1B]">
                            {fetchError}
                        </div>
                    )}

                    {loadingRooms ? (
                        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
                            {[1, 2, 3, 4].map((skeleton) => (
                                <div key={skeleton} className="animate-pulse overflow-hidden rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8]">
                                    <div className="aspect-[4/3] w-full bg-[#DCE3DF]" />
                                    <div className="space-y-3 p-6">
                                        <div className="h-5 w-1/3 rounded bg-[#DCE3DF]" />
                                        <div className="h-4 w-2/3 rounded bg-[#DCE3DF]" />
                                        <div className="h-10 w-full rounded-xl bg-[#DCE3DF]" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : rooms.length === 0 ? (
                        <div className="mt-10 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] p-10 text-center">
                            <p className="text-base font-semibold text-[#111815]">
                                Belum ada tipe kamar yang tersedia pada tanggal ini.
                            </p>
                            <p className="mt-2 text-sm text-[#55635D]">
                                Coba ubah tanggal check-in atau check-out pada formulir pencarian di atas.
                            </p>
                        </div>
                    ) : (
                        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2">
                            {rooms.map((room, idx) => {
                                const isAvailable = room.available_rooms > 0 && room.fits_guests;
                                const isFeaturedFirst = idx === 0 && rooms.length % 2 === 1;

                                return (
                                    <motion.article
                                        key={room.id}
                                        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                                        whileInView={{ opacity: 1, y: 0 }}
                                        viewport={{ once: true, amount: 0.15 }}
                                        transition={{ duration: 0.35 }}
                                        className={`flex flex-col overflow-hidden rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] ${
                                            isFeaturedFirst ? 'md:col-span-2 md:grid md:grid-cols-12' : ''
                                        }`}
                                    >
                                        <div className={isFeaturedFirst ? 'md:col-span-6' : ''}>
                                            <img
                                                src={room.image_url || '/images/room-types/std.jpg'}
                                                alt={room.name}
                                                className="aspect-[4/3] h-full w-full object-cover"
                                                loading="lazy"
                                            />
                                        </div>

                                        <div className={`flex flex-1 flex-col justify-between p-6 ${isFeaturedFirst ? 'md:col-span-6 md:p-8' : ''}`}>
                                            <div>
                                                <div className="flex flex-wrap items-center justify-between gap-2">
                                                    <h3 className="text-xl font-bold text-[#111815]">{room.name}</h3>
                                                    <span
                                                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                                            isAvailable
                                                                ? 'bg-[#E8F1ED] text-[#134E3A]'
                                                                : 'bg-[#EEF2F0] text-[#55635D]'
                                                        }`}
                                                    >
                                                        {!room.fits_guests
                                                            ? `Maks. ${room.max_capacity} tamu`
                                                            : room.available_rooms > 0
                                                                ? `Tersisa ${room.available_rooms} kamar`
                                                                : 'Penuh'}
                                                    </span>
                                                </div>

                                                <p className="mt-2 text-sm leading-relaxed text-[#55635D]">
                                                    {room.description}
                                                </p>

                                                <div className="mt-4 flex flex-wrap gap-2">
                                                    <span className="inline-flex items-center gap-1 rounded-full border border-[#DCE3DF] bg-white px-3 py-1 text-xs font-medium text-[#111815]">
                                                        <Users size={13} className="text-[#134E3A]" />
                                                        Maks. {room.max_capacity} tamu
                                                    </span>
                                                    {room.breakfast_included && (
                                                        <span className="inline-flex items-center gap-1 rounded-full border border-[#BDD7CA] bg-[#E8F1ED] px-3 py-1 text-xs font-medium text-[#134E3A]">
                                                            <Coffee size={13} />
                                                            Termasuk Sarapan
                                                        </span>
                                                    )}
                                                    {(room.facilities || []).slice(0, 4).map((facility) => (
                                                        <span
                                                            key={facility}
                                                            className="rounded-full border border-[#DCE3DF] bg-white px-3 py-1 text-xs text-[#55635D]"
                                                        >
                                                            {facility}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="mt-6 flex flex-wrap items-end justify-between gap-4 border-t border-[#DCE3DF] pt-5">
                                                <div>
                                                    <div className="text-xs text-[#55635D]">Tarif dasar per malam</div>
                                                    <div className="font-mono text-xl font-bold text-[#111815]">
                                                        {formatIdr(room.base_price)}
                                                    </div>
                                                    <div className="mt-0.5 text-xs text-[#55635D]">
                                                        Estimasi {room.pricing?.nights ?? 1} malam (+service & pajak):{' '}
                                                        <span className="font-mono font-semibold text-[#134E3A]">
                                                            {formatIdr(room.pricing?.total_amount)}
                                                        </span>
                                                    </div>
                                                </div>

                                                <button
                                                    type="button"
                                                    disabled={!isAvailable}
                                                    onClick={() => setSelectedRoomType(room)}
                                                    className="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#134E3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E3C2D] active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#DCE3DF] disabled:text-[#55635D]"
                                                >
                                                    <span>{isAvailable ? 'Pilih Kamar' : 'Tidak Tersedia'}</span>
                                                    {isAvailable && <ArrowRight size={15} />}
                                                </button>
                                            </div>
                                        </div>
                                    </motion.article>
                                );
                            })}
                        </div>
                    )}
                </div>
            </section>

            {/* Policy & Stay Details Bento Grid (4 cells, varied visual treatment) */}
            <section id="kebijakan" className="border-t border-[#DCE3DF] bg-[#F7F9F8] py-20">
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                    <div className="max-w-[65ch]">
                        <h2 className="text-3xl font-bold tracking-tight text-[#111815] sm:text-4xl">
                            Ketentuan Menginap
                        </h2>
                        <p className="mt-3 text-base leading-relaxed text-[#55635D]">
                            Informasi ringkas seputar batas penahanan kamar, jadwal kedatangan, dan layanan tambahan sebelum tiba di hotel.
                        </p>
                    </div>

                    <div className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-12">
                        <div className="flex flex-col justify-between rounded-2xl bg-[#134E3A] p-7 text-white md:col-span-5">
                            <Clock size={26} />
                            <div className="mt-8">
                                <div className="font-mono text-3xl font-bold">{holdHours} Jam Hold</div>
                                <p className="mt-2 text-sm leading-relaxed text-white/85">
                                    Setiap reservasi online otomatis menahan kuota kamar selama {holdHours} jam sambil menunggu konfirmasi bersama Front Office.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3DF] bg-white p-7 md:col-span-7">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#134E3A]">
                                <ShieldCheck size={20} />
                                <span>Jadwal & Pembatalan</span>
                            </div>
                            <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
                                <div>
                                    <div className="text-xs text-[#55635D]">Check-In</div>
                                    <div className="mt-1 font-mono text-2xl font-bold text-[#111815]">
                                        {hotelInfo?.checkin_time || '14:00'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-[#55635D]">Check-Out</div>
                                    <div className="mt-1 font-mono text-2xl font-bold text-[#111815]">
                                        {hotelInfo?.checkout_time || '12:00'}
                                    </div>
                                </div>
                                <div>
                                    <div className="text-xs text-[#55635D]">Batas Pembatalan</div>
                                    <div className="mt-1 font-mono text-2xl font-bold text-[#111815]">
                                        H-{hotelInfo?.cancellation_days ?? 3}
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col justify-between rounded-2xl border border-[#DCE3DF] bg-white p-7 md:col-span-7">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#134E3A]">
                                <Bed size={20} />
                                <span>Layanan Tambahan Opsional</span>
                            </div>
                            <p className="mt-4 text-sm leading-relaxed text-[#55635D]">
                                Anda dapat menambahkan Extra Bed ({formatIdr(meta?.extrabed_price ?? 200000)}/malam) maupun paket Sarapan ({formatIdr(meta?.breakfast_price ?? 150000)}/malam) langsung saat mengisi formulir kamar.
                            </p>
                        </div>

                        <div className="flex flex-col justify-between overflow-hidden rounded-2xl border border-[#DCE3DF] bg-[#E8F1ED] p-7 md:col-span-5">
                            <div className="flex items-center gap-2 text-sm font-semibold text-[#134E3A]">
                                <Coffee size={20} />
                                <span>Transparansi Biaya</span>
                            </div>
                            <p className="mt-4 text-sm leading-relaxed text-[#111815]">
                                Rincian sewa kamar, layanan tambahan, Service Charge {serviceRate}%, serta PPN {taxRate}% dihitung langsung sebelum konfirmasi.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Lookup Status Section */}
            <StatusLookupSection hotelInfo={hotelInfo} />

            {/* Footer */}
            <footer className="border-t border-[#DCE3DF] bg-[#F7F9F8] py-12">
                <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-4 sm:px-6 md:flex-row md:items-center lg:px-8">
                    <div className="space-y-2">
                        <img
                            src="/mazer/images/logo/logo-hotel-asri.png"
                            alt={hotelName}
                            className="h-9 w-auto object-contain"
                        />
                        <div className="flex items-start gap-2 pt-2 text-sm text-[#55635D]">
                            <MapPin size={17} className="mt-0.5 shrink-0 text-[#134E3A]" />
                            <span>{hotelInfo?.hotel_address || 'Jl. Raya Condet No. 1, Balekambang, Kramat Jati, Jakarta Timur'}</span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 text-sm text-[#55635D] md:items-end">
                        <div className="flex flex-wrap gap-5">
                            {hotelInfo?.hotel_phone && (
                                <span className="inline-flex items-center gap-1.5">
                                    <Phone size={15} className="text-[#134E3A]" />
                                    {hotelInfo.hotel_phone}
                                </span>
                            )}
                            {hotelInfo?.hotel_email && (
                                <span className="inline-flex items-center gap-1.5">
                                    <EnvelopeSimple size={15} className="text-[#134E3A]" />
                                    {hotelInfo.hotel_email}
                                </span>
                            )}
                        </div>
                        <a href="/" className="text-xs font-semibold text-[#134E3A] hover:underline">
                            Portal Staf Hotel
                        </a>
                    </div>
                </div>
            </footer>

            {/* Slide-Over Booking Drawer */}
            <BookingDrawer
                roomType={selectedRoomType}
                searchParams={appliedSearch}
                meta={meta}
                hotelInfo={hotelInfo}
                onClose={() => setSelectedRoomType(null)}
                onBooked={() => fetchAvailability(appliedSearch)}
            />
        </div>
    );
}

const mountNode = document.getElementById('booking-root');
if (mountNode) {
    createRoot(mountNode).render(
        <StrictMode>
            <BookingPage />
        </StrictMode>
    );
}
