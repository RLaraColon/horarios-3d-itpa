// Configuración de Firebase v10+ (Modular SDK — Firestore, plan gratuito Spark)
// Si dejas las credenciales como están (placeholders), la aplicación operará
// automáticamente en modo local persistente con localStorage sin errores.

export const firebaseConfig = {
  apiKey: 'AIzaSyBtp7X2AXP8teYM5wTQ1c8stKwC7-g_NlI',
  authDomain: 'horarios-3d-itpa.firebaseapp.com',
  projectId: 'horarios-3d-itpa',
  storageBucket: 'horarios-3d-itpa.firebasestorage.app',
  messagingSenderId: '891131374885',
  appId: '1:891131374885:web:1b3beec0fa63e78cbfbecc'
};

const LOCAL_STORAGE_KEY = 'itpa_horarios_3d_ene_jun_2027_v1';
const FIRESTORE_COLLECTION = 'horarios_3d';
const FIRESTORE_DOC_ID = 'ene_jun_2027';

const CLIENT_ID = `client_${Math.random().toString(36).slice(2, 10)}`;

let db = null;
let firestoreApi = null;
let unsubscribeRemote = null;
let saveDebounceTimer = null;

export function isFirebaseConfigured() {
  return (
    Boolean(firebaseConfig.apiKey) &&
    !firebaseConfig.apiKey.startsWith('YOUR_') &&
    Boolean(firebaseConfig.projectId) &&
    !firebaseConfig.projectId.startsWith('YOUR_')
  );
}

export function loadLocalState() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (err) {
    console.warn('No se pudo leer localStorage:', err);
    return null;
  }
}

export function saveLocalState(state) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('No se pudo guardar en localStorage:', err);
  }
}

export function clearLocalState() {
  localStorage.removeItem(LOCAL_STORAGE_KEY);
}

/**
 * Inicializa el backend de persistencia (Firestore en tiempo real o localStorage).
 * @param {object} callbacks
 * @param {(state: object) => void} callbacks.onRemoteUpdate
 * @param {(mode: 'local'|'cloud'|'error', label: string) => void} callbacks.onStatusChange
 */
export async function initStorage({ onRemoteUpdate, onStatusChange }) {
  if (!isFirebaseConfigured()) {
    onStatusChange('local', 'Modo Local (localStorage)');
    return { mode: 'local' };
  }

  try {
    const appMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js');
    const fsMod = await import('https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js');

    const app = appMod.initializeApp(firebaseConfig);
    db = fsMod.getFirestore(app);
    firestoreApi = fsMod;

    const docRef = fsMod.doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);

    // Escucha en tiempo real para edición colaborativa entre jefaturas
    unsubscribeRemote = fsMod.onSnapshot(
      docRef,
      (snap) => {
        if (!snap.exists()) return;
        const payload = snap.data();
        if (!payload || !payload.state) return;
        // Evitar eco de nuestra propia escritura
        if (payload.lastClientId === CLIENT_ID) return;
        saveLocalState(payload.state);
        onRemoteUpdate(payload.state, payload.updatedBy || 'Otro departamento');
      },
      (error) => {
        console.error('Error en listener de Firestore:', error);
        onStatusChange('error', 'Sin conexión (respaldo local)');
      }
    );

    onStatusChange('cloud', 'Firebase en Tiempo Real');
    return { mode: 'cloud', docRef };
  } catch (err) {
    console.error('Fallo al inicializar Firebase, usando modo local:', err);
    onStatusChange('local', 'Modo Local (respaldo)');
    return { mode: 'local' };
  }
}

/**
 * Carga inicial: intenta Firestore si está configurado, o localStorage en su defecto.
 */
export async function loadInitialState(fallbackFactory) {
  if (isFirebaseConfigured() && db && firestoreApi) {
    try {
      const docRef = firestoreApi.doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
      const snap = await firestoreApi.getDoc(docRef);
      if (snap.exists() && snap.data()?.state) {
        const remoteState = snap.data().state;
        saveLocalState(remoteState);
        return remoteState;
      }
    } catch (err) {
      console.warn('No se pudo cargar desde Firestore, intentando localStorage:', err);
    }
  }

  const local = loadLocalState();
  if (local) return local;

  const initial = fallbackFactory();
  saveLocalState(initial);
  return initial;
}

/**
 * Guarda el estado inmediatamente en localStorage y con debounce en Firestore.
 */
export function persistState(state, updatedBy = 'Usuario ITPA') {
  saveLocalState(state);

  if (!isFirebaseConfigured() || !db || !firestoreApi) {
    return;
  }

  clearTimeout(saveDebounceTimer);
  saveDebounceTimer = setTimeout(async () => {
    try {
      const docRef = firestoreApi.doc(db, FIRESTORE_COLLECTION, FIRESTORE_DOC_ID);
      await firestoreApi.setDoc(docRef, {
        state,
        lastClientId: CLIENT_ID,
        updatedBy,
        updatedAt: new Date().toISOString()
      });
    } catch (err) {
      console.error('Error al sincronizar con Firestore:', err);
    }
  }, 450);
}

export function teardownStorage() {
  if (typeof unsubscribeRemote === 'function') {
    unsubscribeRemote();
    unsubscribeRemote = null;
  }
}
