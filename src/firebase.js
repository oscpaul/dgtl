// src/firebase.js

import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

/*
 * Replace these values with YOUR Firebase project settings.
 * Firebase Console
 *   → Project Settings
 *   → Your Apps
 *   → Web App
 */
const firebaseConfig = {
  apiKey: "AIzaSyDcOMOseuSOGi1hW33XtPYCA1i21tIkRpM",
  authDomain: "projectpaul-daf42.firebaseapp.com",
  projectId: "projectpaul-daf42",
  storageBucket: "projectpaul-daf42.firebasestorage.app",
  messagingSenderId: "256988362229",
  appId: "1:256988362229:web:5681b1f845f060e748dcbc",
  measurementId: "G-23T4D1VWDS"
};
// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Connect to Firestore
const firestore = getFirestore(app);

// Export Firestore so other files can use it
export { firestore };
