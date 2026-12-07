import { useState } from 'react';
import { useForm, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import DatePicker, { TimePicker } from '@/Components/DatePicker';
import Modal from '@/Components/Modal';
import { formatDateId, formatTime24 } from '@/utils/date';

const getTodayStr = () => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const AMENITIES_LIST = [
    'Bath Towel', 'Hand Towel', 'Bath Mat', 'Face Towel', 'Double Sheet', 'Single Sheet', 'Pillow Case',
    'Soap Bar', 'Shower Gel', 'Shower Cap', 'Sanitary Bag', 'Shoe Mitt', 'Cotton Buds', 'Comb', 'Nail File',
    'Dental Kit', 'Sewing Kit', 'Razor', 'Shampoo', 'Bath Foam', 'Body Lotion', 'Note Pad', 'Shaving Kit',
    'Coaster', 'Pencil/Pen', 'Mineral Water', 'Glass Tumbler', 'Coffee', 'Tea', 'Sugar', 'Creamer', 'Toilet Paper',
    'Facial Tissue', 'Slippers', 'Laundry Bag', 'Laundry List', 'Remote TV', 'Vas Bunga', 'Bathrobe',
    'Duvet Cover', 'Duvet Inner', 'Bed Runner', 'Trash Bag'
];

const ROOM_STATUSES = {
    vc: 'Vacant Clean', vd: 'Vacant Dirty', vi: 'Vacant Inspected', oc: 'Occupied Clean', od: 'Occupied Dirty',
    o_dnd: 'Occupied DND', oso: 'Occupied Sleep Out', ocg: 'On Change', ooo: 'Out of Order', oos: 'Out of Service',
    blk: 'Blocked', pu: 'Pick Up'
};

export default function Index({ sheets, rooms }) {
    const { auth } = usePage().props;
    const canCreate = auth.permissions.includes('housekeeping.create');
    const [showCreate, setShowCreate] = useState(false);
    const [viewData, setViewData] = useState(null);

    // Build initial amenities object { "Bath Towel": 0, ... }
    const initialAmenities = AMENITIES_LIST.reduce((acc, item) => { acc[item] = 0; return acc; }, {});

    const storeForm = useForm({
        room_id: '', date: getTodayStr(),
        time_in: '', time_out: '', room_status: 'vc',
        amenities_data: initialAmenities, remarks: ''
    });

    function submitStore(e) {
        e.preventDefault();
        storeForm.post(route('housekeeping.control-sheets.store'), {
            onSuccess: () => { storeForm.reset(); setShowCreate(false); }
        });
    }

    const handleAmenityChange = (key, value) => {
        storeForm.setData('amenities_data', { ...storeForm.data.amenities_data, [key]: value });
    };

    return (
        <AppLayout title="Control Sheet" breadcrumbs={[{ label: 'Dashboard', href: route('dashboard') }, { label: 'Control Sheet' }]}>
            <div className="card">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <h4 className="card-title mb-0">Laporan Penggantian Amenities</h4>
                    {canCreate && (
                        <button className="btn btn-primary btn-sm" onClick={() => setShowCreate(true)}>
                            <i className="bi bi-file-earmark-plus me-1"></i> Input Laporan Baru
                        </button>
                    )}
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-hover align-middle">
                            <thead>
                                <tr>
                                    <th style={{ width: '12%', minWidth: '110px', paddingLeft: '1.5rem' }}>Tanggal</th>
                                    <th style={{ width: '10%', minWidth: '80px' }}>Kamar</th>
                                    <th style={{ width: '15%', minWidth: '120px' }}>Waktu In-Out</th>
                                    <th style={{ width: '15%', minWidth: '120px' }}>Status Akhir</th>
                                    <th style={{ width: '15%', minWidth: '130px' }}>Dilaporkan Oleh</th>
                                    <th style={{ width: '23%', minWidth: '150px' }}>Catatan</th>
                                    <th style={{ width: '10%', minWidth: '90px', paddingRight: '1.5rem' }} className="text-end">Aksi</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sheets.data.length === 0 && <tr><td colSpan={7} className="text-center text-muted py-5 fs-6">Belum ada laporan control sheet.</td></tr>}
                                {sheets.data.map(sheet => (
                                    <tr key={sheet.id} className="align-middle">
                                        <td style={{ paddingLeft: '1.5rem' }}>{formatDateId(sheet.date)}</td>
                                        <td><span className="fw-bold text-body">{sheet.room?.room_number}</span></td>
                                        <td>{sheet.time_in ? `${formatTime24(sheet.time_in)} - ${sheet.time_out ? formatTime24(sheet.time_out) : '?'}` : '-'}</td>
                                        <td>
                                            {sheet.room_status ? <span className="badge bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle px-2 py-1">{ROOM_STATUSES[sheet.room_status] || sheet.room_status}</span> : '-'}
                                        </td>
                                        <td>{sheet.attendant?.name || '-'}</td>
                                        <td>{sheet.remarks || '-'}</td>
                                        <td className="text-end" style={{ paddingRight: '1.5rem' }}>
                                            <button className="btn btn-sm btn-outline-info border-0" onClick={() => setViewData(sheet)} title="Lihat Detail Amenities" aria-label={`Lihat detail amenities kamar ${sheet.room?.room_number ?? ''}`}>
                                                <i className="bi bi-eye me-1"></i> Detail
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
                {sheets.last_page > 1 && (
                    <div className="card-footer d-flex justify-content-between align-items-center flex-wrap gap-2">
                        <small className="text-muted">Menampilkan {sheets.from}–{sheets.to} dari {sheets.total} laporan</small>
                        <div className="d-flex gap-1">
                            {sheets.links.map((link, i) => (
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
                    title="Form Control Sheet (Housekeeping Report)"
                    onClose={() => setShowCreate(false)}
                    size="modal-xl"
                    footer={
                        <>
                            <button type="button" className="btn btn-outline-secondary" onClick={() => setShowCreate(false)}>Batal</button>
                            <button type="submit" form="control-sheet-create-form" className="btn btn-primary" disabled={storeForm.processing}>
                                {storeForm.processing ? <span className="spinner-border spinner-border-sm me-1" /> : null} Simpan Laporan
                            </button>
                        </>
                    }
                >
                    <form id="control-sheet-create-form" onSubmit={submitStore}>
                        <div className="row mb-3">
                            <div className="col-md-3">
                                <label className="form-label">Kamar <span className="text-danger">*</span></label>
                                <select className={`form-select ${storeForm.errors.room_id ? 'is-invalid' : ''}`} required value={storeForm.data.room_id} onChange={e => storeForm.setData('room_id', e.target.value)}>
                                    <option value="">-- Pilih --</option>
                                    {rooms.map(r => <option key={r.id} value={r.id}>{r.room_number}</option>)}
                                </select>
                                {storeForm.errors.room_id && <div className="invalid-feedback">{storeForm.errors.room_id}</div>}
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Tanggal <span className="text-danger">*</span></label>
                                <DatePicker className={`form-control ${storeForm.errors.date ? 'is-invalid' : ''}`} required
                                    value={storeForm.data.date} onChange={e => storeForm.setData('date', e.target.value)} />
                                {storeForm.errors.date && <div className="invalid-feedback d-block">{storeForm.errors.date}</div>}
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Praktek Time In</label>
                                <TimePicker className={`form-control ${storeForm.errors.time_in ? 'is-invalid' : ''}`}
                                    value={storeForm.data.time_in} onChange={e => storeForm.setData('time_in', e.target.value)} />
                                {storeForm.errors.time_in && <div className="invalid-feedback">{storeForm.errors.time_in}</div>}
                            </div>
                            <div className="col-md-3">
                                <label className="form-label">Praktek Time Out</label>
                                <TimePicker className={`form-control ${storeForm.errors.time_out ? 'is-invalid' : ''}`}
                                    value={storeForm.data.time_out} onChange={e => storeForm.setData('time_out', e.target.value)} />
                                {storeForm.errors.time_out && <div className="invalid-feedback">{storeForm.errors.time_out}</div>}
                            </div>
                        </div>

                        <div className="row mb-4">
                            <div className="col-md-6">
                                <label className="form-label">Ubah Status Kamar (Setelah Dibersihkan)</label>
                                <select className={`form-select ${storeForm.errors.room_status ? 'is-invalid' : ''}`} value={storeForm.data.room_status} onChange={e => storeForm.setData('room_status', e.target.value)}>
                                    {Object.entries(ROOM_STATUSES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                                </select>
                                {storeForm.errors.room_status && <div className="invalid-feedback">{storeForm.errors.room_status}</div>}
                            </div>
                            <div className="col-md-6">
                                <label className="form-label">Remarks / Catatan</label>
                                <input type="text" className={`form-control ${storeForm.errors.remarks ? 'is-invalid' : ''}`}
                                    value={storeForm.data.remarks} onChange={e => storeForm.setData('remarks', e.target.value)} />
                                {storeForm.errors.remarks && <div className="invalid-feedback">{storeForm.errors.remarks}</div>}
                            </div>
                        </div>

                        <h6 className="mb-3 border-bottom pb-2">Pemakaian Amenities & Perlengkapan</h6>
                        <div className="row g-2">
                            {AMENITIES_LIST.map((item, idx) => (
                                <div key={idx} className="col-md-3 col-sm-4 col-6">
                                    <div className="input-group input-group-sm mb-2">
                                        <span className="input-group-text w-75 text-start overflow-hidden text-truncate" title={item} style={{ fontSize: '0.8rem' }}>{item}</span>
                                        <input type="number" className="form-control text-center px-1" min="0"
                                            value={storeForm.data.amenities_data[item] ?? ''}
                                            onChange={e => handleAmenityChange(item, parseInt(e.target.value) || 0)} />
                                    </div>
                                </div>
                            ))}
                        </div>
                    </form>
                </Modal>
            )}

            {/* View Detail Modal */}
            {viewData && (
                <Modal
                    title={`Detail Amenities Kamar ${viewData.room?.room_number}`}
                    onClose={() => setViewData(null)}
                    size="modal-lg"
                    footer={<button type="button" className="btn btn-outline-secondary" onClick={() => setViewData(null)}>Tutup</button>}
                >
                    <div className="row g-2">
                        {Object.entries(viewData.amenities_data || {}).map(([key, value]) => {
                            if (!value) return null; // Only show used items
                            return (
                                <div key={key} className="col-md-4">
                                    <div className="d-flex justify-content-between border-bottom py-1">
                                        <span>{key}</span>
                                        <span className="fw-bold">{value}</span>
                                    </div>
                                </div>
                            );
                        })}
                        {(!viewData.amenities_data || Object.values(viewData.amenities_data).every(v => !v)) && (
                            <div className="col-12 text-center text-muted py-3">Tidak ada amenities yang dipakai/dicatat.</div>
                        )}
                    </div>
                </Modal>
            )}
        </AppLayout>
    );
}
