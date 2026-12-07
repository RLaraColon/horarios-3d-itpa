// Gestor Dinámico de Materias y Reindexado Automático de Matrices 3D
import { createEmptyMatrix, ETIQUETAS_ESPECIALES } from './catalogos-base.js';

export function generateId(prefix = 'mat') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Reindexa los números NUM (1..N) de las materias de un grupo y actualiza
 * simultáneamente todas las referencias numéricas en su matriz semanal.
 * @param {object} grupo
 * @param {Set<number>} [removedNums] - Números eliminados cuyas celdas deben limpiarse
 */
export function reindexGroupSubjects(grupo, removedNums = new Set()) {
  if (!Array.isArray(grupo.matriz) || grupo.matriz.length === 0) {
    grupo.matriz = createEmptyMatrix();
  }

  const numMapping = new Map();
  grupo.materias.forEach((mat, idx) => {
    const oldNum = Number(mat.num);
    const newNum = idx + 1;
    if (!Number.isNaN(oldNum) && oldNum > 0) {
      numMapping.set(String(oldNum), String(newNum));
    }
    mat.num = newNum;
  });

  const removedSet = new Set(Array.from(removedNums).map((n) => String(n)));

  grupo.matriz = grupo.matriz.map((row) =>
    row.map((cell) => {
      const val = String(cell ?? '').trim();
      if (!val) return '';
      if (ETIQUETAS_ESPECIALES.includes(val)) return val;
      if (removedSet.has(val)) return '';
      if (numMapping.has(val)) return numMapping.get(val);
      return '';
    })
  );
}

/**
 * Agrega una nueva materia al grupo asignando automáticamente el siguiente NUM.
 */
export function addMateria(grupo, data) {
  const nextNum = grupo.materias.length + 1;
  const nueva = {
    id: generateId('mat'),
    num: nextNum,
    clave: (data.clave || '').trim().toUpperCase(),
    nombre: (data.nombre || '').trim(),
    horas: Math.max(1, Number(data.horas) || 4),
    profesor: (data.profesor || '').trim(),
    aula: (data.aula || '').trim().toUpperCase(),
    parallelGroupId: (data.parallelGroupId || '').trim()
  };
  grupo.materias.push(nueva);
  return nueva;
}

/**
 * Actualiza campos de una materia existente en el grupo.
 */
export function updateMateria(grupo, materiaId, updates) {
  const mat = grupo.materias.find((m) => m.id === materiaId);
  if (!mat) return null;

  if (updates.clave !== undefined) mat.clave = String(updates.clave).trim().toUpperCase();
  if (updates.nombre !== undefined) mat.nombre = String(updates.nombre).trim();
  if (updates.horas !== undefined) mat.horas = Math.max(1, Number(updates.horas) || 1);
  if (updates.profesor !== undefined) mat.profesor = String(updates.profesor).trim();
  if (updates.aula !== undefined) mat.aula = String(updates.aula).trim().toUpperCase();
  if (updates.parallelGroupId !== undefined) {
    mat.parallelGroupId = String(updates.parallelGroupId).trim();
  }
  return mat;
}

/**
 * Elimina una materia, limpia sus bloques horarios en la matriz y reindexa NUM.
 */
export function deleteMateria(grupo, materiaId) {
  const idx = grupo.materias.findIndex((m) => m.id === materiaId);
  if (idx === -1) return false;

  const [removed] = grupo.materias.splice(idx, 1);
  const removedNums = new Set([removed.num]);
  reindexGroupSubjects(grupo, removedNums);
  return true;
}

/**
 * Mueve una materia a otro grupo dentro de la misma carrera, limpiando sus
 * celdas en la matriz origen y reindexando ambos grupos.
 */
export function moveMateriaToGroup(carrera, sourceGroupCodigo, targetGroupCodigo, materiaId) {
  if (sourceGroupCodigo === targetGroupCodigo) {
    throw new Error('El grupo destino debe ser diferente al grupo actual.');
  }

  const source = carrera.grupos.find((g) => g.codigo === sourceGroupCodigo);
  const target = carrera.grupos.find((g) => g.codigo === targetGroupCodigo);
  if (!source || !target) {
    throw new Error('No se encontró el grupo origen o destino.');
  }

  const idx = source.materias.findIndex((m) => m.id === materiaId);
  if (idx === -1) {
    throw new Error('No se encontró la materia seleccionada.');
  }

  const [moved] = source.materias.splice(idx, 1);
  const removedNums = new Set([moved.num]);
  reindexGroupSubjects(source, removedNums);

  moved.num = target.materias.length + 1;
  target.materias.push(moved);
  return moved;
}

/**
 * Cuenta las horas asignadas en la matriz semanal para una materia.
 */
export function countAssignedHours(grupo, materia) {
  if (!grupo?.matriz || !materia) return 0;
  const targetNum = String(materia.num);
  const isEnglishSubject = /^ingl[eé]s$/i.test((materia.nombre || '').trim());

  let count = 0;
  for (const row of grupo.matriz) {
    for (const cell of row) {
      const val = String(cell ?? '').trim();
      if (val === targetNum) {
        count += 1;
      } else if (isEnglishSubject && val === 'Inglés') {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Gestión de bloques en Modalidad Mixta (MIXTO).
 */
export function addMixtoBloque(carreraMixto, data = {}) {
  if (!Array.isArray(carreraMixto.bloquesMixto)) {
    carreraMixto.bloquesMixto = [];
  }
  const bloque = {
    id: generateId('mix'),
    grupoMateria: (data.grupoMateria || '').trim(),
    sesion: data.sesion === 'PRESENCIAL' ? 'PRESENCIAL' : 'LÍNEA',
    horarioFicticio: (data.horarioFicticio || '').trim(),
    periodo: (data.periodo || '').trim(),
    docente: (data.docente || '').trim(),
    horario: (data.horario || '').trim(),
    aula: (data.aula || '').trim().toUpperCase()
  };
  carreraMixto.bloquesMixto.push(bloque);
  return bloque;
}

export function updateMixtoBloque(carreraMixto, id, updates) {
  const bloque = (carreraMixto.bloquesMixto || []).find((b) => b.id === id);
  if (!bloque) return null;
  Object.assign(bloque, updates);
  if (bloque.aula) bloque.aula = bloque.aula.trim().toUpperCase();
  return bloque;
}

export function deleteMixtoBloque(carreraMixto, id) {
  if (!Array.isArray(carreraMixto.bloquesMixto)) return false;
  const idx = carreraMixto.bloquesMixto.findIndex((b) => b.id === id);
  if (idx === -1) return false;
  carreraMixto.bloquesMixto.splice(idx, 1);
  return true;
}
