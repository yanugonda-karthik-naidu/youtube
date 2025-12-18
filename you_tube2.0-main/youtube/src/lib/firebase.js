// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCBtKcS7Dqt0h8_VahpRMZb0ryH-qDKrjI",
  authDomain: "fir-7e04e.firebaseapp.com",
  projectId: "fir-7e04e",
  storageBucket: "fir-7e04e.firebasestorage.app",
  messagingSenderId: "548930245022",
  appId: "1:548930245022:web:3218e834ec4775640d868f"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const provider = new GoogleAuthProvider();
export { auth, provider };
