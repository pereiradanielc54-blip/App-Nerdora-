import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyDxhpgwE95ddiqzeaya1F_Lh9j47ZTj2Fs",
  authDomain: "guia-dos-otakus.firebaseapp.com",
  projectId: "guia-dos-otakus",
  storageBucket: "guia-dos-otakus.firebasestorage.app",
  messagingSenderId: "833996146881",
  appId: "1:833996146881:web:c1fb81823cebd74fa5ec40",
};

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });
