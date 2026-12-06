import { initializeApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  GithubAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "firebase/auth";
import { 
  getFirestore, 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  onSnapshot, 
  query, 
  orderBy 
} from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "AIzaSyDpUvDMNqgT24pvaHY-xw8NHIIq4-saED4",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "hireflow-app-9acfa.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "hireflow-app-9acfa",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "hireflow-app-9acfa.firebasestorage.app",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "946405202634",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:946405202634:web:69216bdeef1ab0f065b233",
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || "G-V0N9BNY6QY"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export const googleProvider = new GoogleAuthProvider();
export const githubProvider = new GithubAuthProvider();

export {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  doc,
  setDoc,
  getDoc,
  collection,
  onSnapshot,
  query,
  orderBy
};
