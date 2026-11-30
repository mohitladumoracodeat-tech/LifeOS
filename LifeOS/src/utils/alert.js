import Swal from 'sweetalert2'

/** Read a live CSS custom property from :root (resolves theme tokens at call time) */
function cssVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || undefined
}

/** Resolve background and text colors from current active theme via CSS vars */
function getThemeColors() {
  const bg = cssVar('--bg-main') || (document.documentElement.classList.contains('dark') ? '#111B18' : '#F5F3ED')
  const text = cssVar('--text-primary') || (document.documentElement.classList.contains('dark') ? '#E8E2D9' : '#1B2A26')
  return { bg, text }
}

export const alertSuccess = ({ title = 'Success!', text = '', timer = 2500 } = {}) => {
  const { bg, text: color } = getThemeColors()
  return Swal.fire({
    icon: 'success',
    title,
    text,
    timer,
    timerProgressBar: true,
    showConfirmButton: false,
    customClass: {
      popup: 'lifeos-swal',
      title: 'lifeos-swal-title',
      htmlContainer: 'lifeos-swal-html',
    },
    background: bg,
    color,
    iconColor: cssVar('--color-success') || '#66856A',
  })
}

export const alertError = ({ title = 'Something went wrong', text = 'Please check your inputs and try again.' } = {}) => {
  const { bg, text: color } = getThemeColors()
  return Swal.fire({
    icon: 'error',
    title,
    text,
    customClass: {
      popup: 'lifeos-swal',
      title: 'lifeos-swal-title',
      htmlContainer: 'lifeos-swal-html',
      confirmButton: 'lifeos-swal-confirm',
    },
    background: bg,
    color,
    confirmButtonText: 'Dismiss',
    iconColor: cssVar('--color-danger') || '#B85D55',
  })
}

export const alertConfirm = async ({
  title = 'Are you sure?',
  text = 'This action cannot be undone.',
  confirmText = 'Yes, continue',
  cancelText = 'Cancel',
  icon = 'warning',
} = {}) => {
  const { bg, text: color } = getThemeColors()
  return Swal.fire({
    icon,
    title,
    text,
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: cancelText,
    reverseButtons: true,
    customClass: {
      popup: 'lifeos-swal',
      title: 'lifeos-swal-title',
      htmlContainer: 'lifeos-swal-html',
      confirmButton: 'lifeos-swal-confirm',
      cancelButton: 'lifeos-swal-cancel',
    },
    background: bg,
    color,
    iconColor: cssVar('--color-warning') || '#C18B49',
  })
}

export const alertInfo = ({ title, text, timer = 3000 } = {}) => {
  const { bg, text: color } = getThemeColors()
  return Swal.fire({
    icon: 'info',
    title,
    text,
    timer,
    timerProgressBar: true,
    showConfirmButton: false,
    customClass: {
      popup: 'lifeos-swal',
      title: 'lifeos-swal-title',
      htmlContainer: 'lifeos-swal-html',
    },
    background: bg,
    color,
    iconColor: cssVar('--color-info') || '#66899A',
  })
}
