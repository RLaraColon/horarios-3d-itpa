// Motor Anti-Cruces en Tiempo Real y Auditoría Docente — ITPA
import { HORAS_BLOQUES, DIAS_SEMANA, PROFESORES_BASE, AULAS_CATALOGO } from './catalogos-base.js';
import { countAssignedHours } from './materias-manager.js';

const IGNORED_TEACHERS = new Set(['', 'por asignar', 'sin asignar', 'pendiente', 'n/a', '-']);
const IGNORED_ROOMS = new Set(['', 'virtual', 'en linea', 'en línea', 'sin aula', 'por asignar', '-']);

/**
 * Quita acentos, signos de puntuación extra y normaliza espacios.
 */
export function stripAccentsAndLower(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Normaliza nombres de docentes ignorando acentos, mayúsculas y formato
 * "Apellidos, Nombre" vs "Nombre Apellidos" para comparación exacta.
 */
export function normalizeTeacherKey(name) {
  const raw = String(name || '').trim();
  if (!raw) return '';

  let reordered = raw;
  if (raw.includes(',')) {
    const parts = raw.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length >= 2) {
      reordered = `${parts.slice(1).join(' ')} ${parts[0]}`;
    }
  }

  const clean = stripAccentsAndLower(reordered).replace(/[.,;]/g, '');
  if (IGNORED_TEACHERS.has(clean)) return '';

  // Ordenar tokens alfabéticamente para unificar "Nombre Apellido1 Apellido2" y "Apellido1 Apellido2 Nombre"
  const tokens = clean.split(' ').filter(Boolean).sort();
  return tokens.join(' ');
}

/**
 * Normaliza clave de aula/laboratorio (ej. "LA2", "A1").
 */
export function normalizeRoomKey(room) {
  const clean = stripAccentsAndLower(room).replace(/\s+/g, '');
  if (IGNORED_ROOMS.has(clean)) return '';
  return clean.toUpperCase();
}

/**
 * Construye catálogo único de profesores y aulas para autocompletado.
 */
export function buildAutocompleteCatalogs(state) {
  const teacherMap = new Map();
  const roomSet = new Set(AULAS_CATALOGO);

  const registerTeacher = (name) => {
    const trimmed = String(name || '').trim();
    const key = normalizeTeacherKey(trimmed);
    if (!key) return;
    if (!teacherMap.has(key)) {
      teacherMap.set(key, trimmed);
    }
  };

  PROFESORES_BASE.forEach(registerTeacher);

  for (const carrera of state.carreras || []) {
    if (carrera.isMixto) {
      for (const b of carrera.bloquesMixto || []) {
        registerTeacher(b.docente);
        if (b.aula) roomSet.add(b.aula.trim().toUpperCase());
      }
      continue;
    }
    for (const grupo of carrera.grupos || []) {
      for (const mat of grupo.materias || []) {
        registerTeacher(mat.profesor);
        if (mat.aula) roomSet.add(mat.aula.trim().toUpperCase());
      }
    }
  }

  return {
    profesores: Array.from(teacherMap.values()).sort((a, b) => a.localeCompare(b, 'es')),
    aulas: Array.from(roomSet).sort((a, b) => a.localeCompare(b, 'es'))
  };
}

/**
 * Resuelve qué materia del grupo corresponde al valor de una celda en la matriz.
 */
export function resolveCellSubject(grupo, cellValue) {
  const val = String(cellValue ?? '').trim();
  if (!val) return null;

  const byNum = (grupo.materias || []).find((m) => String(m.num) === val);
  if (byNum) return byNum;

  if (/^ingl[eé]s$/i.test(val)) {
    const byEng = (grupo.materias || []).find((m) => /^ingl[eé]s$/i.test((m.nombre || '').trim()));
    if (byEng) return byEng;
  }

  return null;
}

/**
 * Ejecuta validación global en tiempo real:
 * - Cruces de docente entre cualquier carrera/grupo (respetando parallelGroupId)
 * - Empalmes de aula/laboratorio
 * - Diferencias entre horas asignadas y requeridas
 * - Tablero de auditoría docente
 */
export function validateState(state) {
  // Mapa por slot "row-col" -> lista de asignaciones activas
  const slotTeacherMap = new Map();
  const slotRoomMap = new Map();

  // Conflictos indexados por "carreraCodigo::grupoCodigo::row::col"
  const cellConflicts = new Map();
  const groupHasConflict = new Set();
  const allConflicts = [];

  // Acumulador para auditoría docente
  // teacherKey -> { displayName, totalHours, countedParallelSlots: Set, breakdown: Map, conflicts: number }
  const teacherAuditMap = new Map();

  const addCellConflict = (carreraCod, grupoCod, row, col, conflictObj) => {
    const key = `${carreraCod}::${grupoCod}::${row}::${col}`;
    if (!cellConflicts.has(key)) {
      cellConflicts.set(key, []);
    }
    cellConflicts.get(key).push(conflictObj);
    groupHasConflict.add(`${carreraCod}::${grupoCod}`);
  };

  // 1. Recorrer todas las carreras y grupos regulares
  for (const carrera of state.carreras || []) {
    if (carrera.isMixto) continue;

    for (const grupo of carrera.grupos || []) {
      const matriz = grupo.matriz || [];

      // Verificar horas requeridas vs asignadas por materia
      for (const mat of grupo.materias || []) {
        const assigned = countAssignedHours(grupo, mat);
        if (assigned !== Number(mat.horas)) {
          const diff = assigned - Number(mat.horas);
          const desc =
            diff < 0
              ? `${mat.clave ? mat.clave + ' ' : ''}${mat.nombre}: faltan ${Math.abs(diff)} hr(s) (${assigned}/${mat.horas}).`
              : `${mat.clave ? mat.clave + ' ' : ''}${mat.nombre}: excede por ${diff} hr(s) (${assigned}/${mat.horas}).`;

          allConflicts.push({
            type: 'hours',
            carreraCodigo: carrera.codigo,
            grupoCodigo: grupo.codigo,
            location: `${carrera.codigo} / ${grupo.codigo}`,
            description: desc
          });
        }
      }

      // Recorrer matriz 8x5
      for (let r = 0; r < HORAS_BLOQUES.length; r++) {
        const rowArr = matriz[r] || [];
        for (let c = 0; c < DIAS_SEMANA.length; c++) {
          const cellVal = String(rowArr[c] ?? '').trim();
          if (!cellVal) continue;

          const mat = resolveCellSubject(grupo, cellVal);
          if (!mat) continue;

          const slotKey = `${r}-${c}`;
          const parallelKey = stripAccentsAndLower(mat.parallelGroupId || '');
          const teacherKey = normalizeTeacherKey(mat.profesor);
          const roomKey = normalizeRoomKey(mat.aula);

          const entry = {
            carreraCodigo: carrera.codigo,
            carreraNombre: carrera.nombre,
            grupoCodigo: grupo.codigo,
            row: r,
            col: c,
            horaLabel: HORAS_BLOQUES[r],
            diaLabel: DIAS_SEMANA[c],
            materia: mat,
            parallelKey,
            teacherKey,
            roomKey
          };

          // Registrar para auditoría docente
          if (teacherKey) {
            if (!teacherAuditMap.has(teacherKey)) {
              teacherAuditMap.set(teacherKey, {
                key: teacherKey,
                displayName: mat.profesor.trim(),
                totalHours: 0,
                countedParallelSlots: new Set(),
                breakdown: new Map(),
                conflictCount: 0
              });
            }
            const tRecord = teacherAuditMap.get(teacherKey);
            const breakdownKey = `${carrera.codigo}::${grupo.codigo}::${mat.id}`;
            if (!tRecord.breakdown.has(breakdownKey)) {
              tRecord.breakdown.set(breakdownKey, {
                carreraCodigo: carrera.codigo,
                grupoCodigo: grupo.codigo,
                materiaNombre: mat.nombre,
                clave: mat.clave,
                parallelGroupId: mat.parallelGroupId || '',
                horas: 0
              });
            }
            tRecord.breakdown.get(breakdownKey).horas += 1;

            // Si es grupo paralelo, no duplicar horas al profesor en el mismo bloque horario
            if (parallelKey) {
              const pSlot = `${slotKey}::${parallelKey}`;
              if (!tRecord.countedParallelSlots.has(pSlot)) {
                tRecord.countedParallelSlots.add(pSlot);
                tRecord.totalHours += 1;
              }
            } else {
              tRecord.totalHours += 1;
            }

            // Registrar en mapa de ocupación por slot
            const tSlotKey = `${slotKey}::${teacherKey}`;
            if (!slotTeacherMap.has(tSlotKey)) slotTeacherMap.set(tSlotKey, []);
            slotTeacherMap.get(tSlotKey).push(entry);
          }

          // Registrar aula en mapa de ocupación por slot
          if (roomKey) {
            const rSlotKey = `${slotKey}::${roomKey}`;
            if (!slotRoomMap.has(rSlotKey)) slotRoomMap.set(rSlotKey, []);
            slotRoomMap.get(rSlotKey).push(entry);
          }
        }
      }
    }
  }

  // 2. Evaluar cruces de docentes
  let teacherClashCount = 0;
  for (const [, entries] of slotTeacherMap.entries()) {
    if (entries.length <= 1) continue;

    // Verificar si todos comparten el mismo parallelKey no vacío
    const firstParallel = entries[0].parallelKey;
    const allSameParallel =
      Boolean(firstParallel) && entries.every((e) => e.parallelKey === firstParallel);

    if (allSameParallel) continue;

    teacherClashCount += 1;
    const groupNames = entries.map((e) => `${e.carreraCodigo}-${e.grupoCodigo}`).join(' vs ');
    const sample = entries[0];

    const tAudit = teacherAuditMap.get(sample.teacherKey);
    if (tAudit) tAudit.conflictCount += 1;

    allConflicts.push({
      type: 'teacher',
      carreraCodigo: sample.carreraCodigo,
      grupoCodigo: sample.grupoCodigo,
      location: `${sample.diaLabel} ${sample.horaLabel}`,
      description: `Cruce de docente (${sample.materia.profesor}): ${groupNames}.`
    });

    for (const e of entries) {
      const others = entries
        .filter((o) => o !== e)
        .map((o) => `${o.carreraCodigo}-${o.grupoCodigo}`)
        .join(', ');
      addCellConflict(e.carreraCodigo, e.grupoCodigo, e.row, e.col, {
        type: 'teacher',
        message: `Cruce docente con ${others}`
      });
    }
  }

  // 3. Evaluar empalmes de aula/laboratorio
  let roomClashCount = 0;
  for (const [, entries] of slotRoomMap.entries()) {
    if (entries.length <= 1) continue;

    const firstParallel = entries[0].parallelKey;
    const allSameParallel =
      Boolean(firstParallel) && entries.every((e) => e.parallelKey === firstParallel);

    if (allSameParallel) continue;

    roomClashCount += 1;
    const groupNames = entries.map((e) => `${e.carreraCodigo}-${e.grupoCodigo}`).join(' vs ');
    const sample = entries[0];

    allConflicts.push({
      type: 'room',
      carreraCodigo: sample.carreraCodigo,
      grupoCodigo: sample.grupoCodigo,
      location: `${sample.diaLabel} ${sample.horaLabel}`,
      description: `Empalme de aula ${sample.roomKey}: ${groupNames}.`
    });

    for (const e of entries) {
      const others = entries
        .filter((o) => o !== e)
        .map((o) => `${o.carreraCodigo}-${o.grupoCodigo}`)
        .join(', ');
      addCellConflict(e.carreraCodigo, e.grupoCodigo, e.row, e.col, {
        type: 'room',
        message: `Aula ${e.roomKey} ocupada en ${others}`
      });
    }
  }

  const teacherAudit = Array.from(teacherAuditMap.values())
    .map((t) => ({
      key: t.key,
      displayName: t.displayName,
      totalHours: t.totalHours,
      conflictCount: t.conflictCount,
      breakdown: Array.from(t.breakdown.values())
    }))
    .sort((a, b) => b.totalHours - a.totalHours || a.displayName.localeCompare(b.displayName, 'es'));

  const hourMismatchCount = allConflicts.filter((c) => c.type === 'hours').length;

  return {
    cellConflicts,
    groupHasConflict,
    allConflicts,
    teacherAudit,
    summary: {
      teacherClashes: teacherClashCount,
      roomClashes: roomClashCount,
      hourMismatches: hourMismatchCount,
      totalIssues: teacherClashCount + roomClashCount + hourMismatchCount
    }
  };
}

/**
 * Verifica rápidamente si asignar una materia específica en (row, col) de un grupo
 * generaría un cruce con otro grupo/carrera, para mostrar advertencias preventivas.
 */
export function getSlotBusyInfo(state, targetCarreraCod, targetGrupoCod, row, col) {
  const busyTeachers = new Map();
  const busyRooms = new Map();

  for (const carrera of state.carreras || []) {
    if (carrera.isMixto) continue;
    for (const grupo of carrera.grupos || []) {
      if (carrera.codigo === targetCarreraCod && grupo.codigo === targetGrupoCod) continue;
      const cellVal = grupo.matriz?.[row]?.[col];
      if (!cellVal) continue;
      const mat = resolveCellSubject(grupo, cellVal);
      if (!mat) continue;

      const tKey = normalizeTeacherKey(mat.profesor);
      const rKey = normalizeRoomKey(mat.aula);
      const pKey = stripAccentsAndLower(mat.parallelGroupId || '');
      const label = `${carrera.codigo}-${grupo.codigo}`;

      if (tKey) {
        if (!busyTeachers.has(tKey)) busyTeachers.set(tKey, []);
        busyTeachers.get(tKey).push({ label, parallelKey: pKey });
      }
      if (rKey) {
        if (!busyRooms.has(rKey)) busyRooms.set(rKey, []);
        busyRooms.get(rKey).push({ label, parallelKey: pKey });
      }
    }
  }

  return { busyTeachers, busyRooms };
}
