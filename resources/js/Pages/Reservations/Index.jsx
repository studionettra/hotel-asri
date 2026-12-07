import { useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction } from '@/utils/confirm';

function formatTanggal(dateStr) {
    if (!dateStr) return '-';
    const s = String(dateStr).substring(0, 10);
    const [y, m, d] = s.split('-');
    const months = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agu','Sep','Okt','Nov','Des'];
    return `${parseInt(d)} ${months[parseInt(m) - 1]} ${y}`;
}

function formatHoldExpiry(isoStr) {
    if (!isoStr) return null;
    const d = new Date(isoStr);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleString('id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
}

const STATUS_COLORS = {
    pending: 'secondary', confirmed: 'primary', checked_in: 'success',
    checked_out: 'dark', cancelled: 'danger', no_show: 'warning',
};

const STATUS_LABELS = {
    pending: 'Pending', confirmed: 'Confirmed', checked_in: 'Check-In',
    checked_out: 'Check-Out', cancelled: 'Cancelled', no_show: 'No Show',
};

export default function Index({ reservations }) {
    const { auth } = usePage().props;
    const permissions = auth?.permissions ?? [];
    const canCreate = permissions.includes('reservation.create');
    const canUpdate = permissions.includes('reservation.update');
    const canCancel = permissions.includes('reservation.cancel');

    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState('');

    async function confirm(res) {
        const ok = await confirmAction({
            title: 'Konfirmasi Reservasi',
            text: `Konfirmasi reservasi ${res.reservation_code} agar siap untuk Check-In?`,
            confirmText: 'Ya, Konfirmasi',
            icon: 'question',
            confirmButtonColor: '#198754',
        });
        if (ok) {
            router.patch(route('reservations.confirm', res.id));
        }
    }

    async function cancel(res) {
        const ok = await confirmAction({
            title: 'Batalkan Reservasi',
            text: `Batalkan reservasi ${res.reservation_code}?`,
            confirmText: 'Ya, Batalkan',
        });
        if (ok) {
            router.patch(route('reservations.cancel', res.id));
        }
    }

    const filtered = reservations.filter(r => {
        const matchSearch = (r.reservation_code ?? '').toLowerCase().includes(search.toLowerCase()) ||
            (r.guest?.full_name ?? '').toLowerCase().includes(search.toLowerCase());
        const matchStatus = !filterStatus || r.status === filterStatus;
        return matchSearch && matchStatus;
    });

    return (
        <AppLayout title="Reservasi" breadcrumbs={[{ label: 'Dashboard', href: route('dashboard') }, { label: 'Reservasi' }]}>
            <div className="card">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <h4 className="card-title mb-0">Daftar Reservasi</h4>
                    {canCreate && (
                        <Link href={route('availability.index')} className="btn btn-primary btn-sm">
                            <i className="bi bi-plus-lg me-1"></i> Buat Reservasi Baru
                        </Link>
                    )}
                </div>
                <div className="card-body">
                    <div className="d-flex gap-2 mb-3 flex-wrap">
                        <input type="text" className="form-control" placeholder="Cari kode / tamu..."
                            value={search} onChange={e => setSearch(e.target.value)} style={{ maxWidth: 260 }} />
                        <select className="form-select" style={{ maxWidth: 160 }}
                            value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
                            <option value="">Semua Status</option>
                            {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                        </select>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: '12%', minWidth: '130px', paddingLeft: '1.5rem' }}>Kode</th>
                                    <th style={{ width: '18%', minWidth: '150px' }}>Tamu</th>
                                    <th style={{ width: '15%', minWidth: '130px' }}>Tipe Kamar</th>
                                    <th className="text-center" style={{ width: '10%', minWidth: '95px' }}>No. Kamar</th>
                                    <th style={{ width: '12%', minWidth: '115px' }}>Check In</th>
                                    <th style={{ width: '12%', minWidth: '115px' }}>Check Out</th>
                                    <th className="text-center" style={{ width: '5%', minWidth: '60px' }}>Pax</th>
                                    <th style={{ width: '10%', minWidth: '110px' }}>Status</th>
                                    <th className="text-center" style={{ width: '6%', minWidth: '90px', paddingRight: '1.5rem' }}>Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filtered.length === 0 && (
                                    <tr><td colSpan={9} className="text-center text-muted py-4">Tidak ada data reservasi.</td></tr>
                                )}
                                {filtered.map(r => {
                                    const badgeClass = {
                                        pending: 'bg-secondary bg-opacity-10 text-secondary border border-secondary-subtle',
                                        confirmed: 'bg-primary bg-opacity-10 text-primary border border-primary-subtle',
                                        checked_in: 'bg-success bg-opacity-10 text-success border border-success-subtle',
                                        checked_out: 'bg-body-secondary text-secondary border border-secondary-subtle',
                                        cancelled: 'bg-danger bg-opacity-10 text-danger border border-danger-subtle',
                                        no_show: 'bg-warning bg-opacity-10 text-warning border border-warning-subtle',
                                    }[r.status] || 'bg-body-secondary text-body';

                                    return (
                                        <tr key={r.id}>
                                            <td className="ps-4">
                                                <Link href={route('reservations.show', r.id)} className="fw-semibold text-primary">{r.reservation_code}</Link>
                                            </td>
                                            <td>
                                                <div className="fw-medium">{r.guest?.full_name}</div>
                                            </td>
                                            <td><span className="text-body" style={{ fontSize: '0.85rem' }}>{r.room_type?.name}</span></td>
                                            <td className="text-center">
                                                {r.room?.room_number ? (
                                                    <span className="badge bg-body-secondary text-body border px-2 py-1">{r.room.room_number}</span>
                                                ) : (
                                                    <span className="text-muted">—</span>
                                                )}
                                            </td>
                                            <td><span style={{ fontSize: '0.85rem' }}>{formatTanggal(r.check_in_date)}</span></td>
                                            <td><span style={{ fontSize: '0.85rem' }}>{formatTanggal(r.check_out_date)}</span></td>
                                            <td className="text-center"><span className="fw-semibold text-secondary">{r.adults + r.children}</span></td>
                                            <td>
                                                <span className={`badge ${badgeClass} px-2.5 py-1.5`} style={{ fontSize: '0.725rem' }}>
                                                    {STATUS_LABELS[r.status]}
                                                </span>
                                                {r.status === 'pending' && r.expires_at && (
                                                    <div className="text-muted mt-1" style={{ fontSize: '0.7rem' }}>
                                                        Hold s/d {formatHoldExpiry(r.expires_at)}
                                                    </div>
                                                )}
                                            </td>
                                            <td className="text-center pe-4">
                                                <div className="d-flex align-items-center justify-content-center gap-1">
                                                    <Link href={route('reservations.show', r.id)} className="btn btn-icon btn-link text-info p-1 mb-0 border-0" title="Detail" aria-label={`Detail reservasi ${r.reservation_code}`}>
                                                        <i className="bi bi-eye fs-6"></i>
                                                    </Link>
                                                    {r.status === 'pending' && canUpdate && (
                                                        <button className="btn btn-icon btn-link text-success p-1 mb-0 border-0" onClick={() => confirm(r)} title="Konfirmasi" aria-label={`Konfirmasi reservasi ${r.reservation_code}`}>
                                                            <i className="bi bi-check-circle fs-6"></i>
                                                        </button>
                                                    )}
                                                    {['pending', 'confirmed'].includes(r.status) && (
                                                        <>
                                                            {canUpdate && (
                                                                <Link href={route('reservations.edit', r.id)} className="btn btn-icon btn-link text-warning p-1 mb-0 border-0" title="Edit" aria-label={`Edit reservasi ${r.reservation_code}`}>
                                                                    <i className="bi bi-pencil fs-6"></i>
                                                                </Link>
                                                            )}
                                                            {canCancel && (
                                                                <button className="btn btn-icon btn-link text-danger p-1 mb-0 border-0" onClick={() => cancel(r)} title="Batalkan" aria-label={`Batalkan reservasi ${r.reservation_code}`}>
                                                                    <i className="bi bi-x-circle fs-6"></i>
                                                                </button>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
