import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBPZiAifD01z9LCy1N99cJySXHIZX9mlRU",
  authDomain: "tuapilatesstudio-c07fb.firebaseapp.com",
  projectId: "tuapilatesstudio-c07fb",
  storageBucket: "tuapilatesstudio-c07fb.firebasestorage.app",
  messagingSenderId: "874997461300",
  appId: "1:874997461300:web:d4484c13cac6c81811f561",
  measurementId: "G-N7GZVNCX6K"
};


// Firebase'i başlat
const app = initializeApp(firebaseConfig);

// Uygulamanın diğer yerlerinde kullanmak üzere servisleri dışa aktar
export const auth = getAuth(app);
export const db = getFirestore(app);