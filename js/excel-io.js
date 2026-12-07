// Importación y Exportación de Archivos Excel (.xlsx) en Formato Institucional 3D — ITPA
import {
  HORAS_BLOQUES,
  DIAS_SEMANA,
  ETIQUETAS_ESPECIALES,
  createEmptyMatrix
} from './catalogos-base.js';
import { generateId, reindexGroupSubjects } from './materias-manager.js';
import { stripAccentsAndLower } from './validator.js';

function ensureXLSX() {
  if (!window.XLSX) {
    throw new Error('La librería SheetJS (XLSX) no está cargada. Verifica tu conexión a internet.');
  }
  return window.XLSX;
}

/**
 * Exporta el libro completo .xlsx respetando el formato institucional 3D del ITPA.
 */
export function exportWorkbook3D(state) {
  const XLSX = ensureXLSX();
  const wb = XLSX.utils.book_new();

  for (const carrera of state.carreras || []) {
    const aoa = [];
    aoa.push(['INSTITUTO TECNOLÓGICO DE PABELLÓN DE ARTEAGA (ITPA)']);
    aoa.push([`SISTEMA 3D DE HORARIOS — PERIODO: ${state.periodo || 'Enero–Junio 2027'}`]);
    aoa.push([`CARRERA: ${carrera.nombre} (${carrera.codigo})`, '', `RETÍCULA: ${carrera.reticula || ''}`]);
    aoa.push([]);

    if (carrera.isMixto) {
      aoa.push(['GRUPO / MATERIA', 'SESIÓN', 'HORARIO FICTICIO', 'PERIODO', 'DOCENTE', 'HORARIO', 'AULA']);
      for (const b of carrera.bloquesMixto || []) {
        aoa.push([
          b.grupoMateria || '',
          b.sesion || 'LÍNEA',
          b.horarioFicticio || '',
          b.periodo || '',
          b.docente || '',
          b.horario || '',
          b.aula || ''
        ]);
      }
    } else {
      for (const grupo of carrera.grupos || []) {
        aoa.push([`GRUPO: ${grupo.codigo}`, `SEMESTRE: ${grupo.semestre || ''}`]);
        aoa.push(['NUM', 'MATERIA', 'PROFESOR', 'AULA', 'CLAVE', 'HORAS REQ']);

        for (const mat of grupo.materias || []) {
          const materiaTexto = `${mat.nombre} (${mat.horas} horas)`;
          aoa.push([
            mat.num,
            materiaTexto,
            mat.profesor || '',
            mat.aula || '',
            mat.clave || '',
            mat.horas
          ]);
        }

        aoa.push([]);
        aoa.push(['HORA', ...DIAS_SEMANA]);

        const matriz = grupo.matriz || createEmptyMatrix();
        HORAS_BLOQUES.forEach((horaLabel, rIdx) => {
          const rowVals = DIAS_SEMANA.map((_, cIdx) => matriz[rIdx]?.[cIdx] ?? '');
          aoa.push([horaLabel, ...rowVals]);
        });

        aoa.push([]);
        aoa.push([]);
      }
    }

    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws['!cols'] = [
      { wch: 16 },
      { wch: 44 },
      { wch: 28 },
      { wch: 14 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 }
    ];

    const sheetName = String(carrera.codigo || 'CARRERA').slice(0, 31);
    XLSX.utils.book_append_sheet(wb, ws, sheetName);
  }

  const fileName = `3D_Horarios_ITPA_${(state.periodo || 'Ene-Jun-2027').replace(/[^\w-]+/g, '_')}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

/**
 * Extrae nombre y horas de una cadena como "Cálculo Integral (5 horas)" o "Taller de Ética (4 hrs)".
 */
function parseMateriaNombreYHoras(rawText, explicitHours) {
  const text = String(rawText || '').trim();
  const match = text.match(/^(.*?)\s*\((\d+)\s*(?:horas?|hrs?|h)\)\s*$/i);
  if (match) {
    return {
      nombre: match[1].trim(),
      horas: Number(explicitHours) || Number(match[2]) || 4
    };
  }
  return {
    nombre: text,
    horas: Number(explicitHours) || 4
  };
}

/**
 * Mapea una etiqueta de hora del Excel al índice 0..7 de HORAS_BLOQUES.
 */
function matchHoraRowIndex(cellText) {
  const s = String(cellText || '').trim();
  if (!s) return -1;
  const exactIdx = HORAS_BLOQUES.findIndex((h) => stripAccentsAndLower(h) === stripAccentsAndLower(s));
  if (exactIdx !== -1) return exactIdx;

  // Buscar por hora inicial (ej. "7:00", "07:00", "13:00")
  const m = s.match(/(\d{1,2})\s*:\s*00/);
  if (m) {
    const startHour = Number(m[1]);
    const idx = startHour - 7;
    if (idx >= 0 && idx < HORAS_BLOQUES.length) return idx;
  }
  return -1;
}

/**
 * Normaliza un valor de celda de la matriz importada.
 */
function normalizeImportedCell(raw) {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  const low = stripAccentsAndLower(val);

  for (const tag of ETIQUETAS_ESPECIALES) {
    if (stripAccentsAndLower(tag) === low) return tag;
  }
  if (/^\d+$/.test(val)) return val;
  return val;
}

/**
 * Importa un archivo .xlsx en formato 3D institucional y lo fusiona con el estado actual.
 */
export async function importWorkbook3D(file, currentState) {
  const XLSX = ensureXLSX();
  const buffer = await file.arrayBuffer();
  const wb = XLSX.read(buffer, { type: 'array' });

  const nextState = structuredClone(currentState);
  let importedGroupsCount = 0;
  let importedSubjectsCount = 0;
  let importedMixtoCount = 0;

  // Índice rápido de grupos conocidos por código
  const findTargetCarrera = (sheetName) => {
    const cleanSheet = stripAccentsAndLower(sheetName);
    return nextState.carreras.find(
      (c) =>
        stripAccentsAndLower(c.codigo) === cleanSheet ||
        stripAccentsAndLower(c.nombre).includes(cleanSheet)
    );
  };

  const findGroupByCode = (code, preferredCarrera) => {
    const cleanCode = String(code || '').trim().toUpperCase();
    if (!cleanCode) return null;

    if (preferredCarrera && !preferredCarrera.isMixto) {
      const found = preferredCarrera.grupos.find((g) => g.codigo.toUpperCase() === cleanCode);
      if (found) return { carrera: preferredCarrera, grupo: found };
    }

    for (const c of nextState.carreras) {
      if (c.isMixto) continue;
      const found = c.grupos.find((g) => g.codigo.toUpperCase() === cleanCode);
      if (found) return { carrera: c, grupo: found };
    }
    return null;
  };

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
    if (!rows.length) continue;

    const carreraMatch = findTargetCarrera(sheetName);

    // Detectar si es hoja MIXTO
    const mixtoHeaderIdx = rows.findIndex((r) => {
      const joined = r.map(stripAccentsAndLower).join('|');
      return joined.includes('sesion') && joined.includes('horario ficticio');
    });

    if (mixtoHeaderIdx !== -1 || stripAccentsAndLower(sheetName) === 'mixto') {
      const mixtoCarrera = nextState.carreras.find((c) => c.isMixto);
      if (mixtoCarrera && mixtoHeaderIdx !== -1) {
        const header = rows[mixtoHeaderIdx].map(stripAccentsAndLower);
        const colIdx = {
          grupoMateria: header.findIndex((h) => h.includes('grupo') || h.includes('materia')),
          sesion: header.findIndex((h) => h.includes('sesion')),
          ficticio: header.findIndex((h) => h.includes('ficticio')),
          periodo: header.findIndex((h) => h.includes('periodo')),
          docente: header.findIndex((h) => h.includes('docente') || h.includes('profesor')),
          horario: header.findIndex((h, idx) => h === 'horario' && idx !== header.findIndex((x) => x.includes('ficticio'))),
          aula: header.findIndex((h) => h.includes('aula'))
        };

        const nuevosBloques = [];
        for (let i = mixtoHeaderIdx + 1; i < rows.length; i++) {
          const r = rows[i];
          if (!r || r.every((c) => String(c).trim() === '')) continue;
          nuevosBloques.push({
            id: generateId('mix'),
            grupoMateria: String(r[colIdx.grupoMateria] ?? r[0] ?? '').trim(),
            sesion: String(r[colIdx.sesion] ?? 'LÍNEA').toUpperCase().includes('PRESENCIAL') ? 'PRESENCIAL' : 'LÍNEA',
            horarioFicticio: String(r[colIdx.ficticio] ?? '').trim(),
            periodo: String(r[colIdx.periodo] ?? '').trim(),
            docente: String(r[colIdx.docente] ?? '').trim(),
            horario: String(r[colIdx.horario] ?? '').trim(),
            aula: String(r[colIdx.aula] ?? '').trim().toUpperCase()
          });
          importedMixtoCount += 1;
        }
        if (nuevosBloques.length > 0) {
          mixtoCarrera.bloquesMixto = nuevosBloques;
        }
      }
      continue;
    }

    // Parseo de bloques regulares 3D (Tabla de Materias + Matriz Semanal)
    let activeGroupObj = null;

    // Si la pestaña tiene nombre directo de un grupo (ej. "IA2"), preseleccionarlo
    const directGroup = findGroupByCode(sheetName, carreraMatch);
    if (directGroup) activeGroupObj = directGroup;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.every((c) => String(c).trim() === '')) continue;

      const firstCell = String(row[0] ?? '').trim();
      const firstLow = stripAccentsAndLower(firstCell);

      // 1. Detectar etiqueta de grupo: "GRUPO: IA2" o código directo
      const grpMatch = firstCell.match(/^grupo\s*:\s*([a-z0-9_-]+)/i);
      if (grpMatch) {
        const found = findGroupByCode(grpMatch[1], carreraMatch);
        if (found) {
          activeGroupObj = found;
        } else if (carreraMatch && !carreraMatch.isMixto) {
          const nuevoGrupo = {
            codigo: grpMatch[1].toUpperCase(),
            semestre: Number(grpMatch[1].match(/\d+/)?.[0]) || 2,
            materias: [],
            matriz: createEmptyMatrix()
          };
          carreraMatch.grupos.push(nuevoGrupo);
          activeGroupObj = { carrera: carreraMatch, grupo: nuevoGrupo };
        }
        continue;
      }

      // También detectar si la primera celda es exactamente un código de grupo conocido
      if (row.filter((c) => String(c).trim() !== '').length <= 2) {
        const maybeGroup = findGroupByCode(firstCell, carreraMatch);
        if (maybeGroup) {
          activeGroupObj = maybeGroup;
          continue;
        }
      }

      // 2. Detectar encabezado de Tabla de Materias
      const normalizedRow = row.map(stripAccentsAndLower);
      const hasMateria = normalizedRow.some((c) => c === 'materia' || c.includes('asignatura'));
      const hasNumOrProf = normalizedRow.some((c) => c === 'num' || c === 'no' || c.includes('profesor') || c.includes('docente'));

      if (hasMateria && hasNumOrProf && activeGroupObj) {
        const idxNum = normalizedRow.findIndex((c) => c === 'num' || c === 'no' || c === '#');
        const idxMat = normalizedRow.findIndex((c) => c === 'materia' || c.includes('asignatura'));
        const idxProf = normalizedRow.findIndex((c) => c.includes('profesor') || c.includes('docente'));
        const idxAula = normalizedRow.findIndex((c) => c.includes('aula') || c.includes('salon'));
        const idxClave = normalizedRow.findIndex((c) => c.includes('clave'));
        const idxHoras = normalizedRow.findIndex((c) => c.includes('horas'));

        const parsedMaterias = [];
        let j = i + 1;
        while (j < rows.length) {
          const rMat = rows[j];
          if (!rMat || rMat.every((c) => String(c).trim() === '')) break;
          const rNorm = rMat.map(stripAccentsAndLower);
          if (rNorm.includes('hora') && rNorm.includes('lunes')) break;

          const rawMatName = String(rMat[idxMat] ?? '').trim();
          if (!rawMatName) {
            j += 1;
            continue;
          }

          const rawNum = idxNum !== -1 ? Number(rMat[idxNum]) : parsedMaterias.length + 1;
          const explicitHrs = idxHoras !== -1 ? Number(rMat[idxHoras]) : 0;
          const { nombre, horas } = parseMateriaNombreYHoras(rawMatName, explicitHrs);

          parsedMaterias.push({
            id: generateId('mat'),
            num: Number.isFinite(rawNum) && rawNum > 0 ? rawNum : parsedMaterias.length + 1,
            clave: idxClave !== -1 ? String(rMat[idxClave] ?? '').trim().toUpperCase() : '',
            nombre,
            horas,
            profesor: idxProf !== -1 ? String(rMat[idxProf] ?? '').trim() : '',
            aula: idxAula !== -1 ? String(rMat[idxAula] ?? '').trim().toUpperCase() : '',
            parallelGroupId: ''
          });
          importedSubjectsCount += 1;
          j += 1;
        }

        if (parsedMaterias.length > 0) {
          activeGroupObj.grupo.materias = parsedMaterias;
          importedGroupsCount += 1;
        }
        i = j - 1;
        continue;
      }

      // 3. Detectar encabezado de Matriz Semanal (HORA | LUNES | MARTES | ...)
      const idxHora = normalizedRow.findIndex((c) => c === 'hora');
      const idxLunes = normalizedRow.findIndex((c) => c === 'lunes');

      if (idxHora !== -1 && idxLunes !== -1 && activeGroupObj) {
        const dayIndices = DIAS_SEMANA.map((dia) => {
          const target = stripAccentsAndLower(dia);
          return normalizedRow.findIndex((c) => c === target);
        });

        const newMatrix = createEmptyMatrix();
        let j = i + 1;
        let fallbackRow = 0;

        while (j < rows.length && fallbackRow < HORAS_BLOQUES.length) {
          const rSlot = rows[j];
          if (!rSlot || rSlot.every((c) => String(c).trim() === '')) break;
          const rFirst = String(rSlot[idxHora] ?? '').trim();
          if (/^grupo\s*:/i.test(rFirst)) break;

          let targetRow = matchHoraRowIndex(rFirst);
          if (targetRow === -1) {
            // Si no coincide el texto, usar posición secuencial si parece fila de horario
            if (/\d/.test(rFirst)) {
              targetRow = fallbackRow;
            } else {
              break;
            }
          }

          dayIndices.forEach((colIdx, dIdx) => {
            if (colIdx !== -1 && targetRow >= 0 && targetRow < HORAS_BLOQUES.length) {
              newMatrix[targetRow][dIdx] = normalizeImportedCell(rSlot[colIdx]);
            }
          });

          fallbackRow += 1;
          j += 1;
        }

        activeGroupObj.grupo.matriz = newMatrix;
        reindexGroupSubjects(activeGroupObj.grupo);
        i = j - 1;
      }

      // Evitar warning por variable no usada
      void firstLow;
    }
  }

  return {
    nextState,
    stats: {
      groups: importedGroupsCount,
      subjects: importedSubjectsCount,
      mixto: importedMixtoCount
    }
  };
}
