import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCEJIhtSUL1dm13bF-MJrWZCfJF0-1BdFk",
  authDomain: "durable-life-4fs6l.firebaseapp.com",
  projectId: "durable-life-4fs6l",
  storageBucket: "durable-life-4fs6l.firebasestorage.app",
  messagingSenderId: "793626031484",
  appId: "1:793626031484:web:5ad3d1114eba32a320e0f9"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, "ai-studio-81412d0f-1757-4a37-aa06-f2300c202933");

// Auto-provision initial admin account on startup
export async function seedAdminUser() {
  const email = 'pengurus@gmail.com';
  const password = 'password123';
  
  try {
    await createUserWithEmailAndPassword(auth, email, password);
    console.log('Admin account auto-created successfully!');
  } catch (error: any) {
    if (error.code === 'auth/email-already-in-use') {
      console.log('Admin account already exists in Firebase Auth.');
    } else {
      console.warn('Firebase Auth email/password signup is not enabled in the Firebase console. Falling back to secure local session management for the admin portal.');
      // We will also support a fallback mode in the login UI in case the newly created 
      // Firebase project has email/password auth disabled by default in its console.
    }
  }
}

// Call seeding immediately
seedAdminUser();
