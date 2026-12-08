// Controlador Principal — Sistema 3D de Horarios ITPA (Enero–Junio 2027)
import {
  HORAS_BLOQUES,
  DIAS_SEMANA,
  ETIQUETAS_ESPECIALES,
  USUARIOS_SISTEMA,
  createEmptyMatrix,
  createInitialState
} from './catalogos-base.js';
import {
  initStorage,
  loadInitialState,
  persistState,
  clearLocalState
} from './firebase-config.js';
import {
  addMateria,
  updateMateria,
  deleteMateria,
  moveMateriaToGroup,
  countAssignedHours,
  addMixtoBloque,
  updateMixtoBloque,
  deleteMixtoBloque
} from './materias-manager.js';
import {
  buildAutocompleteCatalogs,
  validateState,
  resolveCellSubject,
  getSlotBusyInfo,
  normalizeTeacherKey,
  normalizeRoomKey,
  stripAccentsAndLower
} from './validator.js';
import { exportWorkbook3D, importWorkbook3D } from './excel-io.js';

const SESSION_KEY = 'itpa_horarios_3d_session_v1';

let appState = null;
let validationResult = null;
let selectedCarreraCod = 'IIA';
let selectedGrupoCod = 'IA2';
let activeView = 'editor';
let currentUser = null;

// Referencias DOM
const el = {
  lblPeriodo: document.getElementById('lbl-periodo'),
  lblUsuarioActivo: document.getElementById('lbl-usuario-activo'),
  lblRolActivo: document.getElementById('lbl-rol-activo'),
  btnCambiarUsuario: document.getElementById('btn-cambiar-usuario'),
  syncBadge: document.getElementById('sync-badge'),
  syncText: document.getElementById('sync-text'),
  inputImportXlsx: document.getElementById('input-import-xlsx'),
  btnExportXlsx: document.getElementById('btn-export-xlsx'),
  btnResetData: document.getElementById('btn-reset-data'),

  navTabs: document.querySelectorAll('.nav-tab'),
  viewPanels: document.querySelectorAll('.view-panel'),
  badgeConflictosTotal: document.getElementById('badge-conflictos-total'),
  badgeBitacoraTotal: document.getElementById('badge-bitacora-total'),
  kpiGrupos: document.getElementById('kpi-grupos'),
  kpiDocentes: document.getElementById('kpi-docentes'),
  kpiCruces: document.getElementById('kpi-cruces'),

  carreraTabs: document.getElementById('carrera-tabs'),
  grupoSelectorBar: document.getElementById('grupo-selector-bar'),
  grupoTabs: document.getElementById('grupo-tabs'),
  grupoMeta: document.getElementById('grupo-meta'),
  readonlyBanner: document.getElementById('readonly-banner'),
  workspaceRegular: document.getElementById('workspace-regular'),
  workspaceMixto: document.getElementById('workspace-mixto'),

  lblGrupoTitulo: document.getElementById('lbl-grupo-titulo'),
  lblReticula: document.getElementById('lbl-reticula'),
  lblMatrizGrupo: document.getElementById('lbl-matriz-grupo'),
  tbodyMaterias: document.getElementById('tbody-materias'),
  tbodyMatriz: document.getElementById('tbody-matriz'),
  matrizAlertas: document.getElementById('matriz-alertas'),
  btnAddMateria: document.getElementById('btn-add-materia'),
  btnClearMatriz: document.getElementById('btn-clear-matriz'),

  tbodyMixto: document.getElementById('tbody-mixto'),
  btnAddMixto: document.getElementById('btn-add-mixto'),

  inputSearchDocente: document.getElementById('input-search-docente'),
  chkSoloConflictos: document.getElementById('chk-solo-conflictos'),
  tbodyAuditoria: document.getElementById('tbody-auditoria'),

  conflictsSummary: document.getElementById('conflicts-summary'),
  tbodyConflictos: document.getElementById('tbody-conflictos'),

  inputSearchBitacora: document.getElementById('input-search-bitacora'),
  selectFilterBitacoraRol: document.getElementById('select-filter-bitacora-rol'),
  tbodyBitacora: document.getElementById('tbody-bitacora'),

  modalLogin: document.getElementById('modal-login'),
  formLogin: document.getElementById('form-login'),
  loginRol: document.getElementById('login-rol'),
  loginNombre: document.getElementById('login-nombre'),
  loginPin: document.getElementById('login-pin'),
  loginError: document.getElementById('login-error'),

  datalistProfesores: document.getElementById('datalist-profesores'),
  datalistAulas: document.getElementById('datalist-aulas'),

  modalMateria: document.getElementById('modal-materia'),
  modalMateriaTitle: document.getElementById('modal-materia-title'),
  formMateria: document.getElementById('form-materia'),
  matId: document.getElementById('mat-id'),
  matClave: document.getElementById('mat-clave'),
  matHoras: document.getElementById('mat-horas'),
  matNombre: document.getElementById('mat-nombre'),
  matProfesor: document.getElementById('mat-profesor'),
  matAula: document.getElementById('mat-aula'),
  matParalelo: document.getElementById('mat-paralelo'),

  modalMover: document.getElementById('modal-mover'),
  formMover: document.getElementById('form-mover'),
  moverMatId: document.getElementById('mover-mat-id'),
  moverMatNombre: document.getElementById('mover-mat-nombre'),
  moverDestino: document.getElementById('mover-destino'),

  toastContainer: document.getElementById('toast-container')
};

function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast ${type === 'error' ? 'toast-error' : type === 'success' ? 'toast-success' : ''}`;
  toast.textContent = message;
  el.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 3600);
}

function getCurrentCarrera() {
  return (
    appState.carreras.find((c) => c.codigo === selectedCarreraCod) ||
    appState.carreras[0]
  );
}

function getCurrentGrupo() {
  const carrera = getCurrentCarrera();
  if (!carrera || carrera.isMixto) return null;
  const grp = carrera.grupos.find((g) => g.codigo === selectedGrupoCod);
  if (grp) return grp;
  if (carrera.grupos.length > 0) {
    selectedGrupoCod = carrera.grupos[0].codigo;
    return carrera.grupos[0];
  }
  return null;
}

function canEditCarrera(carreraCod) {
  if (!currentUser) return false;
  if (currentUser.carrerasPermitidas === null) return true;
  return Array.isArray(currentUser.carrerasPermitidas) && currentUser.carrerasPermitidas.includes(carreraCod);
}

function loadSavedSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const perfil = USUARIOS_SISTEMA.find((u) => u.id === parsed.id);
    if (!perfil || !parsed.nombre) return null;
    return {
      id: perfil.id,
      rol: perfil.rol,
      nombre: parsed.nombre,
      carrerasPermitidas: perfil.carrerasPermitidas
    };
  } catch {
    return null;
  }
}

function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ id: user.id, nombre: user.nombre }));
}

function updateSessionUI() {
  if (!currentUser) {
    el.lblUsuarioActivo.textContent = 'Sin sesión';
    el.lblRolActivo.textContent = 'Solo lectura';
    return;
  }
  el.lblUsuarioActivo.textContent = currentUser.nombre;
  el.lblRolActivo.textContent = currentUser.rol;
}

function openLoginModal() {
  el.loginRol.innerHTML = '';
  for (const u of USUARIOS_SISTEMA) {
    const opt = document.createElement('option');
    opt.value = u.id;
    opt.textContent = u.etiqueta;
    el.loginRol.appendChild(opt);
  }
  if (currentUser) {
    el.loginRol.value = currentUser.id;
    el.loginNombre.value = currentUser.nombre;
  }
  el.loginPin.value = '';
  el.loginError.style.display = 'none';
  el.modalLogin.classList.remove('hidden');
  el.loginNombre.focus();
}

function recordAudit(accion, objetivo, detalle) {
  if (!Array.isArray(appState.auditLog)) {
    appState.auditLog = [];
  }
  appState.auditLog.unshift({
    id: `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: new Date().toISOString(),
    usuario: currentUser?.nombre || 'Anónimo',
    rol: currentUser?.rol || 'Sin rol',
    accion,
    objetivo,
    detalle
  });
  if (appState.auditLog.length > 400) {
    appState.auditLog.length = 400;
  }
}

function commitChange(toastMsg = null, auditInfo = null) {
  if (auditInfo) {
    recordAudit(auditInfo.accion, auditInfo.objetivo, auditInfo.detalle);
  }
  const author = currentUser ? `${currentUser.nombre} (${currentUser.rol})` : 'Usuario ITPA';
  persistState(appState, author);
  recomputeAndRender();
  if (toastMsg) showToast(toastMsg, 'success');
}

function recomputeAndRender() {
  validationResult = validateState(appState);
  renderDatalists();
  renderKPIs();
  renderCarreraTabs();
  renderEditor();
  renderAuditoria();
  renderConflictos();
  renderBitacora();
}

function renderDatalists() {
  const { profesores, aulas } = buildAutocompleteCatalogs(appState);

  el.datalistProfesores.innerHTML = '';
  for (const p of profesores) {
    const opt = document.createElement('option');
    opt.value = p;
    el.datalistProfesores.appendChild(opt);
  }

  el.datalistAulas.innerHTML = '';
  for (const a of aulas) {
    const opt = document.createElement('option');
    opt.value = a;
    el.datalistAulas.appendChild(opt);
  }
}

function renderKPIs() {
  const totalGrupos = appState.carreras
    .filter((c) => !c.isMixto)
    .reduce((acc, c) => acc + c.grupos.length, 0);

  const activeTeachers = validationResult.teacherAudit.length;
  const crucesCount = validationResult.summary.teacherClashes + validationResult.summary.roomClashes;
  const totalIssues = validationResult.summary.totalIssues;

  el.kpiGrupos.textContent = `Grupos: ${totalGrupos}`;
  el.kpiDocentes.textContent = `Docentes activos: ${activeTeachers}`;
  el.kpiCruces.textContent = `Cruces: ${crucesCount}`;
  el.kpiCruces.classList.toggle('has-danger', crucesCount > 0);

  el.badgeConflictosTotal.textContent = String(totalIssues);
  el.badgeConflictosTotal.classList.toggle('zero', totalIssues === 0);

  const logCount = (appState.auditLog || []).length;
  el.badgeBitacoraTotal.textContent = String(logCount);
  el.badgeBitacoraTotal.classList.toggle('zero', logCount === 0);
}

function renderCarreraTabs() {
  el.carreraTabs.innerHTML = '';
  const allowedByRol = currentUser ? currentUser.carrerasPermitidas : null;

  for (const carrera of appState.carreras) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pill-btn ${carrera.codigo === selectedCarreraCod ? 'active' : ''}`;

    const isOwnDept = Array.isArray(allowedByRol) && allowedByRol.includes(carrera.codigo);
    if (isOwnDept) {
      btn.classList.add('pill-own-dept');
    }

    const hasConflict =
      !carrera.isMixto &&
      carrera.grupos.some((g) => validationResult.groupHasConflict.has(`${carrera.codigo}::${g.codigo}`));

    if (hasConflict) btn.classList.add('has-conflict');

    btn.innerHTML = `<span>${carrera.codigo}</span> <span class="pill-sub">${carrera.isMixto ? 'Modular' : `${carrera.grupos.length} gpos`}</span>`;
    btn.title = isOwnDept ? `${carrera.nombre} (Tu Jefatura)` : carrera.nombre;
    btn.addEventListener('click', () => {
      selectedCarreraCod = carrera.codigo;
      if (!carrera.isMixto && carrera.grupos.length > 0) {
        selectedGrupoCod = carrera.grupos[0].codigo;
      }
      renderCarreraTabs();
      renderEditor();
    });
    el.carreraTabs.appendChild(btn);
  }
}

function renderEditor() {
  const carrera = getCurrentCarrera();
  if (!carrera) return;

  const editable = canEditCarrera(carrera.codigo);
  el.readonlyBanner.classList.toggle('hidden', editable);
  el.btnAddMateria.disabled = !editable;
  el.btnClearMatriz.disabled = !editable;
  el.btnAddMixto.disabled = !editable;

  if (carrera.isMixto) {
    el.grupoSelectorBar.classList.add('hidden');
    el.workspaceRegular.classList.add('hidden');
    el.workspaceMixto.classList.remove('hidden');
    renderMixtoTable(carrera, editable);
    return;
  }

  el.grupoSelectorBar.classList.remove('hidden');
  el.workspaceRegular.classList.remove('hidden');
  el.workspaceMixto.classList.add('hidden');

  // Render pills de grupo
  el.grupoTabs.innerHTML = '';
  for (const grupo of carrera.grupos) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `pill-btn ${grupo.codigo === selectedGrupoCod ? 'active' : ''}`;
    if (validationResult.groupHasConflict.has(`${carrera.codigo}::${grupo.codigo}`)) {
      btn.classList.add('has-conflict');
    }
    btn.textContent = grupo.codigo;
    btn.addEventListener('click', () => {
      selectedGrupoCod = grupo.codigo;
      renderEditor();
    });
    el.grupoTabs.appendChild(btn);
  }

  const grupo = getCurrentGrupo();
  if (!grupo) return;

  el.grupoMeta.textContent = `${carrera.nombre} • Semestre ${grupo.semestre || '—'} • ${grupo.materias.length} materias`;
  el.lblGrupoTitulo.textContent = grupo.codigo;
  el.lblMatrizGrupo.textContent = grupo.codigo;
  el.lblReticula.textContent = `Carrera: ${carrera.nombre} • Retícula: ${carrera.reticula || 'Estándar'}`;

  renderTablaMaterias(carrera, grupo, editable);
  renderMatrizSemanal(carrera, grupo, editable);
}

function renderTablaMaterias(carrera, grupo, editable = true) {
  el.tbodyMaterias.innerHTML = '';

  if (grupo.materias.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="6" style="text-align:center; padding:18px; color:var(--text-muted);">No hay materias registradas en ${grupo.codigo}. Haz clic en <strong>+ Agregar Materia</strong> o importa un Excel 3D.</td>`;
    el.tbodyMaterias.appendChild(tr);
    return;
  }

  for (const mat of grupo.materias) {
    const assigned = countAssignedHours(grupo, mat);
    const req = Number(mat.horas) || 0;
    const hrsClass = assigned === req ? 'hrs-ok' : assigned > req ? 'hrs-over' : 'hrs-warn';

    const tr = document.createElement('tr');

    // NUM
    const tdNum = document.createElement('td');
    tdNum.className = 'col-num';
    tdNum.innerHTML = `<span class="num-badge">${mat.num}</span>`;
    tr.appendChild(tdNum);

    // MATERIA (clave + nombre + horas en línea)
    const tdMat = document.createElement('td');
    const topMeta = document.createElement('div');
    if (mat.clave) {
      const spanClave = document.createElement('span');
      spanClave.className = 'mat-clave-tag';
      spanClave.textContent = mat.clave;
      topMeta.appendChild(spanClave);
    }
    if (mat.parallelGroupId) {
      const spanPar = document.createElement('span');
      spanPar.className = 'parallel-tag';
      spanPar.textContent = `Paralelo: ${mat.parallelGroupId}`;
      topMeta.appendChild(spanPar);
    }
    tdMat.appendChild(topMeta);

    const rowInputs = document.createElement('div');
    rowInputs.style.display = 'flex';
    rowInputs.style.gap = '4px';
    rowInputs.style.alignItems = 'center';

    const inpNombre = document.createElement('input');
    inpNombre.type = 'text';
    inpNombre.className = 'inline-input';
    inpNombre.value = mat.nombre;
    inpNombre.disabled = !editable;
    inpNombre.title = 'Editar nombre de la materia';
    inpNombre.addEventListener('change', () => {
      const prev = mat.nombre;
      updateMateria(grupo, mat.id, { nombre: inpNombre.value });
      commitChange(null, {
        accion: 'Editó materia',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `Nombre: "${prev}" → "${mat.nombre}"`
      });
    });

    const inpHoras = document.createElement('input');
    inpHoras.type = 'number';
    inpHoras.min = '1';
    inpHoras.max = '20';
    inpHoras.className = 'inline-input inline-hours';
    inpHoras.value = String(mat.horas);
    inpHoras.disabled = !editable;
    inpHoras.title = 'Horas semanales requeridas';
    inpHoras.addEventListener('change', () => {
      const prev = mat.horas;
      updateMateria(grupo, mat.id, { horas: inpHoras.value });
      commitChange(null, {
        accion: 'Editó horas requeridas',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `${mat.nombre}: ${prev}h → ${mat.horas}h`
      });
    });

    const lblHrs = document.createElement('span');
    lblHrs.style.fontSize = '11px';
    lblHrs.style.color = 'var(--text-muted)';
    lblHrs.textContent = 'hrs';

    rowInputs.appendChild(inpNombre);
    rowInputs.appendChild(inpHoras);
    rowInputs.appendChild(lblHrs);
    tdMat.appendChild(rowInputs);
    tr.appendChild(tdMat);

    // PROFESOR
    const tdProf = document.createElement('td');
    const inpProf = document.createElement('input');
    inpProf.type = 'text';
    inpProf.className = 'inline-input';
    inpProf.setAttribute('list', 'datalist-profesores');
    inpProf.placeholder = 'Asignar profesor...';
    inpProf.value = mat.profesor || '';
    inpProf.disabled = !editable;
    inpProf.addEventListener('change', () => {
      const prev = mat.profesor || 'Sin asignar';
      updateMateria(grupo, mat.id, { profesor: inpProf.value });
      commitChange(null, {
        accion: 'Asignó docente',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `${mat.nombre}: ${prev} → ${mat.profesor || 'Sin asignar'}`
      });
    });
    tdProf.appendChild(inpProf);
    tr.appendChild(tdProf);

    // AULA
    const tdAula = document.createElement('td');
    tdAula.className = 'col-aula';
    const inpAula = document.createElement('input');
    inpAula.type = 'text';
    inpAula.className = 'inline-input';
    inpAula.setAttribute('list', 'datalist-aulas');
    inpAula.placeholder = 'Aula';
    inpAula.value = mat.aula || '';
    inpAula.disabled = !editable;
    inpAula.addEventListener('change', () => {
      const prev = mat.aula || 'Sin aula';
      updateMateria(grupo, mat.id, { aula: inpAula.value });
      commitChange(null, {
        accion: 'Asignó aula',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `${mat.nombre}: ${prev} → ${mat.aula || 'Sin aula'}`
      });
    });
    tdAula.appendChild(inpAula);
    tr.appendChild(tdAula);

    // ASIG / REQ
    const tdHrs = document.createElement('td');
    tdHrs.className = 'col-hrs';
    tdHrs.innerHTML = `<span class="hrs-pill ${hrsClass}">${assigned} / ${req}</span>`;
    tr.appendChild(tdHrs);

    // ACCIONES
    const tdAct = document.createElement('td');
    tdAct.className = 'col-actions';
    const actWrap = document.createElement('div');
    actWrap.className = 'row-actions';

    const btnEdit = document.createElement('button');
    btnEdit.type = 'button';
    btnEdit.className = 'btn-icon';
    btnEdit.textContent = '✎';
    btnEdit.title = 'Editar clave, paralelo y detalles';
    btnEdit.disabled = !editable;
    btnEdit.addEventListener('click', () => openMateriaModal(mat));

    const btnMove = document.createElement('button');
    btnMove.type = 'button';
    btnMove.className = 'btn-icon';
    btnMove.textContent = '⇄';
    btnMove.title = 'Cambiar materia de semestre/grupo';
    btnMove.disabled = !editable || carrera.grupos.length <= 1;
    btnMove.addEventListener('click', () => openMoverModal(carrera, grupo, mat));

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn-icon btn-danger';
    btnDel.textContent = '✕';
    btnDel.title = 'Eliminar materia y reindexar';
    btnDel.disabled = !editable;
    btnDel.addEventListener('click', () => {
      if (!confirm(`¿Eliminar "${mat.nombre}" de ${grupo.codigo}? Se limpiarán sus bloques horarios y se reindexarán los NUM.`)) {
        return;
      }
      deleteMateria(grupo, mat.id);
      commitChange(`Materia "${mat.nombre}" eliminada y numeración reindexada.`, {
        accion: 'Eliminó materia',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `Eliminó "${mat.nombre}" y reindexó NUM`
      });
    });

    actWrap.appendChild(btnEdit);
    actWrap.appendChild(btnMove);
    actWrap.appendChild(btnDel);
    tdAct.appendChild(actWrap);
    tr.appendChild(tdAct);

    el.tbodyMaterias.appendChild(tr);
  }
}

function renderMatrizSemanal(carrera, grupo, editable = true) {
  if (!Array.isArray(grupo.matriz) || grupo.matriz.length !== HORAS_BLOQUES.length) {
    grupo.matriz = createEmptyMatrix();
  }

  el.tbodyMatriz.innerHTML = '';
  const groupAlerts = [];

  HORAS_BLOQUES.forEach((horaLabel, rIdx) => {
    const tr = document.createElement('tr');

    const tdHora = document.createElement('td');
    tdHora.className = 'col-hora';
    tdHora.textContent = horaLabel;
    tr.appendChild(tdHora);

    DIAS_SEMANA.forEach((_, cIdx) => {
      const td = document.createElement('td');
      td.className = 'matrix-cell';

      const currentVal = String(grupo.matriz[rIdx]?.[cIdx] ?? '').trim();
      const conflictKey = `${carrera.codigo}::${grupo.codigo}::${rIdx}::${cIdx}`;
      const cellConflicts = validationResult.cellConflicts.get(conflictKey) || [];

      if (cellConflicts.length > 0) {
        td.classList.add('cell-conflict');
        cellConflicts.forEach((cf) => {
          groupAlerts.push(`${DIAS_SEMANA[cIdx]} ${horaLabel}: ${cf.message}`);
        });
      }

      const busyInfo = getSlotBusyInfo(appState, carrera.codigo, grupo.codigo, rIdx, cIdx);

      const select = document.createElement('select');
      select.className = 'matrix-select';
      if (currentVal) {
        select.classList.add(ETIQUETAS_ESPECIALES.includes(currentVal) ? 'is-special' : 'has-value');
      }

      const optEmpty = document.createElement('option');
      optEmpty.value = '';
      optEmpty.textContent = '—';
      select.appendChild(optEmpty);

      // Opciones de materias (1..N)
      for (const mat of grupo.materias) {
        const opt = document.createElement('option');
        opt.value = String(mat.num);

        const tKey = normalizeTeacherKey(mat.profesor);
        const rKey = normalizeRoomKey(mat.aula);
        const pKey = stripAccentsAndLower(mat.parallelGroupId || '');

        let clashNote = '';
        if (tKey && busyInfo.busyTeachers.has(tKey)) {
          const hits = busyInfo.busyTeachers.get(tKey).filter((h) => !pKey || h.parallelKey !== pKey);
          if (hits.length > 0) {
            clashNote = ` [CRUCE DOC: ${hits.map((h) => h.label).join(',')}]`;
          }
        }
        if (!clashNote && rKey && busyInfo.busyRooms.has(rKey)) {
          const hits = busyInfo.busyRooms.get(rKey).filter((h) => !pKey || h.parallelKey !== pKey);
          if (hits.length > 0) {
            clashNote = ` [AULA: ${hits.map((h) => h.label).join(',')}]`;
          }
        }

        opt.textContent = `${mat.num} — ${mat.nombre}${clashNote}`;
        if (clashNote) {
          opt.style.color = '#b91c1c';
        }
        select.appendChild(opt);
      }

      // Etiquetas especiales
      const optGroup = document.createElement('optgroup');
      optGroup.label = 'Actividades Especiales';
      for (const tag of ETIQUETAS_ESPECIALES) {
        const opt = document.createElement('option');
        opt.value = tag;
        opt.textContent = tag;
        optGroup.appendChild(opt);
      }
      select.appendChild(optGroup);

      select.value = currentVal;
      select.disabled = !editable;

      select.addEventListener('change', () => {
        const newVal = select.value;
        grupo.matriz[rIdx][cIdx] = newVal;
        const mat = resolveCellSubject(grupo, newVal);
        const labelVal = mat ? `${newVal} (${mat.nombre})` : newVal || 'Libre';
        commitChange(null, {
          accion: 'Actualizó matriz semanal',
          objetivo: `${carrera.codigo} / ${grupo.codigo}`,
          detalle: `${DIAS_SEMANA[cIdx]} ${horaLabel} → ${labelVal}`
        });
      });

      td.appendChild(select);

      // Subtítulo informativo de aula / profesor o conflicto
      const resolvedMat = resolveCellSubject(grupo, currentVal);
      if (resolvedMat) {
        const sub = document.createElement('div');
        sub.className = 'cell-subinfo';
        sub.textContent = [resolvedMat.aula, resolvedMat.profesor].filter(Boolean).join(' • ') || resolvedMat.clave;
        sub.title = `${resolvedMat.nombre} — ${resolvedMat.profesor || 'Sin docente'} (${resolvedMat.aula || 'Sin aula'})`;
        td.appendChild(sub);
      }

      if (cellConflicts.length > 0) {
        const errDiv = document.createElement('div');
        errDiv.className = 'cell-conflict-msg';
        errDiv.textContent = cellConflicts.map((c) => c.message).join(' | ');
        td.appendChild(errDiv);
      }

      tr.appendChild(td);
    });

    el.tbodyMatriz.appendChild(tr);
  });

  // Alertas bajo la matriz
  el.matrizAlertas.innerHTML = '';
  if (groupAlerts.length === 0) {
    el.matrizAlertas.innerHTML = `<div class="alerta-item alerta-ok">Sin cruces de docente ni empalmes de aula en ${grupo.codigo}.</div>`;
  } else {
    groupAlerts.forEach((msg) => {
      const div = document.createElement('div');
      div.className = 'alerta-item';
      div.textContent = msg;
      el.matrizAlertas.appendChild(div);
    });
  }
}

function renderMixtoTable(carrera, editable = true) {
  el.tbodyMixto.innerHTML = '';
  const bloques = carrera.bloquesMixto || [];

  if (bloques.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="8" style="text-align:center; padding:18px; color:var(--text-muted);">No hay bloques en Modalidad Mixta. Haz clic en <strong>+ Agregar Bloque Mixto</strong>.</td>`;
    el.tbodyMixto.appendChild(tr);
    return;
  }

  for (const b of bloques) {
    const tr = document.createElement('tr');

    const makeInputCell = (field, placeholder, listId = null) => {
      const td = document.createElement('td');
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.className = 'inline-input';
      inp.placeholder = placeholder;
      inp.value = b[field] || '';
      inp.disabled = !editable;
      if (listId) inp.setAttribute('list', listId);
      inp.addEventListener('change', () => {
        updateMixtoBloque(carrera, b.id, { [field]: inp.value });
        commitChange(null, {
          accion: 'Editó bloque Mixto',
          objetivo: 'MIXTO',
          detalle: `${b.grupoMateria || 'Bloque'} (${field}: ${inp.value})`
        });
      });
      td.appendChild(inp);
      return td;
    };

    tr.appendChild(makeInputCell('grupoMateria', 'Ej. IIND-MX2 • Materia'));

    // Sesión LÍNEA / PRESENCIAL
    const tdSes = document.createElement('td');
    const sel = document.createElement('select');
    sel.className = 'matrix-select';
    sel.disabled = !editable;
    ['LÍNEA', 'PRESENCIAL'].forEach((optVal) => {
      const o = document.createElement('option');
      o.value = optVal;
      o.textContent = optVal;
      sel.appendChild(o);
    });
    sel.value = b.sesion || 'LÍNEA';
    sel.addEventListener('change', () => {
      updateMixtoBloque(carrera, b.id, { sesion: sel.value });
      commitChange(null, {
        accion: 'Editó sesión Mixto',
        objetivo: 'MIXTO',
        detalle: `${b.grupoMateria || 'Bloque'} → ${sel.value}`
      });
    });
    tdSes.appendChild(sel);
    tr.appendChild(tdSes);

    tr.appendChild(makeInputCell('horarioFicticio', 'Ej. Vie 16:00 - 20:00'));
    tr.appendChild(makeInputCell('periodo', 'Ej. Módulo 1'));
    tr.appendChild(makeInputCell('docente', 'Docente', 'datalist-profesores'));
    tr.appendChild(makeInputCell('horario', 'Ej. Sáb 08:00 - 12:00'));
    tr.appendChild(makeInputCell('aula', 'Aula / VIRTUAL', 'datalist-aulas'));

    const tdAct = document.createElement('td');
    tdAct.className = 'col-actions';
    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'btn-icon btn-danger';
    btnDel.textContent = '✕';
    btnDel.title = 'Eliminar bloque mixto';
    btnDel.disabled = !editable;
    btnDel.addEventListener('click', () => {
      deleteMixtoBloque(carrera, b.id);
      commitChange('Bloque mixto eliminado.', {
        accion: 'Eliminó bloque Mixto',
        objetivo: 'MIXTO',
        detalle: b.grupoMateria || 'Bloque modular'
      });
    });
    tdAct.appendChild(btnDel);
    tr.appendChild(tdAct);

    el.tbodyMixto.appendChild(tr);
  }
}

function renderAuditoria() {
  const query = stripAccentsAndLower(el.inputSearchDocente.value || '');
  const soloConflictos = el.chkSoloConflictos.checked;

  const list = validationResult.teacherAudit.filter((t) => {
    if (soloConflictos && t.conflictCount === 0) return false;
    if (!query) return true;
    const inName = stripAccentsAndLower(t.displayName).includes(query);
    const inBreakdown = t.breakdown.some(
      (b) =>
        stripAccentsAndLower(b.carreraCodigo).includes(query) ||
        stripAccentsAndLower(b.grupoCodigo).includes(query) ||
        stripAccentsAndLower(b.materiaNombre).includes(query)
    );
    return inName || inBreakdown;
  });

  el.tbodyAuditoria.innerHTML = '';
  if (list.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="4" style="text-align:center; padding:18px; color:var(--text-muted);">No hay docentes asignados con horas en la matriz que coincidan con el filtro.</td>`;
    el.tbodyAuditoria.appendChild(tr);
    return;
  }

  for (const t of list) {
    const tr = document.createElement('tr');

    const tdName = document.createElement('td');
    tdName.innerHTML = `<strong>${t.displayName}</strong>`;
    tr.appendChild(tdName);

    const tdHrs = document.createElement('td');
    tdHrs.className = 'col-hrs';
    tdHrs.innerHTML = `<span class="hrs-pill hrs-ok">${t.totalHours} hrs</span>`;
    tr.appendChild(tdHrs);

    const tdBreak = document.createElement('td');
    const chips = document.createElement('div');
    chips.className = 'chip-list';
    for (const b of t.breakdown) {
      const chip = document.createElement('span');
      chip.className = 'group-chip';
      chip.textContent = `${b.carreraCodigo}-${b.grupoCodigo}: ${b.materiaNombre} (${b.horas}h)${b.parallelGroupId ? ` [${b.parallelGroupId}]` : ''}`;
      chips.appendChild(chip);
    }
    tdBreak.appendChild(chips);
    tr.appendChild(tdBreak);

    const tdStatus = document.createElement('td');
    if (t.conflictCount > 0) {
      tdStatus.innerHTML = `<span class="badge-type badge-teacher">${t.conflictCount} cruce(s)</span>`;
    } else {
      tdStatus.innerHTML = `<span class="hrs-pill hrs-ok">Sin cruces</span>`;
    }
    tr.appendChild(tdStatus);

    el.tbodyAuditoria.appendChild(tr);
  }
}

function renderConflictos() {
  const { teacherClashes, roomClashes, hourMismatches, totalIssues } = validationResult.summary;

  el.conflictsSummary.innerHTML = `
    <div class="summary-box ${teacherClashes > 0 ? 'has-err' : ''}">
      <div class="summary-num">${teacherClashes}</div>
      <div class="summary-lbl">Cruces de Docente</div>
    </div>
    <div class="summary-box ${roomClashes > 0 ? 'has-err' : ''}">
      <div class="summary-num">${roomClashes}</div>
      <div class="summary-lbl">Empalmes de Aula / Lab</div>
    </div>
    <div class="summary-box ${hourMismatches > 0 ? 'has-err' : ''}">
      <div class="summary-num">${hourMismatches}</div>
      <div class="summary-lbl">Materias con Horas Pendientes / Excedidas</div>
    </div>
    <div class="summary-box ${totalIssues > 0 ? 'has-err' : ''}">
      <div class="summary-num">${totalIssues}</div>
      <div class="summary-lbl">Total de Observaciones</div>
    </div>
  `;

  el.tbodyConflictos.innerHTML = '';
  if (validationResult.allConflicts.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="4" style="text-align:center; padding:18px; color:var(--ok);">Excelente: no se detectaron cruces ni desbalances de horas en toda la institución.</td>`;
    el.tbodyConflictos.appendChild(tr);
    return;
  }

  for (const cf of validationResult.allConflicts) {
    const tr = document.createElement('tr');
    const badgeClass =
      cf.type === 'teacher' ? 'badge-teacher' : cf.type === 'room' ? 'badge-room' : 'badge-hours';
    const badgeLabel =
      cf.type === 'teacher' ? 'DOCENTE' : cf.type === 'room' ? 'AULA' : 'HORAS';

    tr.innerHTML = `
      <td><span class="badge-type ${badgeClass}">${badgeLabel}</span></td>
      <td><strong>${cf.carreraCodigo} / ${cf.grupoCodigo}</strong><br><small>${cf.location}</small></td>
      <td>${cf.description}</td>
      <td class="col-actions"></td>
    `;

    const btnJump = document.createElement('button');
    btnJump.type = 'button';
    btnJump.className = 'btn btn-ghost btn-sm';
    btnJump.textContent = 'Abrir Grupo';
    btnJump.addEventListener('click', () => {
      selectedCarreraCod = cf.carreraCodigo;
      selectedGrupoCod = cf.grupoCodigo;
      switchView('editor');
      renderCarreraTabs();
      renderEditor();
    });

    tr.lastElementChild.appendChild(btnJump);
    el.tbodyConflictos.appendChild(tr);
  }
}

// Modales
function openMateriaModal(existingMat = null) {
  el.matId.value = existingMat ? existingMat.id : '';
  el.modalMateriaTitle.textContent = existingMat
    ? `Editar Materia #${existingMat.num}`
    : `Agregar Materia a ${selectedGrupoCod}`;
  el.matClave.value = existingMat ? existingMat.clave || '' : '';
  el.matHoras.value = existingMat ? String(existingMat.horas || 4) : '5';
  el.matNombre.value = existingMat ? existingMat.nombre || '' : '';
  el.matProfesor.value = existingMat ? existingMat.profesor || '' : '';
  el.matAula.value = existingMat ? existingMat.aula || '' : '';
  el.matParalelo.value = existingMat ? existingMat.parallelGroupId || '' : '';
  el.modalMateria.classList.remove('hidden');
  el.matClave.focus();
}

function openMoverModal(carrera, grupo, mat) {
  el.moverMatId.value = mat.id;
  el.moverMatNombre.textContent = `${mat.clave ? mat.clave + ' — ' : ''}${mat.nombre} (Grupo actual: ${grupo.codigo})`;

  el.moverDestino.innerHTML = '';
  for (const g of carrera.grupos) {
    if (g.codigo === grupo.codigo) continue;
    const opt = document.createElement('option');
    opt.value = g.codigo;
    opt.textContent = `${g.codigo} (Semestre ${g.semestre})`;
    el.moverDestino.appendChild(opt);
  }
  el.modalMover.classList.remove('hidden');
}

function closeModal(modalId) {
  document.getElementById(modalId)?.classList.add('hidden');
}

function renderBitacora() {
  const logs = Array.isArray(appState.auditLog) ? appState.auditLog : [];
  const query = stripAccentsAndLower(el.inputSearchBitacora.value || '');
  const rolFilter = el.selectFilterBitacoraRol.value || '';

  const filtered = logs.filter((log) => {
    if (rolFilter && log.rol !== rolFilter) return false;
    if (!query) return true;
    return (
      stripAccentsAndLower(log.usuario).includes(query) ||
      stripAccentsAndLower(log.rol).includes(query) ||
      stripAccentsAndLower(log.accion).includes(query) ||
      stripAccentsAndLower(log.objetivo).includes(query) ||
      stripAccentsAndLower(log.detalle).includes(query)
    );
  });

  el.tbodyBitacora.innerHTML = '';
  if (filtered.length === 0) {
    const tr = document.createElement('tr');
    tr.innerHTML = `<td colspan="6" style="text-align:center; padding:18px; color:var(--text-muted);">No hay registros en la bitácora que coincidan con el filtro.</td>`;
    el.tbodyBitacora.appendChild(tr);
    return;
  }

  for (const log of filtered) {
    const tr = document.createElement('tr');
    const fecha = log.timestamp
      ? new Date(log.timestamp).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'short' })
      : '—';
    tr.innerHTML = `
      <td style="white-space:nowrap;">${fecha}</td>
      <td><strong>${log.usuario}</strong></td>
      <td><span class="group-chip">${log.rol}</span></td>
      <td>${log.accion}</td>
      <td><strong>${log.objetivo}</strong></td>
      <td>${log.detalle}</td>
    `;
    el.tbodyBitacora.appendChild(tr);
  }
}

function switchView(viewName) {
  activeView = viewName;
  el.navTabs.forEach((tab) => {
    tab.classList.toggle('active', tab.dataset.view === viewName);
  });
  el.viewPanels.forEach((panel) => {
    panel.classList.toggle('active', panel.id === `view-${viewName}`);
  });
}

// Eventos
function bindEvents() {
  el.btnCambiarUsuario.addEventListener('click', openLoginModal);

  el.formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const perfil = USUARIOS_SISTEMA.find((u) => u.id === el.loginRol.value);
    const nombre = (el.loginNombre.value || '').trim();
    const pin = (el.loginPin.value || '').trim();

    if (!perfil || !nombre) return;
    if (pin !== perfil.pin) {
      el.loginError.textContent = 'PIN incorrecto para el área seleccionada.';
      el.loginError.style.display = 'block';
      return;
    }

    currentUser = {
      id: perfil.id,
      rol: perfil.rol,
      nombre,
      carrerasPermitidas: perfil.carrerasPermitidas
    };
    saveSession(currentUser);
    updateSessionUI();
    closeModal('modal-login');

    if (Array.isArray(currentUser.carrerasPermitidas) && currentUser.carrerasPermitidas.length > 0) {
      selectedCarreraCod = currentUser.carrerasPermitidas[0];
      const carrera = getCurrentCarrera();
      if (carrera && !carrera.isMixto && carrera.grupos.length > 0) {
        selectedGrupoCod = carrera.grupos[0].codigo;
      }
    }
    recomputeAndRender();
    showToast(`Sesión iniciada: ${currentUser.nombre} (${currentUser.rol})`, 'success');
  });

  el.navTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });

  el.btnAddMateria.addEventListener('click', () => openMateriaModal(null));

  el.btnClearMatriz.addEventListener('click', () => {
    const carrera = getCurrentCarrera();
    const grupo = getCurrentGrupo();
    if (!carrera || !grupo || !canEditCarrera(carrera.codigo)) return;
    if (!confirm(`¿Limpiar todas las asignaciones de la matriz semanal de ${grupo.codigo}?`)) return;
    grupo.matriz = createEmptyMatrix();
    commitChange(`Matriz de ${grupo.codigo} limpiada.`, {
      accion: 'Limpió matriz semanal',
      objetivo: `${carrera.codigo} / ${grupo.codigo}`,
      detalle: 'Se vaciaron todos los bloques horarios del grupo'
    });
  });

  el.btnAddMixto.addEventListener('click', () => {
    const carrera = getCurrentCarrera();
    if (!carrera || !carrera.isMixto || !canEditCarrera('MIXTO')) return;
    addMixtoBloque(carrera);
    commitChange('Bloque agregado en Modalidad Mixta.', {
      accion: 'Agregó bloque Mixto',
      objetivo: 'MIXTO',
      detalle: 'Nuevo bloque modular agregado'
    });
  });

  el.formMateria.addEventListener('submit', (e) => {
    e.preventDefault();
    const carrera = getCurrentCarrera();
    const grupo = getCurrentGrupo();
    if (!carrera || !grupo || !canEditCarrera(carrera.codigo)) return;

    const payload = {
      clave: el.matClave.value,
      horas: el.matHoras.value,
      nombre: el.matNombre.value,
      profesor: el.matProfesor.value,
      aula: el.matAula.value,
      parallelGroupId: el.matParalelo.value
    };

    if (el.matId.value) {
      updateMateria(grupo, el.matId.value, payload);
      commitChange('Materia actualizada.', {
        accion: 'Editó materia',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `${payload.clave ? payload.clave + ' ' : ''}${payload.nombre} (${payload.horas}h)`
      });
    } else {
      const nueva = addMateria(grupo, payload);
      commitChange(`Materia agregada a ${grupo.codigo}.`, {
        accion: 'Agregó materia',
        objetivo: `${carrera.codigo} / ${grupo.codigo}`,
        detalle: `#${nueva.num} ${nueva.nombre} (${nueva.horas}h)`
      });
    }
    closeModal('modal-materia');
  });

  el.formMover.addEventListener('submit', (e) => {
    e.preventDefault();
    const carrera = getCurrentCarrera();
    const grupo = getCurrentGrupo();
    if (!carrera || !grupo || !canEditCarrera(carrera.codigo)) return;

    try {
      const moved = moveMateriaToGroup(
        carrera,
        grupo.codigo,
        el.moverDestino.value,
        el.moverMatId.value
      );
      closeModal('modal-mover');
      commitChange(`"${moved.nombre}" movida a ${el.moverDestino.value} y numeración reindexada.`, {
        accion: 'Movió materia de grupo',
        objetivo: `${carrera.codigo} / ${grupo.codigo} → ${el.moverDestino.value}`,
        detalle: `"${moved.nombre}" reubicada y NUM reindexados`
      });
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });

  el.inputSearchDocente.addEventListener('input', renderAuditoria);
  el.chkSoloConflictos.addEventListener('change', renderAuditoria);
  el.inputSearchBitacora.addEventListener('input', renderBitacora);
  el.selectFilterBitacoraRol.addEventListener('change', renderBitacora);

  el.btnExportXlsx.addEventListener('click', () => {
    try {
      const fileName = exportWorkbook3D(appState);
      showToast(`Libro exportado: ${fileName}`, 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  });

  el.inputImportXlsx.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!currentUser) {
      showToast('Inicia sesión antes de importar archivos.', 'error');
      el.inputImportXlsx.value = '';
      return;
    }
    try {
      const { nextState, stats } = await importWorkbook3D(file, appState);
      appState = nextState;
      commitChange(
        `Importado: ${stats.groups} grupo(s), ${stats.subjects} materia(s)${stats.mixto ? `, ${stats.mixto} bloque(s) Mixto` : ''}.`,
        {
          accion: 'Importó Excel 3D',
          objetivo: file.name,
          detalle: `${stats.groups} grupo(s), ${stats.subjects} materia(s)`
        }
      );
    } catch (err) {
      console.error(err);
      showToast(`Error al importar Excel: ${err.message}`, 'error');
    } finally {
      el.inputImportXlsx.value = '';
    }
  });

  el.btnResetData.addEventListener('click', () => {
    if (!currentUser || currentUser.carrerasPermitidas !== null) {
      showToast('Solo Subdirección Académica puede restaurar el catálogo base completo.', 'error');
      return;
    }
    if (!confirm('¿Restaurar los catálogos base de Enero–Junio 2027? Se perderán los cambios locales no exportados.')) {
      return;
    }
    const prevLog = Array.isArray(appState.auditLog) ? appState.auditLog : [];
    clearLocalState();
    appState = createInitialState();
    appState.auditLog = prevLog;
    selectedCarreraCod = 'IIA';
    selectedGrupoCod = 'IA2';
    commitChange('Catálogos base restaurados.', {
      accion: 'Restauró catálogos base',
      objetivo: 'SISTEMA GLOBAL',
      detalle: 'Restauración de catálogos base Ene–Jun 2027'
    });
  });
}

async function bootstrap() {
  currentUser = loadSavedSession();
  updateSessionUI();
  bindEvents();

  await initStorage({
    onStatusChange: (mode, label) => {
      el.syncText.textContent = label;
      el.syncBadge.classList.remove('sync-local', 'sync-cloud', 'sync-error');
      el.syncBadge.classList.add(
        mode === 'cloud' ? 'sync-cloud' : mode === 'error' ? 'sync-error' : 'sync-local'
      );
    },
    onRemoteUpdate: (remoteState, updatedBy) => {
      appState = remoteState;
      recomputeAndRender();
      showToast(`Actualización recibida de ${updatedBy}`, 'info');
    }
  });

  appState = await loadInitialState(createInitialState);
  el.lblPeriodo.textContent = appState.periodo || 'Enero–Junio 2027';

  if (currentUser && Array.isArray(currentUser.carrerasPermitidas) && currentUser.carrerasPermitidas.length > 0) {
    selectedCarreraCod = currentUser.carrerasPermitidas[0];
    const carrera = getCurrentCarrera();
    if (carrera && !carrera.isMixto && carrera.grupos.length > 0) {
      selectedGrupoCod = carrera.grupos[0].codigo;
    }
  }

  recomputeAndRender();

  if (!currentUser) {
    openLoginModal();
  }
}

bootstrap();
