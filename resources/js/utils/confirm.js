import Swal from 'sweetalert2';

export async function confirmAction({
    title = 'Konfirmasi',
    text = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
    confirmText = 'Ya, Lanjutkan',
    cancelText = 'Batal',
    icon = 'warning',
    confirmButtonColor = '#dc3545',
} = {}) {
    const result = await Swal.fire({
        title,
        text,
        icon,
        showCancelButton: true,
        confirmButtonText: confirmText,
        cancelButtonText: cancelText,
        confirmButtonColor,
        reverseButtons: true,
    });

    return result.isConfirmed;
}
