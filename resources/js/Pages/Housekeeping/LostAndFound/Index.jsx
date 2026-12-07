import { useState } from 'react';
import { useForm, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import DatePicker, { TimePicker } from '@/Components/DatePicker';
import Modal from '@/Components/Modal';
import { confirmAction } from '@/utils/confirm';
import { formatDateId, formatTime24 } from '@/utils/date';

const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function Index({ items, rooms, filters }) {
    const { auth } = usePage().props;
    const canCreate = auth.permissions.includes('housekeeping.create');
    const canUpdate = auth.permissions.includes('housekeeping.update');
    const [showCreate, setShowCreate] = useState(false);

    const storeForm = useForm({
        room_id: '', found_date: getTodayStr(),
        found_time: new Date().toTimeString().substring(0, 5),
        item_description: '', location_found: '', attendant_name: '', status: 'stored'
    });

    function submitStore(e) {
        e.preventDefault();
        storeForm.post(route('housekeeping.lost-and-found.store'), {
            onSuccess: () => { storeForm.reset(); setShowCreate(false); }
        });
    }

    function changeStatus(item, newStatus) {
        const label = newStatus === 'claimed' ? 'Sudah Diambil (Claimed)' : 'Dibuang (Disposed)';
        confirmAction({
            title: 'Ubah Status Barang Temuan?',
            text: `Ubah status "${item.item_description}" menjadi ${label}?`,
            icon: 'question',
            confirmText: 'Ya, Ubah Status',
            confirmButtonColor: newStatus === 'claimed' ? '#198754' : '#dc3545',
        }).then((confirmed) => {
            if (confirmed) router.put(route('housekeeping.lost-and-found.update', item.id), { status: newStatus });
        });
    }

    return (
        <AppLayout title="Lost & Found" breadcrumbs={[{ label: 'Dashboard', href: route('dashboard') }, { label: 'Lost & Found' }]}>
            <div className="card">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <h4 className="card-title mb-0">Daftar Barang Temuan</h4>
                    {canCreate && (
                        <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                            <i className="bi bi-plus-lg me-1"></i> Lapor Barang Ditemukan
                        </button>
                    )}
                </div>
                <div className="card-body">
                    <div className="row mb-3">
                        <div className="col-md-3">
                            <select className="form-select form-select-sm" value={filters.status ?? ''} 
                                onChange={e => router.get(route('housekeeping.lost-and-found.index'), { status: e.target.value }, { preserveState: true })}>
                                <option value="">Semua Status</option>
                                <option value="stored">Disimpan (Stored)</option>
                                <option value="claimed">Sudah Diambil (Claimed)</option>
                                <option value="disposed">Dibuang (Disposed)</option>
                            </select>
                        </div>
                    </div>
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead>
                                <tr>
                                    <th style={{ width: '15%', minWidth: '130px', paddingLeft: '1.5rem' }}>Waktu Ditemukan</th>
                                    <th style={{ width: '15%', minWidth: '120px' }}>Lokasi / Kamar</th>
                                    <th style={{ width: '30%', minWidth: '200px' }}>Deskripsi Barang</th>
                                    <th style={{ width: '18%', minWidth: '130px' }}>Dilaporkan Oleh</th>
                                    <th style={{ width: '12%', minWidth: '100px' }}>Status</th>
                                    <th style={{ width: '10%', minWidth: '90px', paddingRight: '1.5rem' }} className="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {items.data.length === 0 && <tr><td colSpan={6} className="text-center text-muted py-5 fs-6">Belum ada laporan barang temuan.</td></tr>}
                                {items.data.map(item => (
                                    <tr key={item.id} className="align-middle">
                                        <td style={{ paddingLeft: '1.5rem' }}>
                                            <span className="text-body fw-medium">{formatDateId(item.found_date)}</span>
                                            <br/>
                                            <small className="text-muted">{item.found_time ? formatTime24(item.found_time) : '-'}</small>
                                        </td>
                                        <td>
                                            <span className="fw-semibold text-body">{item.room ? `Kamar ${item.room.room_number}` : (item.location_found || 'Area Umum')}</span>
                                        </td>
                                        <td>{item.item_description}</td>
                                        <td>{item.attendant_name || item.reporter?.name || '-'}</td>
                                        <td>
                                            <span className={`badge ${item.status === 'stored' ? 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' : item.status === 'claimed' ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-secondary-subtle text-secondary border border-secondary-subtle'} px-2 py-1`}>
                                                {item.status === 'stored' ? 'Disimpan' : item.status === 'claimed' ? 'Klaim' : 'Dibuang'}
                                            </span>
                                        </td>
                                        <td className="text-end" style={{ paddingRight: '1.5rem' }}>
                                            {item.status === 'stored' && canUpdate && (
                                                <div className="d-inline-flex gap-1">
                                                    <button className="btn btn-sm btn-outline-success border-0" onClick={() => changeStatus(item, 'claimed')} title="Tandai Diambil" aria-label={`Tandai ${item.item_description} sudah diambil`}>
                                                        <i className="bi bi-check2-circle"></i>
                                                    </button>
                                                    <button className="btn btn-sm btn-outline-secondary border-0" onClick={() => changeStatus(item, 'disposed')} title="Buang" aria-label={`Tandai ${item.item_description} dibuang`}>
                                                        <i className="bi bi-trash"></i>
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                {items.last_page > 1 && (
                    <div className="card-footer d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <small className="text-muted">Menampilkan {items.from}–{items.to} dari {items.total} barang</small>
                        <div className="d-flex gap-1">
                            {items.links.map((link, i) => (
                                <button key={i} className={`btn btn-sm ${link.active ? 'btn-primary' : 'btn-outline-secondary'}`}
                                    disabled={!link.url}
                                    onClick={() => link.url && router.get(link.url, {}, { preserveState: true })}
                                    dangerouslySetInnerHTML={{ __html: link.label }} />
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {showCreate && (
                <Modal
                    title="Form Lapor Lost & Found"
                    onClose={() => setShowCreate(false)}
                    footer={
                        <>
                            <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Batal</button>
                            <button type="submit" form="lost-found-create-form" className="btn btn-primary" disabled={storeForm.processing}>
                                {storeForm.processing ? <span className="spinner-border spinner-border-sm me-1" /> : null} Simpan
                            </button>
                        </>
                    }
                >
                    <form id="lost-found-create-form" onSubmit={submitStore}>
                        <div className="mb-3 row">
                            <div className="col">
                                <label className="form-label">Tanggal</label>
                                <DatePicker className={`form-control ${storeForm.errors.found_date ? 'is-invalid' : ''}`} required
                                    value={storeForm.data.found_date} onChange={e => storeForm.setData('found_date', e.target.value)} />
                                {storeForm.errors.found_date && <div className="invalid-feedback d-block">{storeForm.errors.found_date}</div>}
                            </div>
                            <div className="col">
                                <label className="form-label">Waktu</label>
                                <TimePicker className={`form-control ${storeForm.errors.found_time ? 'is-invalid' : ''}`} required
                                    value={storeForm.data.found_time} onChange={e => storeForm.setData('found_time', e.target.value)} />
                                {storeForm.errors.found_time && <div className="invalid-feedback">{storeForm.errors.found_time}</div>}
                            </div>
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Kamar (Opsional)</label>
                            <select className={`form-select ${storeForm.errors.room_id ? 'is-invalid' : ''}`} value={storeForm.data.room_id} onChange={e => storeForm.setData('room_id', e.target.value)}>
                                <option value="">-- Bukan di Kamar --</option>
                                {rooms.map(r => <option key={r.id} value={r.id}>{r.room_number}</option>)}
                            </select>
                            {storeForm.errors.room_id && <div className="invalid-feedback">{storeForm.errors.room_id}</div>}
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Lokasi Penemuan (jika bukan kamar)</label>
                            <input type="text" className={`form-control ${storeForm.errors.location_found ? 'is-invalid' : ''}`} placeholder="Contoh: Lobi Utama"
                                value={storeForm.data.location_found} onChange={e => storeForm.setData('location_found', e.target.value)} />
                            {storeForm.errors.location_found && <div className="invalid-feedback">{storeForm.errors.location_found}</div>}
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Nama Attendant / Penemu</label>
                            <input type="text" className={`form-control ${storeForm.errors.attendant_name ? 'is-invalid' : ''}`}
                                value={storeForm.data.attendant_name} onChange={e => storeForm.setData('attendant_name', e.target.value)} />
                            {storeForm.errors.attendant_name && <div className="invalid-feedback">{storeForm.errors.attendant_name}</div>}
                        </div>
                        <div className="mb-0">
                            <label className="form-label">Deskripsi Barang <span className="text-danger">*</span></label>
                            <textarea className={`form-control ${storeForm.errors.item_description ? 'is-invalid' : ''}`} rows="3" required
                                value={storeForm.data.item_description} onChange={e => storeForm.setData('item_description', e.target.value)} />
                            {storeForm.errors.item_description && <div className="invalid-feedback">{storeForm.errors.item_description}</div>}
                        </div>
                    </form>
                </Modal>
            )}
        </AppLayout>
    );
}
