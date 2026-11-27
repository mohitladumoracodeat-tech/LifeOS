import Swal from 'sweetalert2'

const getThemeClass = () => {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

export const alertSuccess = ({ title = 'Success!', text = '', timer = 2500 } = {}) => {
  const isDark = getThemeClass() === 'dark'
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
    background: isDark ? '#0F111B' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    iconColor: '#10B981',
  })
}

export const alertError = ({ title = 'Something went wrong', text = 'Please check your inputs and try again.' } = {}) => {
  const isDark = getThemeClass() === 'dark'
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
    background: isDark ? '#0F111B' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    confirmButtonText: 'Dismiss',
    iconColor: '#F43F5E',
  })
}

export const alertConfirm = async ({
  title = 'Are you sure?',
  text = 'This action cannot be undone.',
  confirmText = 'Yes, continue',
  cancelText = 'Cancel',
  icon = 'warning',
} = {}) => {
  const isDark = getThemeClass() === 'dark'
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
    background: isDark ? '#0F111B' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    iconColor: '#F59E0B',
  })
}

export const alertInfo = ({ title, text, timer = 3000 } = {}) => {
  const isDark = getThemeClass() === 'dark'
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
    background: isDark ? '#0F111B' : '#FFFFFF',
    color: isDark ? '#F8FAFC' : '#0F172A',
    iconColor: '#8B5CF6',
  })
}
