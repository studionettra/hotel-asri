import { useState } from 'react';
import { Link } from '@inertiajs/react';
import axios from 'axios';
import AppLayout from '@/Layouts/AppLayout';
import DatePicker from '@/Components/DatePicker';

function nextDayStr(dateStr) {
    if (!dateStr) return '';
    const [y, m, d] = String(dateStr).substring(0, 10).split('-').map(Number);
    if (!y || !m || !d) return '';
    const next = new Date(y, m - 1, d + 1);
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
}

export default function Calendar() {
    const [checkIn, setCheckIn]   = useState('');
    const [checkOut, setCheckOut] = useState('');
    const [results, setResults]   = useState([]);
    const [loading, setLoading]   = useState(false);
    const [searched, setSearched] = useState(false);
    const [error, setError]       = useState('');

    async function search(e) {
        e.preventDefault();
        setError('');
        if (!checkIn || !checkOut || checkOut <= checkIn) {
            setError('Tanggal Check-Out harus setelah tanggal Check-In.');
            return;
        }
        setLoading(true);
        try {
            const res = await axios.get(route('availability.search'), { params: { check_in: checkIn, check_out: checkOut } });
            setResults(res.data);
            setSearched(true);
        } catch {
            setError('Gagal memuat data ketersediaan kamar. Silakan coba lagi.');
        } finally {
            setLoading(false);
        }
    }

    const nights = (() => {
        if (!checkIn || !checkOut) return 0;
        const [y1, m1, d1] = checkIn.split('-').map(Number);
        const [y2, m2, d2] = checkOut.split('-').map(Number);
        if (!y1 || !m1 || !d1 || !y2 || !m2 || !d2) return 0;
        return Math.max(0, Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000));
    })();

    return (
        <AppLayout title="Cek Ketersediaan" breadcrumbs={[
            { label: 'Dashboard', href: route('dashboard') },
            { label: 'Reservasi', href: route('reservations.index') },
            { label: 'Ketersediaan' },
        ]}>
            <div className="row">
                <div className="col-md-8 mx-auto">
                    <div className="card">
                        <div className="card-header"><h4 className="card-title">Cek Ketersediaan Kamar</h4></div>
                        <div className="card-body">
                            <form onSubmit={search} className="row g-3 align-items-end">
                                <div className="col-md-4">
                                    <label className="form-label">Check In</label>
                                    <DatePicker className="form-control" value={checkIn}
                                        onChange={e => {
                                            const val = e.target.value;
                                            setCheckIn(val);
                                            if (checkOut && val >= checkOut) {
                                                setCheckOut(nextDayStr(val));
                                            }
                                        }} required />
                                </div>
                                <div className="col-md-4">
                                    <label className="form-label">Check Out</label>
                                    <DatePicker className="form-control" value={checkOut}
                                        min={nextDayStr(checkIn)}
                                        onChange={e => setCheckOut(e.target.value)} required />
                                </div>
                                <div className="col-md-4">
                                    <button type="submit" className="btn btn-primary w-100" disabled={loading}>
                                        {loading ? 'Mencari...' : 'Cek Ketersediaan'}
                                    </button>
                                </div>
                            </form>

                            {error && <div className="alert alert-danger mt-3 mb-0 py-2 small">{error}</div>}

                            {nights > 0 && (
                                <p className="mt-2 text-muted small">{nights} malam</p>
                            )}

                            {searched && (
                                <div className="mt-4">
                                    <h5>Hasil Ketersediaan</h5>
                                    <div className="row g-3">
                                        {results.map(rt => (
                                            <div className="col-md-4" key={rt.id}>
                                                <div className={`card border-${rt.available > 0 ? 'success' : 'danger'}`}>
                                                    <div className="card-body text-center">
                                                        <h5 className="card-title">{rt.name}</h5>
                                                        <span className="badge bg-primary mb-2">{rt.code}</span>
                                                        <div className="d-flex justify-content-around mt-2">
                                                            <div>
                                                                <div className="fs-4 fw-bold text-success">{rt.available}</div>
                                                                <small className="text-muted">Tersedia</small>
                                                            </div>
                                                            <div>
                                                                <div className="fs-4 fw-bold text-danger">{rt.occupied}</div>
                                                                <small className="text-muted">Terisi</small>
                                                            </div>
                                                            <div>
                                                                <div className="fs-4 fw-bold">{rt.total}</div>
                                                                <small className="text-muted">Total</small>
                                                            </div>
                                                        </div>
                                                        {rt.available > 0 ? (
                                                            <Link
                                                                href={route('availability.index', { check_in: checkIn, check_out: checkOut })}
                                                                className="btn btn-sm btn-success mt-3 w-100"
                                                            >
                                                                Buat Reservasi
                                                            </Link>
                                                        ) : (
                                                            <div className="alert alert-danger mt-3 mb-0 py-1 small">Penuh</div>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
