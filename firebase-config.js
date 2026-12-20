// 1) Pega aquí la configuración de tu proyecto de Firebase
//    (Consola de Firebase → Configuración del proyecto → Tus apps → App web → firebaseConfig).
export const firebaseConfig = {
  apiKey: "AIzaSyCgNjKES0thhE5GlVgCDT0QvLkjeYT4pfI",
  authDomain: "cuaderno-entrenador-a272b.firebaseapp.com",
  projectId: "cuaderno-entrenador-a272b",
  storageBucket: "cuaderno-entrenador-a272b.firebasestorage.app",
  messagingSenderId: "76306027055",
  appId: "1:76306027055:web:80ae30994a1655a81e6cda"
};

// 2) Correo(s) de administrador. Debe coincidir con firestore.rules.
export const ADMINS = ["prico@p.csmb.es"];

// Solo para pruebas locales con los emuladores de Firebase. Déjalo en false.
export const USE_EMULATORS = false;
