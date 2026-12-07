import { useState } from 'react';
import { Clock, MagnifyingGlass, WhatsappLogo } from '@phosphor-icons/react';
import {
    RESERVATION_STATUS_STYLES,
    buildWhatsappHref,
    formatDateTimeId,
    formatIdr,
    formatTanggal,
} from './formatters';

export default function StatusLookupSection({ hotelInfo }) {
    const [code, setCode] = useState('');
    const [contact, setContact] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [result, setResult] = useState(null);

    const handleLookup = async (e) => {
        e.preventDefault();
        const trimmedCode = code.trim().toUpperCase();
        const trimmedContact = contact.trim();
        if (!trimmedCode || !trimmedContact) return;

        setLoading(true);
        setError('');
        setResult(null);

        try {
            const url = `/api/v1/reservations/${encodeURIComponent(trimmedCode)}?contact=${encodeURIComponent(trimmedContact)}`;
            const response = await fetch(url, {
                headers: { Accept: 'application/json' },
            });
            const payload = await response.json();

            if (!response.ok) {
                setError(payload?.message || 'Reservasi tidak ditemukan atau data verifikasi tidak cocok.');
                return;
            }

            setResult(payload.data);
        } catch {
            setError('Gagal terhubung ke server. Silakan coba kembali.');
        } finally {
            setLoading(false);
        }
    };

    const waHref = result
        ? buildWhatsappHref(
            hotelInfo?.hotel_phone,
            `Halo ${hotelInfo?.hotel_name || 'Hotel Asri'}, saya ingin menanyakan status reservasi ${result.reservation_code}.`
        )
        : null;

    return (
        <section id="cek-status" className="border-t border-[#DCE3DF] bg-white py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="max-w-[65ch]">
                    <h2 className="text-3xl font-bold tracking-tight text-[#111815] sm:text-4xl">
                        Cek Status Reservasi
                    </h2>
                    <p className="mt-3 text-base leading-relaxed text-[#55635D]">
                        Masukkan kode reservasi beserta email atau 4 digit terakhir nomor WhatsApp yang didaftarkan saat pemesanan.
                    </p>
                </div>

                <form
                    onSubmit={handleLookup}
                    className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] p-5 md:grid-cols-12 md:items-end"
                >
                    <div className="flex flex-col gap-2 md:col-span-4">
                        <label htmlFor="lookup-code" className="text-sm font-semibold text-[#111815]">
                            Kode Reservasi
                        </label>
                        <input
                            id="lookup-code"
                            type="text"
                            required
                            placeholder="RES202612070001"
                            value={code}
                            onChange={(e) => setCode(e.target.value)}
                            className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 font-mono text-sm uppercase text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                        />
                    </div>

                    <div className="flex flex-col gap-2 md:col-span-5">
                        <label htmlFor="lookup-contact" className="text-sm font-semibold text-[#111815]">
                            Email atau 4 Digit Terakhir No. HP
                        </label>
                        <input
                            id="lookup-contact"
                            type="text"
                            required
                            placeholder="nama@email.com atau 5678"
                            value={contact}
                            onChange={(e) => setContact(e.target.value)}
                            className="w-full rounded-xl border border-[#B8C4BE] bg-white px-3.5 py-2.5 text-sm text-[#111815] placeholder-[#7A8882] focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/20"
                        />
                    </div>

                    <div className="md:col-span-3">
                        <button
                            type="submit"
                            disabled={loading}
                            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#134E3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#0E3C2D] active:scale-[0.98] disabled:opacity-60"
                        >
                            <MagnifyingGlass size={17} />
                            <span>{loading ? 'Mencari...' : 'Periksa Status'}</span>
                        </button>
                    </div>
                </form>

                {error && (
                    <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-3 text-sm text-[#991B1B]">
                        {error}
                    </div>
                )}

                {result && (
                    <div className="mt-6 rounded-2xl border border-[#DCE3DF] bg-[#F7F9F8] p-6">
                        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#DCE3DF] pb-4">
                            <div>
                                <div className="text-xs font-medium text-[#55635D]">Kode Reservasi</div>
                                <div className="mt-0.5 font-mono text-xl font-bold text-[#111815]">
                                    {result.reservation_code}
                                </div>
                                <div className="mt-1 text-sm text-[#55635D]">
                                    Atas nama {result.guest_name_masked}
                                </div>
                            </div>
                            <span
                                className={`inline-flex items-center rounded-full border px-4 py-1.5 text-xs font-semibold ${
                                    RESERVATION_STATUS_STYLES[result.status] || 'bg-white text-[#111815] border-[#DCE3DF]'
                                }`}
                            >
                                {result.status_label}
                            </span>
                        </div>

                        <div className="mt-5 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
                            <div>
                                <div className="text-xs text-[#55635D]">Tipe Kamar</div>
                                <div className="mt-1 text-sm font-semibold text-[#111815]">
                                    {result.room_type?.name}
                                    {result.room_number ? ` (Kamar ${result.room_number})` : ''}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-[#55635D]">Jadwal Menginap</div>
                                <div className="mt-1 text-sm font-semibold text-[#111815]">
                                    {formatTanggal(result.check_in_date)} - {formatTanggal(result.check_out_date)} ({result.nights} malam)
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-[#55635D]">Tambahan</div>
                                <div className="mt-1 text-sm font-medium text-[#111815]">
                                    {[
                                        result.include_extrabed ? 'Extra Bed' : null,
                                        result.include_breakfast ? 'Sarapan' : null,
                                    ].filter(Boolean).join(', ') || 'Tidak ada'}
                                </div>
                            </div>
                            <div>
                                <div className="text-xs text-[#55635D]">Total Estimasi (termasuk pajak & layanan)</div>
                                <div className="mt-1 font-mono text-base font-bold text-[#134E3A]">
                                    {formatIdr(result.pricing?.total_amount)}
                                </div>
                            </div>
                        </div>

                        {result.status === 'pending' && (result.expires_at || result.expires_at_label) && (
                            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BDD7CA] bg-[#E8F1ED] px-4 py-3 text-xs text-[#134E3A]">
                                <span className="inline-flex items-center gap-1.5 font-semibold">
                                    <Clock size={16} />
                                    Hold kamar aktif hingga {result.expires_at ? formatDateTimeId(result.expires_at) : result.expires_at_label} WIB
                                </span>
                                {waHref && (
                                    <a
                                        href={waHref}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-1.5 font-semibold underline underline-offset-4 hover:text-[#0E3C2D]"
                                    >
                                        <WhatsappLogo size={16} weight="fill" />
                                        <span>Hubungi Front Office</span>
                                    </a>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </section>
    );
}
