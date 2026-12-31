/**
 * Catálogo Maestro de Materiales FTTH Telmex.
 *
 * Datos transcritos del catálogo oficial Telmex (25 de diciembre de 2026).
 *
 * Códigos y descripciones son datos oficiales de Telmex; NO se inventan ni se modifican.
 * Categorías y unidades son propuestas del equipo de desarrollo; requieren confirmación
 * del operador antes de importar a producción.
 *
 * El código 10009337 (producto 1) tiene una transcripción previa contradictoria
 * (1000337). Se conserva 10009337 tal como se proporcionó en esta revisión, pendiente
 * de verificación contra la fotografía original.
 *
 * Las cantidades de stock se establecen en 0: la fotografía del catálogo no contiene
 * existencias iniciales y no deben convertirse automáticamente en inventario.
 * No se crean movimientos de almacén para estos productos.
 *
 * El SKU 1468270 (ONT HG8245H Q2) requiere seguimiento por número de serie, conforme
 * a la validación existente en el backend.
 */

export interface CatalogMasterItem {
  /** Código oficial Telmex (usado como SKU en el sistema). */
  readonly sku: string;
  /** Descripción oficial del producto Telmex. */
  readonly name: string;
  /** Categoría propuesta del equipo (requiere confirmación). */
  readonly category: string;
  /** Unidad de medida propuesta (requiere confirmación). */
  readonly unit: string;
  /** Si el producto requiere seguimiento por número de serie. */
  readonly requiresSerial: boolean;
  /** Código de barras (no disponible en la fuente original; se deja sin asignar). */
  readonly barcode?: string;
  /** Contenido QR (no disponible en la fuente original; se deja sin asignar). */
  readonly qrContent?: string;
}

/**
 * Los 26 materiales del Catálogo Maestro FTTH Telmex.
 * Fuente: transcripción de fotografía del catálogo Telmex, 25 de diciembre de 2026.
 */
export const CATALOG_MASTER_FTTH: CatalogMasterItem[] = [
  {
    sku: '10009337',
    name: 'TAQUETE DE PLASTICO',
    category: 'Herrajes y accesorios',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '10000377',
    name: 'ARGOLLA P/CORDON DE ACOMETIDA',
    category: 'Herrajes y accesorios',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '10000381',
    name: 'CADENA P/DISTRIBUCION',
    category: 'Herrajes y accesorios',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '10000430',
    name: 'CINTA 19 MM. NEGRA C/ADHESIVO PVC',
    category: 'Conectores y consumibles',
    unit: 'rollo',
    requiresSerial: false,
  },
  {
    sku: '10000713',
    name: 'CINTURON NYLON MEDIANO 193 MM.',
    category: 'Herramientas y materiales auxiliares',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '10000715',
    name: 'CINTURON NYLON GRANDE 358 MM.',
    category: 'Herramientas y materiales auxiliares',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '10000757',
    name: 'TUBO PROT. RAN. P/COR. PARALELO EXTERIOR',
    category: 'Cable y fibra óptica',
    unit: 'metro',
    requiresSerial: false,
  },
  {
    sku: '1028122',
    name: 'CLIP PLAST TRANSP C/ADHES PAQ C/20 PZA.',
    category: 'Conectores y consumibles',
    unit: 'paquete',
    requiresSerial: false,
  },
  {
    sku: '1000312',
    name: 'LUBRICANTE PARA CABLEADO INTERIOR',
    category: 'Conectores y consumibles',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1034445',
    name: 'ROSETA TEL PARA F.O. CON ACOPLADOR UPC',
    category: 'Equipos ONT y equipos de red',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1035043',
    name: 'CIERRE CONEX BAJAN OPTI C/ACOP OPT SC-SC',
    category: 'Conectores y consumibles',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1035461',
    name: 'CAJA ALMACENAMIENTO SOBRANTE CORDON OPTICO',
    category: 'Materiales de instalación FTTH',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1035563',
    name: 'MANGA TERMOCON 45MM PROT EMPA FUSION FO',
    category: 'Conectores y consumibles',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1035857',
    name: 'PIGTAIL SC/UPC DE 900 MICRAS FIB UNIM 1M',
    category: 'Cable y fibra óptica',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1036183',
    name: 'SUJETADOR P/COR/OPTIC REDOND 3MM C/100P',
    category: 'Herrajes y accesorios',
    unit: 'paquete',
    requiresSerial: false,
  },
  {
    sku: '1036185',
    name: 'CORD ACOMET REDONDO 3MM FO G657A2 NEGR',
    category: 'Cable y fibra óptica',
    unit: 'metro',
    requiresSerial: false,
  },
  {
    sku: '1052261',
    name: 'CORD ACOMET REDONDO 3MM FO G657A2 500MTS',
    category: 'Cable y fibra óptica',
    unit: 'metro',
    requiresSerial: false,
  },
  {
    sku: '1373580',
    name: 'TENSOR C/GANCHO P/CORD ACOM OPT 3MM',
    category: 'Herrajes y accesorios',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1040582',
    name: 'ROSETA MODULAR DOBLE 2 CONECTORES RJ-11',
    category: 'Equipos ONT y equipos de red',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1044277',
    name: 'SELLO PASAMUROS P/CORDON ACOM OPT P/FTTH',
    category: 'Materiales de instalación FTTH',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1462870',
    name: 'CORDON OPT CONTRA ROEDORES FIBRA G657A2',
    category: 'Cable y fibra óptica',
    unit: 'metro',
    requiresSerial: false,
  },
  {
    sku: '1038076',
    name: 'CABLE TELEFONICO RJ11',
    category: 'Cable y fibra óptica',
    unit: 'metro',
    requiresSerial: false,
  },
  {
    sku: '1034378',
    name: 'JUMPER OPTICO P/MANTENIMIENTO 2 MTS',
    category: 'Cable y fibra óptica',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1030875',
    name: 'TOALLAS ALCOHOL ISOPROPILICO',
    category: 'Conectores y consumibles',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1049553',
    name: 'CONECTOR MECANICO',
    category: 'Conectores y consumibles',
    unit: 'pieza',
    requiresSerial: false,
  },
  {
    sku: '1468270',
    name: 'ONT HG8245H Q2',
    category: 'Equipos ONT y equipos de red',
    unit: 'pieza',
    requiresSerial: true,
  },
];

/** Categorías propuestas del Catálogo Maestro FTTH Telmex. */
export const CATALOG_MASTER_CATEGORIES = [
  'Materiales de instalación FTTH',
  'Herrajes y accesorios',
  'Cable y fibra óptica',
  'Conectores y consumibles',
  'Equipos ONT y equipos de red',
  'Herramientas y materiales auxiliares',
  'Otros materiales Telmex identificados',
] as const;

/** Unidades de medida propuestas para el catálogo maestro. */
export const CATALOG_MASTER_UNITS = ['pieza', 'metro', 'rollo', 'paquete'] as const;
