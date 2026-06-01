import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyDwdK2E9bMSRu1-Sakomy1pWhu44jqj3oE",
  authDomain: "rainshare.firebaseapp.com",
  projectId: "rainshare",
  storageBucket: "rainshare.firebasestorage.app",
  messagingSenderId: "1098922261173",
  appId: "1:1098922261173:web:95aaa318de12c3f33fdcfc",
  measurementId: "G-8C69GQ0LKL",
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);