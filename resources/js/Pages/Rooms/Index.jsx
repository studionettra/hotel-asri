import { useState } from 'react';
import { useForm, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Modal from '@/Components/Modal';
import { confirmAction } from '@/utils/confirm';

const STATUS_LABELS = {
    vc:    { label: 'Vacant Clean', badge: 'bg-success-subtle text-success border border-success-subtle' },
    vd:    { label: 'Vacant Dirty', badge: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' },
    vi:    { label: 'Vacant Inspected', badge: 'bg-info-subtle text-info-emphasis border border-info-subtle' },
    oc:    { label: 'Occupied Clean', badge: 'bg-primary-subtle text-primary border border-primary-subtle' },
    od:    { label: 'Occupied Dirty', badge: 'bg-danger-subtle text-danger border border-danger-subtle' },
    o_dnd: { label: 'Occupied DND', badge: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle' },
    oso:   { label: 'Occupied Sleep Out', badge: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle' },
    ocg:   { label: 'On Change', badge: 'bg-info-subtle text-info-emphasis border border-info-subtle' },
    ooo:   { label: 'Out of Order', badge: 'bg-danger-subtle text-danger border border-danger-subtle' },
    oos:   { label: 'Out of Service', badge: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle' },
    blk:   { label: 'Blocked', badge: 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle' },
    pu:    { label: 'Pick Up', badge: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle' },
};

export default function Index({ rooms, floors, roomTypes }) {
    const { auth } = usePage().props;
    const canCreate = auth.permissions.includes('room.create');
    const canUpdate = auth.permissions.includes('room.update');
    const canDelete = auth.permissions.includes('room.delete');
    const [editing, setEditing] = useState(null);
    const [showModal, setShowModal] = useState(false);

    const storeForm = useForm({ room_number: '', floor_id: '', room_type_id: '', status: 'vc', notes: '' });
    const editForm  = useForm({ room_number: '', floor_id: '', room_type_id: '', status: 'vc', notes: '' });

    function startEdit(room) {
        setEditing(room.id);
        editForm.setData({
            room_number: room.room_number, floor_id: room.floor_id,
            room_type_id: room.room_type_id, status: room.status, notes: room.notes ?? '',
        });
    }

    function submitStore(e) {
        e.preventDefault();
        storeForm.post(route('rooms.store'), { onSuccess: () => { storeForm.reset(); setShowModal(false); } });
    }

    function submitEdit(e, room) {
        e.preventDefault();
        editForm.put(route('rooms.update', room.id), { onSuccess: () => setEditing(null) });
    }

    function destroy(room) {
        confirmAction({
            title: 'Hapus Kamar?',
            text: `Kamar "${room.room_number}" akan dihapus secara permanen.`,
            confirmText: 'Ya, Hapus',
        }).then((confirmed) => {
            if (confirmed) router.delete(route('rooms.destroy', room.id));
        });
    }

    return (
        <AppLayout title="Manajemen Kamar" breadcrumbs={[{ label: 'Dashboard', href: route('dashboard') }, { label: 'Kamar' }]}>
            <div className="card">
                <div className="card-header d-flex justify-content-between align-items-center">
                    <h4 className="card-title mb-0">Daftar Kamar</h4>
                    {canCreate && (
                        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
                            <i className="bi bi-plus-lg me-1"></i> Tambah Kamar
                        </button>
                    )}
                </div>
                <div className="card-body">
                    <div className="table-responsive">
                        <table className="table table-striped table-hover align-middle mb-0">
                            <thead>
                                <tr>
                                    <th style={{ width: '5%', minWidth: '40px' }}>#</th>
                                    <th style={{ width: '12%', minWidth: '90px' }}>No. Kamar</th>
                                    <th style={{ width: '15%', minWidth: '100px' }}>Lantai</th>
                                    <th style={{ width: '38%', minWidth: '220px' }}>Tipe</th>
                                    <th style={{ width: '15%', minWidth: '130px' }}>Status</th>
                                    {(canUpdate || canDelete) && <th style={{ width: '15%', minWidth: '100px' }}>Aksi</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {rooms.length === 0 && (
                                    <tr><td colSpan={canUpdate || canDelete ? 6 : 5} className="text-center text-muted py-4">Belum ada data kamar.</td></tr>
                                )}
                                {rooms.map((room, i) => (
                                    <tr key={room.id}>
                                        {editing === room.id ? (
                                            <td colSpan={canUpdate || canDelete ? 6 : 5}>
                                                <form onSubmit={e => submitEdit(e, room)} className="d-flex gap-2 flex-wrap align-items-center">
                                                    <input type="text" className={`form-control form-control-sm ${editForm.errors.room_number ? 'is-invalid' : ''}`} style={{ width: 90 }} placeholder="No. Kamar"
                                                        value={editForm.data.room_number} onChange={e => editForm.setData('room_number', e.target.value)} />
                                                    <select className={`form-select form-select-sm ${editForm.errors.floor_id ? 'is-invalid' : ''}`} style={{ width: 120 }}
                                                        value={editForm.data.floor_id} onChange={e => editForm.setData('floor_id', e.target.value)}>
                                                        <option value="">Lantai</option>
                                                        {floors.map(f => <option key={f.id} value={f.id}>{f.floor_name || `Lantai ${f.floor_number}`}</option>)}
                                                    </select>
                                                    <select className={`form-select form-select-sm ${editForm.errors.room_type_id ? 'is-invalid' : ''}`} style={{ width: 140 }}
                                                        value={editForm.data.room_type_id} onChange={e => editForm.setData('room_type_id', e.target.value)}>
                                                        <option value="">Tipe</option>
                                                        {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
                                                    </select>
                                                    <select className="form-select form-select-sm" style={{ width: 140 }}
                                                        value={editForm.data.status} onChange={e => editForm.setData('status', e.target.value)}>
                                                        {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                                                    </select>
                                                    <button className="btn btn-sm btn-success" disabled={editForm.processing}>Simpan</button>
                                                    <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(null)}>Batal</button>
                                                </form>
                                                {(editForm.errors.room_number || editForm.errors.floor_id || editForm.errors.room_type_id) && (
                                                    <div className="text-danger small mt-1">
                                                        {editForm.errors.room_number || editForm.errors.floor_id || editForm.errors.room_type_id}
                                                    </div>
                                                )}
                                            </td>
                                        ) : (
                                            <>
                                                <td>{i + 1}</td>
                                                <td><strong>{room.room_number}</strong></td>
                                                <td>{room.floor?.floor_name || `Lantai ${room.floor?.floor_number}`}</td>
                                                <td>
                                                    <div className="fw-semibold">{room.room_type?.name}</div>
                                                    {Array.isArray(room.room_type?.facilities) && (
                                                        <div className="d-flex flex-wrap gap-1 mt-1" style={{ maxWidth: '250px' }}>
                                                            {room.room_type.facilities.map((f, idx) => (
                                                                <span key={idx} className="badge bg-body-secondary text-body border" style={{ fontSize: '0.7em' }}>{f}</span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </td>
                                                <td>
                                                    <span className={`badge ${STATUS_LABELS[room.status]?.badge ?? 'bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle'}`}>
                                                        {STATUS_LABELS[room.status]?.label ?? room.status}
                                                    </span>
                                                </td>
                                            </>
                                        )}
                                        {editing !== room.id && (canUpdate || canDelete) && (
                                            <td>
                                                {canUpdate && (
                                                    <button className="btn btn-sm btn-warning me-1" onClick={() => startEdit(room)} aria-label={`Edit kamar ${room.room_number}`}>
                                                        <i className="bi bi-pencil"></i>
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button className="btn btn-sm btn-danger" onClick={() => destroy(room)} aria-label={`Hapus kamar ${room.room_number}`}>
                                                        <i className="bi bi-trash"></i>
                                                    </button>
                                                )}
                                            </td>
                                        )}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showModal && (
                <Modal
                    title="Tambah Kamar"
                    onClose={() => setShowModal(false)}
                    footer={
                        <>
                            <button type="button" className="btn btn-outline-secondary" onClick={() => setShowModal(false)}>Batal</button>
                            <button type="submit" form="room-create-form" className="btn btn-primary" disabled={storeForm.processing}>Simpan</button>
                        </>
                    }
                >
                    <form id="room-create-form" onSubmit={submitStore}>
                        <div className="mb-3">
                            <label className="form-label">No. Kamar <span className="text-danger">*</span></label>
                            <input type="text" className={`form-control${storeForm.errors.room_number ? ' is-invalid' : ''}`}
                                value={storeForm.data.room_number} onChange={e => storeForm.setData('room_number', e.target.value)} />
                            {storeForm.errors.room_number && <div className="invalid-feedback">{storeForm.errors.room_number}</div>}
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Lantai <span className="text-danger">*</span></label>
                            <select className={`form-select${storeForm.errors.floor_id ? ' is-invalid' : ''}`}
                                value={storeForm.data.floor_id} onChange={e => storeForm.setData('floor_id', e.target.value)}>
                                <option value="">-- Pilih Lantai --</option>
                                {floors.map(f => <option key={f.id} value={f.id}>{f.floor_name || `Lantai ${f.floor_number}`}</option>)}
                            </select>
                            {storeForm.errors.floor_id && <div className="invalid-feedback">{storeForm.errors.floor_id}</div>}
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Tipe Kamar <span className="text-danger">*</span></label>
                            <select className={`form-select${storeForm.errors.room_type_id ? ' is-invalid' : ''}`}
                                value={storeForm.data.room_type_id} onChange={e => storeForm.setData('room_type_id', e.target.value)}>
                                <option value="">-- Pilih Tipe --</option>
                                {roomTypes.map(rt => <option key={rt.id} value={rt.id}>{rt.name} (maks. {rt.max_capacity} org)</option>)}
                            </select>
                            {storeForm.errors.room_type_id && <div className="invalid-feedback">{storeForm.errors.room_type_id}</div>}
                        </div>
                        <div className="mb-3">
                            <label className="form-label">Status</label>
                            <select className="form-select" value={storeForm.data.status}
                                onChange={e => storeForm.setData('status', e.target.value)}>
                                {Object.entries(STATUS_LABELS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                            </select>
                        </div>
                        <div className="mb-0">
                            <label className="form-label">Catatan</label>
                            <textarea className="form-control" rows="2" value={storeForm.data.notes}
                                onChange={e => storeForm.setData('notes', e.target.value)} />
                        </div>
                    </form>
                </Modal>
            )}
        </AppLayout>
    );
}
