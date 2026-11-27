// Format Firebase auth error codes into friendly, actionable messages
export function formatAuthError(errorCode) {
  switch (errorCode) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Invalid email address or password provided.'
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists.'
    case 'auth/weak-password':
      return 'Password is too weak. Please use at least 8 characters.'
    case 'auth/invalid-email':
      return 'Please enter a valid email address format.'
    case 'auth/network-request-failed':
      return 'Network communication failure. Please verify your internet connection.'
    case 'auth/too-many-requests':
      return 'Access temporarily blocked due to too many failed attempts. Try again later.'
    default:
      return 'Authentication could not be completed. Please check your credentials.'
  }
}

export default formatAuthError
