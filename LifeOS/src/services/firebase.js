// Import the functions you need from the SDKs you need
import { initializeApp } from 'firebase/app'
import { getAnalytics, isSupported } from 'firebase/analytics'
import { getAuth } from 'firebase/auth'

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
export const firebaseConfig = {
  apiKey: "AIzaSyC2WfBC8CrsewyAyMbwgME3isFheoknBwo",
  authDomain: "life-os-e9fbf.firebaseapp.com",
  projectId: "life-os-e9fbf",
  storageBucket: "life-os-e9fbf.firebasestorage.app",
  messagingSenderId: "546852279425",
  appId: "1:546852279425:web:70db9f3eb0e75f28a42980",
  measurementId: "G-80BWGYB1KV"
}

// Initialize Firebase App
export const app = initializeApp(firebaseConfig)

// Initialize Firebase Authentication
export const auth = getAuth(app)

// Initialize Firebase Analytics with environment capability check
export let analytics = null
if (typeof window !== 'undefined') {
  isSupported()
    .then((supported) => {
      if (supported) {
        analytics = getAnalytics(app)
      }
    })
    .catch(() => {
      // Analytics unsupported in headless or restricted browser environments
    })
}

export default app
