import { useEffect, useId } from 'react';

export default function Modal({ title, onClose, size = '', children, footer }) {
    const titleId = useId();

    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === 'Escape' && onClose) {
                onClose();
            }
        };
        document.addEventListener('keydown', handleKeyDown);
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            document.body.style.overflow = prevOverflow;
        };
    }, [onClose]);

    return (
        <div
            className="modal fade show d-block"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex="-1"
            style={{ backgroundColor: 'rgba(0, 0, 0, 0.5)' }}
            onClick={(e) => {
                if (e.target === e.currentTarget && onClose) {
                    onClose();
                }
            }}
        >
            <div className={`modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}`.trim()}>
                <div className="modal-content">
                    <div className="modal-header">
                        <h5 className="modal-title" id={titleId}>{title}</h5>
                        <button type="button" className="btn-close" aria-label="Tutup" onClick={onClose} />
                    </div>
                    <div className="modal-body">{children}</div>
                    {footer && <div className="modal-footer">{footer}</div>}
                </div>
            </div>
        </div>
    );
}
