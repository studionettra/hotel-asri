import { Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';

const STATUS_COLORS = {
    pending: 'secondary', confirmed: 'primary', checked_in: 'success',
    checked_out: 'secondary', cancelled: 'danger', no_show: 'warning',
};

const STATUS_LABELS = {
    pending: 'Pending', confirmed: 'Confirmed', checked_in: 'Check-In',
    checked_out: 'Check-Out', cancelled: 'Cancelled', no_show: 'No Show',
};

function formatTanggal(dateStr) {
    if (!dateStr) return '-';
    const s = String(dateStr).substring(0, 10);
    const [y, m, d] = s.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
    if (!y || !m || !d) return s;
    return `${parseInt(d, 10)} ${months[parseInt(m, 10) - 1]} ${y}`;
}

export default function Show({ guest }) {
    return (
        <AppLayout title="Profil Tamu" breadcrumbs={[
            { label: 'Dashboard', href: route('dashboard') },
            { label: 'Tamu', href: route('guests.index') },
            { label: guest.full_name },
        ]}>
            <div className="row">
                <div className="col-md-4">
                    <div className="card">
                        <div className="card-body">
                            <h5 className="card-title">{guest.full_name}</h5>
                            <div className="table-responsive">
                                <table className="table table-sm mb-0">
                                    <tbody>
                                        <tr><th style={{ minWidth: '110px' }}>Jenis ID</th><td>{guest.id_type?.toUpperCase()}</td></tr>
                                        <tr><th>No. ID</th><td>{guest.id_number}</td></tr>
                                        <tr><th>No. HP</th><td>{guest.phone || '-'}</td></tr>
                                        <tr><th>Email</th><td>{guest.email || '-'}</td></tr>
                                        <tr><th>Kebangsaan</th><td>{guest.nationality || '-'}</td></tr>
                                        <tr><th>Tgl Lahir</th><td>{formatTanggal(guest.date_of_birth)}</td></tr>
                                        <tr><th>Jenis Kelamin</th><td>{guest.gender === 'male' ? 'Laki-laki' : guest.gender === 'female' ? 'Perempuan' : '-'}</td></tr>
                                        <tr><th>Pekerjaan</th><td>{guest.profession || '-'}</td></tr>
                                        <tr><th>Perusahaan</th><td>{guest.company || '-'}</td></tr>
                                        <tr><th>No. Member</th><td>{guest.member_card_no || '-'}</td></tr>
                                        <tr><th>Alamat</th><td>{guest.address || '-'}</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="col-md-8">
                    <div className="card">
                        <div className="card-header"><h4 className="card-title">Riwayat Menginap</h4></div>
                        <div className="card-body">
                            <div className="table-responsive">
                                <table className="table table-striped table-hover align-middle mb-0">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '20%', minWidth: '110px' }}>Kode</th>
                                            <th style={{ width: '25%', minWidth: '130px' }}>Tipe Kamar</th>
                                            <th style={{ width: '20%', minWidth: '100px' }}>Check In</th>
                                            <th style={{ width: '20%', minWidth: '100px' }}>Check Out</th>
                                            <th style={{ width: '15%', minWidth: '90px' }}>Status</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {guest.reservations?.length === 0 && (
                                            <tr><td colSpan={5} className="text-center text-muted py-4">Belum ada riwayat menginap.</td></tr>
                                        )}
                                        {guest.reservations?.map(r => (
                                            <tr key={r.id}>
                                                <td><Link href={route('reservations.show', r.id)} className="fw-semibold">{r.reservation_code}</Link></td>
                                                <td>{r.room_type?.name}</td>
                                                <td>{formatTanggal(r.check_in_date)}</td>
                                                <td>{formatTanggal(r.check_out_date)}</td>
                                                <td><span className={`badge bg-${STATUS_COLORS[r.status] ?? 'secondary'}`}>{STATUS_LABELS[r.status] ?? r.status}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
