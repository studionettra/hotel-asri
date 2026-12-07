import Swal from 'sweetalert2';

const Toast = Swal.mixin({
    toast: true,
    position: 'top-end',
    showConfirmButton: false,
    timer: 3500,
    timerProgressBar: true,
    didOpen: (toast) => {
        toast.onmouseenter = Swal.stopTimer;
        toast.onmouseleave = Swal.resumeTimer;
    },
});

const FLASH_TYPES = [
    { key: 'success', icon: 'success', title: 'Berhasil' },
    { key: 'error', icon: 'error', title: 'Gagal' },
    { key: 'warning', icon: 'warning', title: 'Perhatian' },
    { key: 'info', icon: 'info', title: 'Informasi' },
];

export function showToast(icon, title, text) {
    return Toast.fire({
        icon,
        title,
        text,
    });
}

export function showFlashToast(flash) {
    if (!flash) {
        return;
    }

    for (const { key, icon, title } of FLASH_TYPES) {
        if (flash[key]) {
            showToast(icon, title, flash[key]);
            break;
        }
    }
}
