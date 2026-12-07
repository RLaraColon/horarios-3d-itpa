# Sistema 3D de Horarios — IT Pabellón de Arteaga (ITPA)

Aplicación web colaborativa, sin backend propio y lista para **GitHub Pages**, diseñada para la planeación académica del periodo **Enero–Junio 2027** del Instituto Tecnológico de Pabellón de Arteaga (ITPA) bajo el formato institucional **3D Horarios**.

## Características Principales

- **Formato Institucional 3D Acoplado:** Cada grupo cuenta con su **Tabla de Materias** (`NUM`, `MATERIA`, `PROFESOR`, `AULA`, `ASIG / REQ`) vinculada en tiempo real a su **Matriz Semanal** (`7:00 - 15:00`, `LUNES` a `VIERNES`) con soporte para etiquetas especiales (`Extraescolares`, `Inglés`, `SSL`, `RPL`).
- **Carreras y Grupos Precargados (Ene–Jun 2027):**
  - **IIA** (`IIAR-2024-248`): `IA2` y `IA4` con retícula precargada.
  - **ILOG**: `IL2`, `IL4`, `IL6`, `IL8`.
  - **IGEM**: `IG2`, `IG4`, `IG6`, `IG8`.
  - **ITIC**: `IT2`, `IT4`, `IT6`, `IT8`.
  - **IMCT**: `M2A`, `M2B`, `IM4`, `IM6`, `IM8`.
  - **IIND**: `N2A`, `N2B`, `N4A`, `N6A`, `N8A`.
  - **MIXTO**: Bloques modulares (`SESIÓN` LÍNEA/PRESENCIAL, `HORARIO FICTICIO`, `PERIODO`, `DOCENTE`, `HORARIO`, `AULA`).
- **Gestor Dinámico de Materias:** Alta, edición en línea, cambio de semestre/grupo y eliminación con reindexado automático de `NUM` y limpieza de matriz.
- **Motor Anti-Cruces en Tiempo Real:**
  - Normalización de nombres de docentes (ignora acentos, mayúsculas y formato `Apellidos, Nombre` vs `Nombre Apellidos`).
  - Detección simultánea de cruces de docente y empalmes de aula/laboratorio (`A1..A17`, `B1..B17`, `D8..D9`, `LA2`, `LA3`, `LB1..LB3`, etc.) entre todas las carreras y grupos.
  - Soporte para **Grupos Paralelos / Fusionados** mediante un ID compartido sin falsos cruces ni duplicación de horas.
- **Tablero de Auditoría Docente y Centro de Conflictos:** Carga horaria total por profesor, desglose por carrera/grupo, buscador instantáneo y salto directo al grupo con conflicto.
- **Importación y Exportación Excel (`.xlsx`):** Mediante SheetJS (`xlsx`) vía CDN para importar históricos (ej. `3D Horarios Ene-Jun-2025.xlsx`) y exportar el libro completo en formato 3D.
- **Persistencia Dual:** Funciona inmediatamente en **Modo Local (`localStorage`)** o sincronizado en **Tiempo Real con Firebase Firestore (plan gratuito Spark)**.

---

## Estructura de Archivos

```text
horarios-3d-itpa/
├── index.html
├── README.md
├── css/
│   └── styles.css
└── js/
    ├── app.js
    ├── catalogos-base.js
    ├── excel-io.js
    ├── firebase-config.js
    ├── materias-manager.js
    └── validator.js
```

---

## Cómo Conectar Firebase (Plan Gratuito Spark)

Si dejas las credenciales por defecto en `js/firebase-config.js`, la aplicación trabajará en **Modo Local (`localStorage`)**. Para habilitar la edición colaborativa en tiempo real entre jefaturas y Subdirección Académica:

1. Entra a [Firebase Console](https://console.firebase.google.com/) e inicia sesión con tu cuenta de Google.
2. Haz clic en **Agregar proyecto** (ej. `horarios-3d-itpa`) y selecciona el plan gratuito **Spark**.
3. En el menú izquierdo ve a **Compilación → Firestore Database** y haz clic en **Crear base de datos**.
   - Elige la ubicación más cercana (ej. `us-central1`) y selecciona **Comenzar en modo de prueba** (o configura reglas para permitir lectura/escritura al documento `horarios_3d/ene_jun_2027`).
   - Ejemplo de reglas en Firestore para uso interno del equipo de planeación:
     ```text
     rules_version = '2';
     service cloud.firestore {
       match /databases/{database}/documents {
         match /horarios_3d/{document=**} {
           allow read, write: if true;
         }
       }
     }
     ```
     *(Para mayor seguridad en producción, habilita Firebase Authentication con correos institucionales `@pabellon.tecnm.mx` y cambia `if true` por `if request.auth != null`.)*
4. En la página principal del proyecto (ícono de engrane → **Configuración del proyecto**), baja a **Tus apps**, haz clic en el ícono web (`</>`) y registra la app (ej. `horarios-3d-web`).
5. Copia el objeto `firebaseConfig` generado y pégalo en `js/firebase-config.js` reemplazando los valores `YOUR_*`:
   ```js
   export const firebaseConfig = {
     apiKey: "AIzaSy...",
     authDomain: "horarios-3d-itpa.firebaseapp.com",
     projectId: "horarios-3d-itpa",
     storageBucket: "horarios-3d-itpa.appspot.com",
     messagingSenderId: "1234567890",
     appId: "1:1234567890:web:abcdef"
   };
   ```
6. Al recargar la aplicación, el indicador superior cambiará a **Firebase en Tiempo Real** (punto verde).

---

## Cómo Desplegar en GitHub Pages

1. Crea un repositorio nuevo en GitHub (ej. `horarios-3d-itpa`).
2. Sube todos los archivos de este proyecto a la rama `main`:
   ```bash
   git init
   git add .
   git commit -m "Sistema 3D de Horarios ITPA Ene-Jun 2027"
   git branch -M main
   git remote add origin https://github.com/TU-USUARIO/horarios-3d-itpa.git
   git push -u origin main
   ```
3. En GitHub, abre tu repositorio y ve a **Settings → Pages**.
4. En **Build and deployment**:
   - **Source:** `Deploy from a branch`
   - **Branch:** `main` y carpeta `/ (root)`
   - Haz clic en **Save**.
5. Espera ~1 minuto y GitHub Pages publicará tu aplicación en:
   `https://TU-USUARIO.github.io/horarios-3d-itpa/`

> **Nota sobre desarrollo local:** Como la aplicación usa JavaScript ES Modules (`type="module"`), para probarla localmente en tu computadora usa un servidor estático (por ejemplo `npx serve .` o la extensión *Live Server* de VS Code) en lugar de abrir `index.html` con `file://`.
