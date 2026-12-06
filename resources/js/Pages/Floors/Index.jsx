import { useState } from 'react';
import { useForm, usePage, router } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import { confirmAction } from '@/utils/confirm';

export default function Index({ floors }) {
    const { auth } = usePage().props;
    const canCreate = auth.permissions.includes('room.create');
    const canUpdate = auth.permissions.includes('room.update');
    const canDelete = auth.permissions.includes('room.delete');
    const [editing, setEditing] = useState(null);

    const storeForm = useForm({ floor_number: '', floor_name: '', description: '' });
    const editForm  = useForm({ floor_number: '', floor_name: '', description: '' });

    function startEdit(floor) {
        setEditing(floor.id);
        editForm.setData({ floor_number: floor.floor_number, floor_name: floor.floor_name ?? '', description: floor.description ?? '' });
    }

    function submitStore(e) {
        e.preventDefault();
        storeForm.post(route('floors.store'), { onSuccess: () => storeForm.reset() });
    }

    function submitEdit(e, floor) {
        e.preventDefault();
        editForm.put(route('floors.update', floor.id), { onSuccess: () => setEditing(null) });
    }

    function destroy(floor) {
        confirmAction({
            title: 'Hapus Lantai?',
            text: `Lantai "${floor.floor_name || floor.floor_number}" akan dihapus secara permanen.`,
            confirmText: 'Ya, Hapus',
        }).then((confirmed) => {
            if (confirmed) router.delete(route('floors.destroy', floor.id));
        });
    }

    return (
        <AppLayout title="Floor Management" breadcrumbs={[{ label: 'Dashboard', href: route('dashboard') }, { label: 'Lantai' }]}>
            <div className="row">
                {canCreate && (
                <div className="col-md-4">
                    <div className="card">
                        <div className="card-header"><h4 className="card-title">Tambah Lantai</h4></div>
                        <div className="card-body">
                            <form onSubmit={submitStore}>
                                <div className="mb-3">
                                    <label className="form-label">Nomor Lantai <span className="text-danger">*</span></label>
                                    <input type="number" className={`form-control${storeForm.errors.floor_number ? ' is-invalid' : ''}`}
                                        value={storeForm.data.floor_number} onChange={e => storeForm.setData('floor_number', e.target.value)} />
                                    {storeForm.errors.floor_number && <div className="invalid-feedback">{storeForm.errors.floor_number}</div>}
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">Nama Lantai</label>
                                    <input type="text" className="form-control" placeholder="cth. Lantai Dasar"
                                        value={storeForm.data.floor_name} onChange={e => storeForm.setData('floor_name', e.target.value)} />
                                </div>
                                <div className="mb-3">
                                    <label className="form-label">Keterangan</label>
                                    <textarea className="form-control" rows="2"
                                        value={storeForm.data.description} onChange={e => storeForm.setData('description', e.target.value)} />
                                </div>
                                <button className="btn btn-primary" disabled={storeForm.processing}>Simpan</button>
                            </form>
                        </div>
                    </div>
                </div>
                )}

                <div className={canCreate ? 'col-md-8' : 'col-12'}>
                    <div className="card">
                        <div className="card-header"><h4 className="card-title">Daftar Lantai</h4></div>
                        <div className="card-body">
                            <div className="table-responsive">
                                <table className="table table-striped table-hover align-middle mb-0">
                                    <thead>
                                        <tr>
                                            <th style={{ width: '5%', minWidth: '40px' }}>#</th>
                                            <th style={{ width: '15%', minWidth: '80px' }}>Nomor</th>
                                            <th style={{ width: '30%', minWidth: '130px' }}>Nama</th>
                                            <th style={{ width: '35%', minWidth: '150px' }}>Keterangan</th>
                                            {(canUpdate || canDelete) && <th style={{ width: '15%', minWidth: '100px' }}>Aksi</th>}
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {floors.length === 0 && (
                                            <tr><td colSpan={canUpdate || canDelete ? 5 : 4} className="text-center text-muted py-4">Belum ada data lantai.</td></tr>
                                        )}
                                        {floors.map((floor, i) => (
                                            <tr key={floor.id}>
                                                {editing === floor.id ? (
                                                    <td colSpan={canUpdate || canDelete ? 5 : 4}>
                                                        <form onSubmit={e => submitEdit(e, floor)} className="d-flex gap-2 align-items-center flex-wrap">
                                                            <input type="number" className={`form-control form-control-sm ${editForm.errors.floor_number ? 'is-invalid' : ''}`} style={{ width: 80 }}
                                                                value={editForm.data.floor_number} onChange={e => editForm.setData('floor_number', e.target.value)} />
                                                            <input type="text" className={`form-control form-control-sm ${editForm.errors.floor_name ? 'is-invalid' : ''}`} placeholder="Nama lantai"
                                                                style={{ width: 150 }} value={editForm.data.floor_name}
                                                                onChange={e => editForm.setData('floor_name', e.target.value)} />
                                                            <input type="text" className="form-control form-control-sm" placeholder="Keterangan"
                                                                value={editForm.data.description} onChange={e => editForm.setData('description', e.target.value)} />
                                                            <button className="btn btn-sm btn-success" disabled={editForm.processing}>Simpan</button>
                                                            <button type="button" className="btn btn-sm btn-outline-secondary" onClick={() => setEditing(null)}>Batal</button>
                                                        </form>
                                                        {(editForm.errors.floor_number || editForm.errors.floor_name) && (
                                                            <div className="text-danger small mt-1">
                                                                {editForm.errors.floor_number || editForm.errors.floor_name}
                                                            </div>
                                                        )}
                                                    </td>
                                                ) : (
                                                    <>
                                                        <td>{i + 1}</td>
                                                        <td><strong>{floor.floor_number}</strong></td>
                                                        <td>{floor.floor_name || '-'}</td>
                                                        <td>{floor.description || '-'}</td>
                                                    </>
                                                )}
                                                {editing !== floor.id && (canUpdate || canDelete) && (
                                                    <td>
                                                        {canUpdate && (
                                                            <button className="btn btn-sm btn-warning me-1" onClick={() => startEdit(floor)} aria-label={`Edit lantai ${floor.floor_number}`}>
                                                                <i className="bi bi-pencil"></i>
                                                            </button>
                                                        )}
                                                        {canDelete && (
                                                            <button className="btn btn-sm btn-danger" onClick={() => destroy(floor)} aria-label={`Hapus lantai ${floor.floor_number}`}>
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
                </div>
            </div>
        </AppLayout>
    );
}
