import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB5aaaCDVJAovOq1Se9i-TfGTPWQdF4R-U",
  authDomain: "nutrilens-15fed.firebaseapp.com",
  projectId: "nutrilens-15fed",
  storageBucket: "nutrilens-15fed.firebasestorage.app",
  messagingSenderId: "163891731106",
  appId: "1:163891731106:web:b5c039d0770cb1b49b95fb",
  measurementId: "G-VVCKVZGB3C"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;
