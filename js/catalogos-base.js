// Catálogos base y estructura precargada para el Periodo Enero–Junio 2027
// Instituto Tecnológico de Pabellón de Arteaga (ITPA)

export const PERIODO_ACTUAL = 'Enero–Junio 2027';

export const HORAS_BLOQUES = [
  '7:00 - 8:00',
  '8:00 - 9:00',
  '9:00 - 10:00',
  '10:00 - 11:00',
  '11:00 - 12:00',
  '12:00 - 13:00',
  '13:00 - 14:00',
  '14:00 - 15:00'
];

export const DIAS_SEMANA = ['LUNES', 'MARTES', 'MIÉRCOLES', 'JUEVES', 'VIERNES'];

export const ETIQUETAS_ESPECIALES = ['Extraescolares', 'Inglés', 'SSL', 'RPL'];

// Perfiles institucionales de acceso y sus PINs (editables aquí)
export const USUARIOS_SISTEMA = [
  {
    id: 'subdireccion',
    rol: 'Subdirección Académica',
    etiqueta: 'Subdirección Académica (Auditoría y Supervisión Global)',
    pin: '2027',
    carrerasPermitidas: null // Acceso total
  },
  {
    id: 'jef-iind',
    rol: 'Jefatura de Ingeniería Industrial',
    etiqueta: 'Jefatura de Ingeniería Industrial (IIND)',
    pin: '1001',
    carrerasPermitidas: ['IIND']
  },
  {
    id: 'jef-ing',
    rol: 'Jefatura de Ingenierías',
    etiqueta: 'Jefatura de Ingenierías (IMCT, ITIC, IIA)',
    pin: '1002',
    carrerasPermitidas: ['IMCT', 'ITIC', 'IIA']
  },
  {
    id: 'jef-cea',
    rol: 'Jefatura de Ciencias Económico-Administrativas',
    etiqueta: 'Jefatura de Ciencias Económico-Administrativas (ILOG, IGEM)',
    pin: '1003',
    carrerasPermitidas: ['ILOG', 'IGEM']
  },
  {
    id: 'coord-mixto',
    rol: 'Coordinación Modalidad Mixta',
    etiqueta: 'Coordinación Modalidad Mixta (MIXTO)',
    pin: '1004',
    carrerasPermitidas: ['MIXTO']
  }
];

// Catálogo base de aulas y laboratorios del ITPA
export const AULAS_CATALOGO = [
  ...Array.from({ length: 17 }, (_, i) => `A${i + 1}`),
  ...Array.from({ length: 17 }, (_, i) => `B${i + 1}`),
  'D8',
  'D9',
  'LA2',
  'LA3',
  'LB1',
  'LB2',
  'LB3',
  'LC1',
  'LC2',
  'CC1',
  'CC2',
  'AUDITORIO',
  'CANCHA',
  'VIRTUAL'
];

// Catálogo base de profesores (extraído de la pestaña "Profesores" de 3D Horarios Ago-Dic-2026)
export const PROFESORES_BASE = [
  'Aguilar Aguilar, Carolina',
  'Aguilar Lara Dulce Daniela',
  'Alonso, Diana Carolina',
  'Álvarez Ramírez, Israel',
  'Ambriz Garcia Jatziri',
  'Andrade Alonso, Ariann',
  'Barberena Cruz, Martín Andrés',
  'Barrientos Delgado, Damaris',
  'Batista Ortiz, José Guillermo',
  'Bernal Medina, Juan Manuel',
  'Carbajal Palacios, Nilton de Jesús',
  'Carmona Espinoza, Jorge Fernando',
  'Carrillo Ruiz, Ruby Isabel',
  'Castañón Ayala, Liliana',
  'Castillo Esparza, Ma. Mónica Gloria Clara',
  'Cervántes Villagrán, Betzabet',
  'Cervantes Villagrán, Brian Ricardo',
  'Chavez Torres, Samuel',
  'Cosme Castorena, Julissa Elayne',
  'Cuevas Martínez, Ma Magdalena',
  'del Valle Morales, Silvia',
  'Díaz Andrade, Luis Bryan',
  'Dondiego Arroyo, Graciela',
  'Dondiego Jaime, Diego Jacob',
  'Escalante García, Nivia Iracemi',
  'Esparza Muñoz, María Esmeralda',
  'Espinoza Aguilar, Felipe',
  'Espinoza Álvarez, Oscar Lenin',
  'Espinoza Macías, Victor Hugo',
  'Esquivel Rivera, José Antonio',
  'Ferrel Resendiz, Yenifer Paulina',
  'Flores Amaro, Oscar Abraham',
  'Flores Gallegos, Eduardo',
  'Gallegos Espinoza, Carlos Esteban',
  'García Alcocer, Edwin Celestino',
  'García Vargas, Fernando',
  'Gómez Alvarado, Jorge Luis',
  'Gómez Martínez, Ricardo Guadalupe',
  'González Licona, Zaira Rosalía',
  'González Valadez Cecilia Lizbeth',
  'González Vázquez, Juana Erika del Rocío',
  'Guevara Alvarado, Dora María',
  'Hernández Marchan, Daniel',
  'Hernández Salazar, Luis Fernando',
  'Hernández Santillan María Fernanda',
  'Herrera Ambriz, Martha',
  'Herrera Ambriz, Victor Manuel',
  'Hinojosa Meza, Rolando Moises',
  'Jauregui Dueñas, Raquel',
  'Jauregui, Francisco Iram',
  'Landeros Dueñas, Jaime',
  'Lara Colón, Ricardo',
  'Lazarín Beltrán, Itzel Adriana',
  'Llamas Esparza, Raúl',
  'López Aguirre, Juan Diego',
  'López Esparza, Adolfo',
  'López Landeros, Carlos Eduardo',
  'López Zaragoza Angelica',
  'Luévano Hernández, Uriel',
  'Machuca Salas, Claudia',
  'Macias Cruz, Juana María',
  'Macías Vera, Roussell Manuel',
  'Marmolejo Muñoz Alejandra Polet',
  'Martínez Delgado, Enrique Javier',
  'Martínez Escobedo, Javier Enrique',
  'Martinez Jara, Sergio',
  'Martínez Medina, Karla Paola',
  'Martínez Ruiz, Alicia',
  'Mondragón Reyes, Jorge Norberto',
  'Moran Bonilla, Tannia Carolina',
  'Moreno Dondiego Isabel Berenice',
  'Mota Araujo, Edgar Alaan',
  'Narváez Murillo, Ulises',
  'Navarrete Caballero, Gustavo',
  'Olvera González, José Ernesto',
  'Ovalle Ruiz, Tania Marieel',
  'Perales Aguilar, Lucila',
  'Pérez Aldana, Luis Efrén',
  'Pozo Vázquez, Gerardo',
  'Prado López, Efrén Emmanuel',
  'Preciado Gutiérrez, Rafael',
  'Puga Castorena, Carla Patricia',
  'Puga Vargas, Alejandro',
  'Quiñones Diana',
  'Reyes Gónzalez, Renato Eduardo',
  'Reyes Moreira, José Daniel',
  'Rodarte Martínez, Jaime',
  'Rodrguez Casillas Gloria María',
  'Rodríguez Cabrera, Benito',
  'Rodríguez Esparza, Cynthia Alejandra',
  'Rodríguez González, José Asael',
  'Romo Rodríguez, Pamela',
  'Salas de Lira Ma Elena',
  'Salce Márquez, Francia Arleen',
  'Sánchez Baca, Flor Marina',
  'Serna Reyes, Adán Jair',
  'Solis Santana, Marlem Elizabeth',
  'Solorzano Fuentes, Artemio',
  'Tadeo, Karla',
  'Torres Campos, Zaira Fabiola',
  'Valadez Adilene',
  'Vázquez Ayala, Edinguer',
  'Velasco Gallardo, Victor Manuel',
  'Velázquez Juárez, Omar Francisco',
  'Vera Garnica, José Alonso',
  'Villalobos Pardo, Laura',
  'Villalobos Solís, María de Montserrat',
  'Villanueva Mejía, Francisco',
  'Zacarías Moreno, Edgar'
];

export function createEmptyMatrix() {
  return HORAS_BLOQUES.map(() => DIAS_SEMANA.map(() => ''));
}

function makeSubject(id, num, clave, nombre, horas, profesor = '', aula = '', parallelGroupId = '') {
  return {
    id,
    num,
    clave,
    nombre,
    horas,
    profesor,
    aula,
    parallelGroupId
  };
}

function makeGroup(codigo, semestre, materias = []) {
  return {
    codigo,
    semestre,
    materias,
    matriz: createEmptyMatrix()
  };
}

export function createInitialState() {
  return {
    periodo: PERIODO_ACTUAL,
    version: 1,
    auditLog: [],
    carreras: [
      {
        codigo: 'IIA',
        nombre: 'Ingeniería en Inteligencia Artificial',
        reticula: 'IIAR-2024-248',
        isMixto: false,
        grupos: [
          makeGroup('IA2', 2, [
            makeSubject('iia-ia2-1', 1, 'ACF-0902', 'Cálculo Integral', 5),
            makeSubject('iia-ia2-2', 2, 'ACA-0907', 'Taller de Ética', 4),
            makeSubject('iia-ia2-3', 3, 'IAD-2407', 'Comunicación y Liderazgo', 4),
            makeSubject('iia-ia2-4', 4, 'IAD-2424', 'Programación Orientada a Objetos', 5),
            makeSubject('iia-ia2-5', 5, 'AEF-24126', 'Probabilidad y Estadística', 5),
            makeSubject('iia-ia2-6', 6, 'IAC-2405', 'Arquitectura de Computadoras para Inteligencia Artificial', 4),
            makeSubject('iia-ia2-7', 7, 'ING-0002', 'Inglés', 5)
          ]),
          makeGroup('IA4', 4, [
            makeSubject('iia-ia4-1', 1, 'ACF-0905', 'Ecuaciones Diferenciales', 5),
            makeSubject('iia-ia4-2', 2, 'IAD-2404', 'Analítica de Datos', 5),
            makeSubject('iia-ia4-3', 3, 'IAC-2406', 'Bases de Datos', 4),
            makeSubject('iia-ia4-4', 4, 'IAC-2417', 'Cómputo en la Nube', 4),
            makeSubject('iia-ia4-5', 5, 'IAC-2428', 'Sistemas Operativos', 4),
            makeSubject('iia-ia4-6', 6, 'IAD-2422', 'Paradigmas de Programación', 5),
            makeSubject('iia-ia4-7', 7, 'ING-0004', 'Inglés', 5)
          ])
        ]
      },
      {
        codigo: 'ILOG',
        nombre: 'Ingeniería en Logística',
        reticula: 'ILOG-2009-202',
        isMixto: false,
        grupos: [
          makeGroup('IL2', 2, [
            makeSubject('ilog-il2-1', 1, '', 'Cadena de Suministro', 4),
            makeSubject('ilog-il2-2', 2, '', 'Cálculo Integral', 5),
            makeSubject('ilog-il2-3', 3, '', 'Dibujo Asistido por Computadora', 4),
            makeSubject('ilog-il2-4', 4, '', 'Fundamentos de Derecho', 4),
            makeSubject('ilog-il2-5', 5, '', 'Química', 4),
            makeSubject('ilog-il2-6', 6, '', 'Bases de Datos', 4),
            makeSubject('ilog-il2-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IL4', 4, [
            makeSubject('ilog-il4-1', 1, '', 'Inventarios', 4),
            makeSubject('ilog-il4-2', 2, '', 'Servicio al cliente', 4),
            makeSubject('ilog-il4-3', 3, '', 'Estadística Inferencial I', 5),
            makeSubject('ilog-il4-4', 4, '', 'Legislación Aduanera', 5),
            makeSubject('ilog-il4-5', 5, '', 'Tópicos de Ingeniería Mecánica', 5),
            makeSubject('ilog-il4-6', 6, '', 'Higiene y Seguridad', 6),
            makeSubject('ilog-il4-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IL6', 6, []),
          makeGroup('IL8', 8, [
            makeSubject('ilog-il8-1', 1, '', 'Innovación', 5),
            makeSubject('ilog-il8-2', 2, '', 'Cultura de Calidad', 4),
            makeSubject('ilog-il8-3', 3, '', 'Formulación y Evaluación de Proyectos', 5),
            makeSubject('ilog-il8-4', 4, '', 'Desarrollo Sustentable', 5),
            makeSubject('ilog-il8-5', 5, '', 'Análisis de Costos Logísticos', 4),
            makeSubject('ilog-il8-6', 6, '', 'Tópicos Lean', 4)
          ])
        ]
      },
      {
        codigo: 'IGEM',
        nombre: 'Ingeniería en Gestión Empresarial',
        reticula: 'IGEM-2009-201',
        isMixto: false,
        grupos: [
          makeGroup('IG2', 2, [
            makeSubject('igem-ig2-1', 1, '', 'Software de Aplicación Ejecutivo', 5),
            makeSubject('igem-ig2-2', 2, '', 'Cálculo Integral', 5),
            makeSubject('igem-ig2-3', 3, '', 'Contabilidad Orientada a los Negocios', 5),
            makeSubject('igem-ig2-4', 4, '', 'Dinámica Social', 4),
            makeSubject('igem-ig2-5', 5, '', 'Taller de Ética', 4),
            makeSubject('igem-ig2-6', 6, '', 'Legislación Laboral', 4),
            makeSubject('igem-ig2-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IG4', 4, [
            makeSubject('igem-ig4-1', 1, '', 'Ingeniería Económica', 5),
            makeSubject('igem-ig4-2', 2, '', 'Instrumentos de Presupuestación Empresarial', 5),
            makeSubject('igem-ig4-3', 3, '', 'Habilidades Directivas II', 4),
            makeSubject('igem-ig4-4', 4, '', 'Estadística Inferencial I', 6),
            makeSubject('igem-ig4-5', 5, '', 'Entorno Macroeconómico', 5),
            makeSubject('igem-ig4-6', 6, '', 'Investigación de Operaciones', 5),
            makeSubject('igem-ig4-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IG6', 6, [
            makeSubject('igem-ig6-1', 1, '', 'Admón. de la Salud y Seg. Ocupacional', 5),
            makeSubject('igem-ig6-2', 2, '', 'El emprendedor y la innovación', 5),
            makeSubject('igem-ig6-3', 3, '', 'Gestión de la producción I', 4),
            makeSubject('igem-ig6-4', 4, '', 'Diseño organizacional', 5),
            makeSubject('igem-ig6-5', 5, '', 'Taller de investigación I', 4),
            makeSubject('igem-ig6-6', 6, '', 'Sistemas de información de mercadotecnia', 5),
            makeSubject('igem-ig6-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IG8', 8, [
            makeSubject('igem-ig8-1', 1, '', 'Cadena de Suministros', 5),
            makeSubject('igem-ig8-2', 2, '', 'Manufactura Esbelta para la mejora continua', 5),
            makeSubject('igem-ig8-3', 3, '', 'Consultoría Empresarial y Organizacional', 5),
            makeSubject('igem-ig8-4', 4, '', 'Taller de desarrollo de Competencias Gerenciales', 5),
            makeSubject('igem-ig8-5', 5, '', 'Taller de planeación e instalación de Líneas de Producción', 5),
            makeSubject('igem-ig8-6', 6, '', 'Gestión y desarrollo de proyectos de innovación', 5)
          ])
        ]
      },
      {
        codigo: 'ITIC',
        nombre: 'Ingeniería en TICs',
        reticula: 'ITIC-2010-225',
        isMixto: false,
        grupos: [
          makeGroup('IT2', 2, []),
          makeGroup('IT4', 4, [
            makeSubject('itic-it4-1', 1, '', 'Análisis de Señales y Sistemas de Comunicación', 5),
            makeSubject('itic-it4-2', 2, '', 'Programación II', 5),
            makeSubject('itic-it4-3', 3, '', 'Matemáticas para la Toma de Decisiones', 5),
            makeSubject('itic-it4-4', 4, '', 'Taller de Base de Datos', 4),
            makeSubject('itic-it4-5', 5, '', 'Circuitos Eléctricos y Electrónicos', 5),
            makeSubject('itic-it4-6', 6, '', 'Ingeniería de Software', 4),
            makeSubject('itic-it4-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IT6', 6, []),
          makeGroup('IT8', 8, [
            makeSubject('itic-it8-1', 1, '', 'Admón. y Seguridad de Redes', 5),
            makeSubject('itic-it8-2', 2, '', 'Auditoría en Tec. de la Información', 4),
            makeSubject('itic-it8-3', 3, '', 'Interacción Humano Computadora', 4),
            makeSubject('itic-it8-4', 4, '', 'Ingeniería del Conocimiento', 4),
            makeSubject('itic-it8-5', 5, '', 'Negocios Electrónicos II', 4),
            makeSubject('itic-it8-6', 6, '', 'Programación para análisis de datos', 5)
          ])
        ]
      },
      {
        codigo: 'IMCT',
        nombre: 'Ingeniería en Mecatrónica',
        reticula: 'IMCT-2010-229',
        isMixto: false,
        grupos: [
          makeGroup('M2A', 2, [
            makeSubject('imct-m2a-1', 1, '', 'Cálculo Integral', 5),
            makeSubject('imct-m2a-2', 2, '', 'Álgebra Lineal', 5),
            makeSubject('imct-m2a-3', 3, '', 'Ciencias e Ingeniería de los Materiales', 5),
            makeSubject('imct-m2a-4', 4, '', 'Programación Básica', 5),
            makeSubject('imct-m2a-5', 5, '', 'Estadística y Control de Calidad', 4),
            makeSubject('imct-m2a-6', 6, '', 'Administración y Contabilidad', 4),
            makeSubject('imct-m2a-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('M2B', 2, [
            makeSubject('imct-m2b-1', 1, '', 'Cálculo Integral', 5),
            makeSubject('imct-m2b-2', 2, '', 'Álgebra Lineal', 5),
            makeSubject('imct-m2b-3', 3, '', 'Ciencias e Ingeniería de los Materiales', 5),
            makeSubject('imct-m2b-4', 4, '', 'Programación Básica', 5),
            makeSubject('imct-m2b-5', 5, '', 'Estadística y Control de Calidad', 4),
            makeSubject('imct-m2b-6', 6, '', 'Administración y Contabilidad', 4),
            makeSubject('imct-m2b-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IM4', 4, [
            makeSubject('imct-im4-1', 1, '', 'Ecuaciones Diferenciales', 5),
            makeSubject('imct-im4-2', 2, '', 'Fundamentos de Termodinámica', 4),
            makeSubject('imct-im4-3', 3, '', 'Mecánica de Materiales', 6),
            makeSubject('imct-im4-4', 4, '', 'Dinámica', 4),
            makeSubject('imct-im4-5', 5, '', 'Análisis de Circuitos Eléctricos', 6),
            makeSubject('imct-im4-6', 6, '', 'Inglés', 5)
          ]),
          makeGroup('IM6', 6, [
            makeSubject('imct-im6-1', 1, '', 'Electrónica de Potencia Aplicada', 6),
            makeSubject('imct-im6-2', 2, '', 'Instrumentación', 5),
            makeSubject('imct-im6-3', 3, '', 'Diseño de Elementos Mecánicos', 5),
            makeSubject('imct-im6-4', 4, '', 'Electrónica Digital', 5),
            makeSubject('imct-im6-5', 5, '', 'Vibraciones Mecánicas', 5),
            makeSubject('imct-im6-6', 6, '', 'Taller de investigación I', 4),
            makeSubject('imct-im6-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('IM8', 8, [
            makeSubject('imct-im8-1', 1, '', 'Control', 6),
            makeSubject('imct-im8-2', 2, '', 'Formulación y Evaluación de Proyectos', 3),
            makeSubject('imct-im8-3', 3, '', 'Controladores Lógicos y Programables', 5),
            makeSubject('imct-im8-4', 4, '', 'Robótica', 5),
            makeSubject('imct-im8-5', 5, '', 'Programación de Sistemas Embebidos', 5)
          ])
        ]
      },
      {
        codigo: 'IIND',
        nombre: 'Ingeniería Industrial',
        reticula: 'IIND-2010-227',
        isMixto: false,
        grupos: [
          makeGroup('N2A', 2, [
            makeSubject('iind-n2a-1', 1, '', 'Electricidad y Electrónica Industrial', 4),
            makeSubject('iind-n2a-2', 2, '', 'Propiedades de los Materiales', 4),
            makeSubject('iind-n2a-3', 3, '', 'Cálculo Integral', 5),
            makeSubject('iind-n2a-4', 4, '', 'Probabilidad y Estadística', 4),
            makeSubject('iind-n2a-5', 5, '', 'Análisis de la Realidad Nacional', 3),
            makeSubject('iind-n2a-6', 6, '', 'Taller de Liderazgo', 4),
            makeSubject('iind-n2a-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('N2B', 2, [
            makeSubject('iind-n2b-1', 1, '', 'Electricidad y Electrónica Industrial', 4),
            makeSubject('iind-n2b-2', 2, '', 'Propiedades de los Materiales', 4),
            makeSubject('iind-n2b-3', 3, '', 'Cálculo Integral', 5),
            makeSubject('iind-n2b-4', 4, '', 'Probabilidad y Estadística', 4),
            makeSubject('iind-n2b-5', 5, '', 'Análisis de la Realidad Nacional', 3),
            makeSubject('iind-n2b-6', 6, '', 'Taller de Liderazgo', 4),
            makeSubject('iind-n2b-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('N4A', 4, [
            makeSubject('iind-n4a-1', 1, '', 'Procesos de Fabricación', 4),
            makeSubject('iind-n4a-2', 2, '', 'Física', 4),
            makeSubject('iind-n4a-3', 3, '', 'Algoritmos y lenguajes de programación', 4),
            makeSubject('iind-n4a-4', 4, '', 'Investigación de Operaciones I', 4),
            makeSubject('iind-n4a-5', 5, '', 'Estadística Inferencial II', 5),
            makeSubject('iind-n4a-6', 6, '', 'Estudio del trabajo II', 6),
            makeSubject('iind-n4a-7', 7, '', 'Higiene y seguridad industrial', 5),
            makeSubject('iind-n4a-8', 8, '', 'Inglés', 5)
          ]),
          makeGroup('N6A', 6, [
            makeSubject('iind-n6a-1', 1, '', 'Taller de Investigación I', 4),
            makeSubject('iind-n6a-2', 2, '', 'Ingeniería Económica', 4),
            makeSubject('iind-n6a-3', 3, '', 'Administración de las Operaciones II', 4),
            makeSubject('iind-n6a-4', 4, '', 'Simulación', 4),
            makeSubject('iind-n6a-5', 5, '', 'Administración del mantenimiento', 4),
            makeSubject('iind-n6a-6', 6, '', 'Mercadotecnia', 5),
            makeSubject('iind-n6a-7', 7, '', 'Inglés', 5)
          ]),
          makeGroup('N8A', 8, [
            makeSubject('iind-n8a-1', 1, '', 'Formulación y evaluación de Proyectos', 5),
            makeSubject('iind-n8a-2', 2, '', 'Relaciones Industriales', 4),
            makeSubject('iind-n8a-3', 3, '', 'Lean Manufacturing', 5),
            makeSubject('iind-n8a-4', 4, '', 'Ingeniería de Calidad', 4),
            makeSubject('iind-n8a-5', 5, '', 'Sistemas de Gestión para la Industria', 4),
            makeSubject('iind-n8a-6', 6, '', 'Core Tools', 5),
            makeSubject('iind-n8a-7', 7, '', 'Six Sigma', 5)
          ])
        ]
      },
      {
        codigo: 'MIXTO',
        nombre: 'Modalidad Mixta',
        reticula: 'MIXTO-MODULAR',
        isMixto: true,
        grupos: [],
        bloquesMixto: [
          {
            id: 'mix-1',
            grupoMateria: 'IIND-MX • Estadística Inferencial I',
            sesion: 'LÍNEA',
            horarioFicticio: 'Viernes 16:00 - 20:00',
            periodo: 'Módulo 1 (Ene–Mar 2027)',
            docente: '',
            horario: 'Sábados 08:00 - 12:00',
            aula: 'VIRTUAL'
          },
          {
            id: 'mix-2',
            grupoMateria: 'IGEM-MX • Gestión Estratégica',
            sesion: 'PRESENCIAL',
            horarioFicticio: 'Viernes 16:00 - 20:00',
            periodo: 'Módulo 2 (Abr–Jun 2027)',
            docente: '',
            horario: 'Sábados 08:00 - 14:00',
            aula: 'A1'
          }
        ]
      }
    ]
  };
}
