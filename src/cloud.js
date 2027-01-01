// Allt som pratar med Firebase. Laddas separat, se cloudLoader.js.
import { initializeApp } from 'firebase/app';
import { getAuth, signInWithPopup, GoogleAuthProvider, signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth';
import { getFirestore, collection, addDoc, setDoc, onSnapshot, query, where, deleteDoc, doc } from 'firebase/firestore';

const app = initializeApp({
  apiKey: 'AIzaSyCjnV83LrQ-I-5WMf-6EJ9xqV5xnufO6LQ',
  authDomain: 'whiteboard-klassrum.firebaseapp.com',
  projectId: 'whiteboard-klassrum',
  storageBucket: 'whiteboard-klassrum.firebasestorage.app',
  messagingSenderId: '298760316508',
  appId: '1:298760316508:web:55608b567db408f14ae899',
});
const auth = getAuth(app);
const db = getFirestore(app);

const readDocs = (snap) => snap.docs.map((d) => ({ ...d.data(), id: d.id }));

// Elever (och tavlor utan Google-inloggning) är anonymt inloggade.
export const ensureUser = async () => {
  await auth.authStateReady();
  if (!auth.currentUser) await signInAnonymously(auth);
};

export const watchUser = (cb) => onAuthStateChanged(auth, (u) => cb(u && !u.isAnonymous ? u : null));
export const login = () => signInWithPopup(auth, new GoogleAuthProvider());
export const logout = () => signOut(auth);

export const watchTemplates = (uid, cb, onError) =>
  onSnapshot(query(collection(db, 'templates'), where('userId', '==', uid)), (s) => cb(readDocs(s)), onError);
export const saveTemplate = async (id, data) => {
  if (id) {
    await setDoc(doc(db, 'templates', id), data);
    return id;
  }
  return (await addDoc(collection(db, 'templates'), data)).id;
};
export const deleteTemplate = (id) => deleteDoc(doc(db, 'templates', id));

// kind är 'checkins' eller 'exittickets'. Hämtar bara den här tavlans svar.
export const watchAnswers = (kind, boardId, cb, onError) =>
  onSnapshot(query(collection(db, kind), where('boardId', '==', boardId)), (s) => cb(readDocs(s)), onError);
export const sendAnswer = (kind, data) => addDoc(collection(db, kind), { ...data, timestamp: new Date() });
