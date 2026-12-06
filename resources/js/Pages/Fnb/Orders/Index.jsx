import { useState } from 'react';
import { useForm, usePage, router, Link } from '@inertiajs/react';
import AppLayout from '@/Layouts/AppLayout';
import Modal from '@/Components/Modal';
import { confirmAction } from '@/utils/confirm';

const statusBadge = {
    pending:   'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
    preparing: 'bg-primary-subtle text-primary border border-primary-subtle',
    served:    'bg-info-subtle text-info-emphasis border border-info-subtle',
    completed: 'bg-success-subtle text-success border border-success-subtle',
    cancelled: 'bg-secondary-subtle text-secondary border border-secondary-subtle',
};

const statusLabel = {
    pending: 'Pending', preparing: 'Diproses',
    served: 'Disajikan', completed: 'Selesai', cancelled: 'Dibatalkan',
};

const orderTypeLabel = { dine_in: 'Dine In', room_service: 'Room Service', takeaway: 'Takeaway' };

function UpdateStatusModal({ order, onClose }) {
    const { data, setData, put, processing, errors } = useForm({
        status:         order.status,
        payment_method: order.payment_method ?? 'cash',
    });

    function submit(e) {
        e.preventDefault();
        put(route('fnb.orders.update', order.id), { onSuccess: onClose });
    }

    return (
        <Modal title={`Update Pesanan #${order.order_number}`} onClose={onClose}>
            <form onSubmit={submit}>
                <div className="modal-body">
                    <div className="mb-3">
                        <label className="form-label">Status *</label>
                        <select className={`form-select ${errors.status ? 'is-invalid' : ''}`} value={data.status} onChange={e => setData('status', e.target.value)}>
                            <option value="pending">Pending</option>
                            <option value="preparing">Diproses</option>
                            <option value="served">Disajikan</option>
                            <option value="completed">Selesai</option>
                            <option value="cancelled">Dibatalkan</option>
                        </select>
                        {errors.status && <div className="invalid-feedback">{errors.status}</div>}
                    </div>
                    {data.status === 'completed' && (
                        <div className="mb-3">
                            <label className="form-label">Metode Pembayaran</label>
                            <select className={`form-select ${errors.payment_method ? 'is-invalid' : ''}`} value={data.payment_method} onChange={e => setData('payment_method', e.target.value)}>
                                <option value="cash">Tunai</option>
                                <option value="debit_card">Kartu Debit</option>
                                <option value="credit_card">Kartu Kredit</option>
                                <option value="transfer">Transfer</option>
                                {order.room_id && <option value="room_charge">Tagih ke Kamar</option>}
                            </select>
                            {errors.payment_method && <div className="invalid-feedback">{errors.payment_method}</div>}
                        </div>
                    )}
                </div>
                <div className="modal-footer">
                    <button type="button" className="btn btn-outline-secondary" onClick={onClose}>Batal</button>
                    <button type="submit" className="btn btn-primary" disabled={processing}>
                        {processing ? <span className="spinner-border spinner-border-sm me-1" /> : null} Update
                    </button>
                </div>
            </form>
        </Modal>
    );
}

export default function Index({ orders, filters }) {
    const { auth } = usePage().props;
    const [editOrder, setEditOrder] = useState(null);

    const canCreate = auth.permissions.includes('fnb.create');
    const canUpdate = auth.permissions.includes('fnb.update');
    const canClose  = auth.permissions.includes('fnb.close');

    function applyFilter(key, value) {
        router.get(route('fnb.orders.index'), { ...filters, [key]: value || undefined }, { preserveState: true });
    }

    async function deleteOrder(id) {
        const ok = await confirmAction({
            title: 'Hapus Pesanan',
            text: 'Hapus pesanan F&B ini?',
            confirmText: 'Ya, Hapus',
        });
        if (ok) {
            router.delete(route('fnb.orders.destroy', id));
        }
    }

    return (
        <AppLayout title="Pesanan F&B">
            {editOrder && <UpdateStatusModal order={editOrder} onClose={() => setEditOrder(null)} />}

            <div className="card">
                <div className="card-header d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <h4 className="card-title mb-0">Daftar Pesanan F&B</h4>
                    {canCreate && (
                        <Link href={route('fnb.orders.create')} className="btn btn-primary btn-sm">
                            <i className="bi bi-plus-circle me-1" />Pesanan Baru
                        </Link>
                    )}
                </div>
                <div className="card-body border-bottom pb-3">
                    <div className="row g-2">
                        <div className="col-md-3">
                            <select className="form-select form-select-sm" value={filters.status ?? ''} onChange={e => applyFilter('status', e.target.value)}>
                                <option value="">Semua Status</option>
                                <option value="pending">Pending</option>
                                <option value="preparing">Diproses</option>
                                <option value="served">Disajikan</option>
                                <option value="completed">Selesai</option>
                                <option value="cancelled">Dibatalkan</option>
                            </select>
                        </div>
                        <div className="col-md-3">
                            <select className="form-select form-select-sm" value={filters.order_type ?? ''} onChange={e => applyFilter('order_type', e.target.value)}>
                                <option value="">Semua Tipe</option>
                                <option value="dine_in">Dine In</option>
                                <option value="room_service">Room Service</option>
                                <option value="takeaway">Takeaway</option>
                            </select>
                        </div>
                    </div>
                </div>
                <div className="table-responsive">
                    <table className="table table-hover align-middle mb-0">
                        <thead>
                            <tr>
                                <th style={{ width: '12%', minWidth: '120px', paddingLeft: '1.5rem' }}>No. Pesanan</th>
                                <th style={{ width: '12%', minWidth: '110px' }}>Tipe</th>
                                <th style={{ width: '23%', minWidth: '150px' }}>Tamu / Meja</th>
                                <th style={{ width: '12%', minWidth: '110px' }}>Status</th>
                                <th className="text-end" style={{ width: '12%', minWidth: '110px' }}>Total</th>
                                <th style={{ width: '12%', minWidth: '100px' }}>Kasir</th>
                                <th style={{ width: '12%', minWidth: '120px' }}>Waktu</th>
                                <th className="text-center" style={{ width: '5%', minWidth: '80px', paddingRight: '1.5rem' }}>Aksi</th>
                            </tr>
                        </thead>
                        <tbody>
                            {orders.data.length === 0 && (
                                <tr><td colSpan="8" className="text-center text-muted py-4">Belum ada pesanan</td></tr>
                            )}
                            {orders.data.map(order => {
                                const badgeClass = {
                                    pending:   'bg-warning bg-opacity-10 text-warning border border-warning-subtle',
                                    preparing: 'bg-primary bg-opacity-10 text-primary border border-primary-subtle',
                                    served:    'bg-info bg-opacity-10 text-info border border-info-subtle',
                                    completed: 'bg-success bg-opacity-10 text-success border border-success-subtle',
                                    cancelled: 'bg-secondary bg-opacity-10 text-secondary border border-secondary-subtle',
                                }[order.status] || 'bg-body-secondary text-body border';

                                const typeBadgeClass = {
                                    dine_in:      'bg-primary bg-opacity-10 text-primary border border-primary-subtle',
                                    room_service: 'bg-success bg-opacity-10 text-success border border-success-subtle',
                                    takeaway:     'bg-warning bg-opacity-10 text-warning border border-warning-subtle',
                                }[order.order_type] || 'bg-body-secondary text-body border';

                                return (
                                    <tr key={order.id}>
                                        <td className="ps-4">
                                            <Link href={route('fnb.orders.show', order.id)} className="fw-semibold text-primary">{order.order_number}</Link>
                                        </td>
                                        <td>
                                            <span className={`badge ${typeBadgeClass} px-2 py-1`} style={{ fontSize: '0.7rem' }}>
                                                {orderTypeLabel[order.order_type]}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="fw-medium text-body">{order.guest ? order.guest.full_name : '—'}</div>
                                            {order.room && <div className="text-muted small mt-0.5"><i className="bi bi-door-open me-1" />Kamar {order.room.room_number}</div>}
                                            {order.table_number && <div className="text-muted small mt-0.5"><i className="bi bi-grid me-1" />Meja {order.table_number}</div>}
                                        </td>
                                        <td>
                                            <span className={`badge ${badgeClass} px-2.5 py-1.5`} style={{ fontSize: '0.725rem' }}>
                                                {statusLabel[order.status]}
                                            </span>
                                        </td>
                                        <td className="text-end fw-semibold">Rp {Number(order.total).toLocaleString('id-ID')}</td>
                                        <td><span className="text-body" style={{ fontSize: '0.85rem' }}>{order.created_by?.name}</span></td>
                                        <td><span className="text-body-secondary" style={{ fontSize: '0.85rem' }}>{new Date(order.created_at).toLocaleDateString('id-ID')}</span></td>
                                        <td className="text-center pe-4">
                                            <div className="d-flex align-items-center justify-content-center gap-1">
                                                <Link href={route('fnb.orders.show', order.id)} className="btn btn-icon btn-link text-info p-1 mb-0 border-0" title="Detail" aria-label={`Detail pesanan ${order.order_number}`}>
                                                    <i className="bi bi-eye fs-6" />
                                                </Link>
                                                {canUpdate && order.status !== 'completed' && order.status !== 'cancelled' && (
                                                    <button className="btn btn-icon btn-link text-warning p-1 mb-0 border-0" onClick={() => setEditOrder(order)} title="Update Status" aria-label={`Update status pesanan ${order.order_number}`}>
                                                        <i className="bi bi-pencil fs-6" />
                                                    </button>
                                                )}
                                                {canClose && order.status === 'cancelled' && (
                                                    <button className="btn btn-icon btn-link text-danger p-1 mb-0 border-0" onClick={() => deleteOrder(order.id)} title="Hapus" aria-label={`Hapus pesanan ${order.order_number}`}>
                                                        <i className="bi bi-trash fs-6" />
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                {orders.last_page > 1 && (
                    <div className="card-footer d-flex justify-content-between align-items-center">
                        <small className="text-muted">Menampilkan {orders.from}–{orders.to} dari {orders.total} pesanan</small>
                        <div className="d-flex gap-1">
                            {orders.links.map((link, i) => (
                                <button key={i} className={`btn btn-sm ${link.active ? 'btn-primary' : 'btn-outline-secondary'}`}
                                    disabled={!link.url}
                                    onClick={() => link.url && router.get(link.url)}
                                    dangerouslySetInnerHTML={{ __html: link.label }} />
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </AppLayout>
    );
}
