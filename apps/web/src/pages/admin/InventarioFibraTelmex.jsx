import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowDownToLine,
  ArrowLeftRight,
  ArrowUpFromLine,
  BadgeCheck,
  BarChart3,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CircleAlert,
  ClipboardList,
  Clock3,
  FileSearch,
  Filter,
  History,
  LayoutDashboard,
  MapPin,
  Menu,
  Package,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  ScanLine,
  Search,
  ShieldCheck,
  Truck,
  UserRound,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';

const ROLE_META = {
  administrator: {
    label: 'Administrador',
    user: 'SARSJS',
    description: 'Control total y trazabilidad',
  },
  warehouse_manager: {
    label: 'Encargado de almacén',
    user: 'Carlos Mendoza',
    description: 'Operación rápida de almacén',
  },
  installer: {
    label: 'Instalador',
    user: 'Luis Hernández',
    description: 'Material asignado y campo',
  },
};

const ROLE_NAV = {
  administrator: [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'catalog', label: 'Catálogo e inventario', icon: Package },
    { id: 'deliveries', label: 'Entregas', icon: Truck },
    { id: 'users', label: 'Usuarios', icon: Users },
    { id: 'audit', label: 'Auditoría', icon: ShieldCheck },
  ],
  warehouse_manager: [
    { id: 'warehouse', label: 'Operación rápida', icon: ScanLine },
    { id: 'catalog', label: 'Inventario', icon: Package },
    { id: 'deliveries', label: 'Entregas y devoluciones', icon: Truck },
  ],
  installer: [
    { id: 'myMaterial', label: 'Mi material', icon: Box },
    { id: 'installations', label: 'Instalaciones', icon: ClipboardList },
    { id: 'request', label: 'Solicitar material', icon: ArrowDownToLine },
  ],
};

const STATUS_LABEL = {
  warehouse: 'En almacén',
  assigned: 'Asignado',
  installed: 'Instalado',
  damaged: 'Dañado',
  partial: 'Empezada / Parcial',
  depleted: 'Agotada (0 m)',
  return_pending: 'Devolución pendiente',
  pending: 'Pendiente',
};

const STATUS_TONE = {
  warehouse: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/20',
  assigned: 'bg-sky-400/10 text-sky-300 ring-sky-400/20',
  installed: 'bg-indigo-400/10 text-indigo-300 ring-indigo-400/20',
  damaged: 'bg-rose-400/10 text-rose-300 ring-rose-400/20',
  partial: 'bg-amber-400/10 text-amber-300 ring-amber-400/20',
  depleted: 'bg-slate-700/70 text-slate-300 ring-slate-600',
  return_pending: 'bg-amber-400/10 text-amber-300 ring-amber-400/20',
  pending: 'bg-amber-400/10 text-amber-300 ring-amber-400/20',
};

const CATEGORY_NAMES = [
  'ONT',
  'Fibra óptica',
  'Conectividad',
  'Instalación',
  'Materiales de instalación FTTH',
  'Herrajes y accesorios',
  'Cable y fibra óptica',
  'Conectores y consumibles',
  'Equipos ONT y equipos de red',
  'Herramientas y materiales auxiliares',
  'Otros materiales Telmex identificados',
];

function makeOntUnits() {
  return Array.from({ length: 38 }, (_, index) => {
    const number = String(index + 1).padStart(2, '0');
    let status = 'warehouse';
    let holder = '';
    let folio = '';
    if (index >= 28 && index < 34) {
      status = 'assigned';
      holder = index % 2 ? 'Ana Torres' : 'Luis Hernández';
      folio = index % 2 ? 'DEL-2026-0842' : index === 30 ? 'DEL-2026-0839' : 'DEL-2026-0845';
    } else if (index >= 34 && index < 37) {
      status = 'installed';
      holder = index === 35 ? 'Jorge Ramírez' : 'Luis Hernández';
      folio = index === 35 ? 'OT-2026-0818' : 'OT-2026-0794';
    } else if (index === 37) {
      status = 'damaged';
      holder = 'Almacén Central Cuernavaca';
      folio = 'INC-2026-0041';
    }
    return {
      id: 'ont-' + number,
      serial: 'ZTEG1234567' + number,
      status,
      holder,
      folio,
      originalMeters: null,
      remainingMeters: null,
      receivedBy: 'Carlos Mendoza',
      receivedAt: '2026-12-18T10:24:00-06:00',
      gps: index === 35 ? 'GPS simulado detectado' : 'Validación correcta',
    };
  });
}

function makeCoilUnits() {
  const values = [
    {
      serial: 'BOB-2026-084',
      remaining: 640,
      status: 'assigned',
      holder: 'Luis Hernández',
      folio: 'DEL-2026-0845',
    },
    {
      serial: 'BOB-2026-091',
      remaining: 180,
      status: 'partial',
      holder: 'Almacén Central Cuernavaca',
      folio: 'RET-2026-0038',
    },
    {
      serial: 'BOB-2026-201',
      remaining: 860,
      status: 'assigned',
      holder: 'Luis Hernández',
      folio: 'DEL-2026-0845',
    },
    { serial: 'BOB-2026-205', remaining: 1000, status: 'warehouse', holder: '', folio: '' },
    { serial: 'BOB-2026-209', remaining: 450, status: 'warehouse', holder: '', folio: '' },
    {
      serial: 'BOB-2026-214',
      remaining: 0,
      status: 'depleted',
      holder: 'Almacén Central Cuernavaca',
      folio: 'RET-2026-0032',
    },
    { serial: 'BOB-2026-221', remaining: 1000, status: 'warehouse', holder: '', folio: '' },
    {
      serial: 'BOB-2026-230',
      remaining: 720,
      status: 'assigned',
      holder: 'Ana Torres',
      folio: 'DEL-2026-0842',
    },
  ];
  return values.map((item, index) => ({
    id: 'coil-' + index,
    serial: item.serial,
    status: item.status,
    holder: item.holder,
    folio: item.folio,
    originalMeters: 1000,
    remainingMeters: item.remaining,
    receivedBy: 'Carlos Mendoza',
    receivedAt: '2026-12-16T09:10:00-06:00',
    gps: 'Validación correcta',
  }));
}

function createInitialData() {
  return {
    products: [
      {
        id: 'ont',
        sku: 'ONT-ZTE-F670L',
        name: 'ONT ZTE F670L Dual Band GPON',
        category: 'ONT',
        type: 'serial',
        units: makeOntUnits(),
        stock: 38,
        min: 10,
      },
      {
        id: 'coil',
        sku: 'BOB-FDROP-1H',
        name: 'Bobina Fibra Drop 1 Hilo · 1,000 m',
        category: 'Fibra óptica',
        type: 'serial',
        units: makeCoilUnits(),
        stock: 8,
        min: 3,
        originalMeters: 1000,
      },
      {
        id: 'scapc',
        sku: 'CON-SCAPC',
        name: 'Conector rápido SC/APC',
        category: 'Conectividad',
        type: 'lot',
        units: [],
        stock: 86,
        min: 100,
      },
      {
        id: 'rosette',
        sku: 'ROS-FTTH',
        name: 'Roseta terminal óptica FTTH',
        category: 'Instalación',
        type: 'general',
        units: [],
        stock: 124,
        min: 30,
      },
      {
        id: 'huawei',
        sku: 'ONT-HW-HG8145',
        name: 'ONT Huawei HG8145V5 GPON',
        category: 'ONT',
        type: 'serial',
        units: Array.from({ length: 12 }, (_, index) => ({
          id: 'huawei-' + index,
          serial: 'HWTC' + String(80210000 + index),
          status: index < 10 ? 'warehouse' : 'assigned',
          holder: index < 10 ? '' : 'Ana Torres',
          folio: index < 10 ? '' : 'DEL-2026-0842',
          receivedBy: 'Carlos Mendoza',
          receivedAt: '2026-12-20T11:35:00-06:00',
          originalMeters: null,
          remainingMeters: null,
          gps: 'Validación correcta',
        })),
        stock: 12,
        min: 5,
      },
      // ── 26 materiales del Catálogo Maestro FTTH Telmex ──
      // Datos transcritos del catálogo oficial Telmex (25 de diciembre de 2026).
      // Códigos y descripciones son datos oficiales; categorías y unidades son
      // propuestas del equipo y deben confirmarse antes de importar a producción.
      // No se registran existencias iniciales (stock: 0, min: 0) porque la
      // fotografía no contiene cantidades de inventario.
      {
        id: 'cm-01',
        sku: '10009337',
        name: 'TAQUETE DE PLASTICO',
        category: 'Herrajes y accesorios',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-02',
        sku: '10000377',
        name: 'ARGOLLA P/CORDON DE ACOMETIDA',
        category: 'Herrajes y accesorios',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-03',
        sku: '10000381',
        name: 'CADENA P/DISTRIBUCION',
        category: 'Herrajes y accesorios',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-04',
        sku: '10000430',
        name: 'CINTA 19 MM. NEGRA C/ADHESIVO PVC',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-05',
        sku: '10000713',
        name: 'CINTURON NYLON MEDIANO 193 MM.',
        category: 'Herramientas y materiales auxiliares',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-06',
        sku: '10000715',
        name: 'CINTURON NYLON GRANDE 358 MM.',
        category: 'Herramientas y materiales auxiliares',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-07',
        sku: '10000757',
        name: 'TUBO PROT. RAN. P/COR. PARALELO EXTERIOR',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-08',
        sku: '1028122',
        name: 'CLIP PLAST TRANSP C/ADHES PAQ C/20 PZA.',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-09',
        sku: '1000312',
        name: 'LUBRICANTE PARA CABLEADO INTERIOR',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-10',
        sku: '1034445',
        name: 'ROSETA TEL PARA F.O. CON ACOPLADOR UPC',
        category: 'Equipos ONT y equipos de red',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-11',
        sku: '1035043',
        name: 'CIERRE CONEX BAJAN OPTI C/ACOP OPT SC-SC',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-12',
        sku: '1035461',
        name: 'CAJA ALMACENAMIENTO SOBRANTE CORDON OPTICO',
        category: 'Materiales de instalación FTTH',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-13',
        sku: '1035563',
        name: 'MANGA TERMOCON 45MM PROT EMPA FUSION FO',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-14',
        sku: '1035857',
        name: 'PIGTAIL SC/UPC DE 900 MICRAS FIB UNIM 1M',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-15',
        sku: '1036183',
        name: 'SUJETADOR P/COR/OPTIC REDOND 3MM C/100P',
        category: 'Herrajes y accesorios',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-16',
        sku: '1036185',
        name: 'CORD ACOMET REDONDO 3MM FO G657A2 NEGR',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-17',
        sku: '1052261',
        name: 'CORD ACOMET REDONDO 3MM FO G657A2 500MTS',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-18',
        sku: '1373580',
        name: 'TENSOR C/GANCHO P/CORD ACOM OPT 3MM',
        category: 'Herrajes y accesorios',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-19',
        sku: '1040582',
        name: 'ROSETA MODULAR DOBLE 2 CONECTORES RJ-11',
        category: 'Equipos ONT y equipos de red',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-20',
        sku: '1044277',
        name: 'SELLO PASAMUROS P/CORDON ACOM OPT P/FTTH',
        category: 'Materiales de instalación FTTH',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-21',
        sku: '1462870',
        name: 'CORDON OPT CONTRA ROEDORES FIBRA G657A2',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-22',
        sku: '1038076',
        name: 'CABLE TELEFONICO RJ11',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-23',
        sku: '1034378',
        name: 'JUMPER OPTICO P/MANTENIMIENTO 2 MTS',
        category: 'Cable y fibra óptica',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-24',
        sku: '1030875',
        name: 'TOALLAS ALCOHOL ISOPROPILICO',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-25',
        sku: '1049553',
        name: 'CONECTOR MECANICO',
        category: 'Conectores y consumibles',
        type: 'general',
        units: [],
        stock: 0,
        min: 0,
      },
      {
        id: 'cm-26',
        sku: '1468270',
        name: 'ONT HG8245H Q2',
        category: 'Equipos ONT y equipos de red',
        type: 'serial',
        units: [],
        stock: 0,
        min: 0,
      },
    ],
    users: [
      {
        id: 'u1',
        name: 'Carlos Mendoza',
        email: 'carlos.mendoza@telmex.com',
        role: 'warehouse_manager',
        location: 'Almacén Central Cuernavaca',
        active: true,
      },
      {
        id: 'u2',
        name: 'Luis Hernández',
        email: 'luis.hernandez@telmex.com',
        role: 'installer',
        location: 'Cuernavaca Centro',
        active: true,
      },
      {
        id: 'u3',
        name: 'Ana Torres',
        email: 'ana.torres@telmex.com',
        role: 'installer',
        location: 'Temixco Sur',
        active: true,
      },
      {
        id: 'u4',
        name: 'Jorge Ramírez',
        email: 'jorge.ramirez@telmex.com',
        role: 'installer',
        location: 'Jiutepec Industrial',
        active: false,
      },
    ],
    deliveries: [
      {
        folio: 'DEL-2026-0845',
        installer: 'Luis Hernández',
        warehouse: 'Almacén Central Cuernavaca',
        items:
          'ZTEG123456729 (ONT ZTE), ZTEG123456733 (ONT ZTE), BOB-2026-084 (640 m), BOB-2026-201 (860 m)',
        status: 'Verificada',
        gps: 'Precisión: 4 m',
        spoofed: false,
        createdAt: '2026-12-23T11:18:00-06:00',
      },
      {
        folio: 'DEL-2026-0842',
        installer: 'Ana Torres',
        warehouse: 'Almacén Central Cuernavaca',
        items: 'ZTEG123456730, ZTEG123456732, ZTEG123456734, BOB-2026-230 (720 m), HWTC80210010',
        status: 'Alerta',
        gps: 'GPS simulado detectado',
        spoofed: true,
        createdAt: '2026-12-23T09:42:00-06:00',
      },
      {
        folio: 'DEL-2026-0839',
        installer: 'Luis Hernández',
        warehouse: 'Cuernavaca Norte',
        items: 'ZTEG123456731, 50× Conectores SC/APC',
        status: 'Verificada',
        gps: 'Precisión: 7 m',
        spoofed: false,
        createdAt: '2026-12-22T16:05:00-06:00',
      },
    ],
    returns: [
      {
        folio: 'RET-2026-0038',
        serial: 'BOB-2026-091',
        installer: 'Luis Hernández',
        remaining: 180,
        original: 1000,
        condition: 'Pendiente de verificación física',
      },
      {
        folio: 'RET-2026-0032',
        serial: 'BOB-2026-214',
        installer: 'Ana Torres',
        remaining: 0,
        original: 1000,
        condition: 'Pendiente de verificación física',
      },
    ],
    requests: [],
    installations: [
      {
        folio: 'OT-2026-1042',
        customer: 'María Elena Ruiz',
        address: 'Av. Morelos 214 · Cuernavaca Centro',
        status: 'Pendiente',
        serials: ['ZTEG123456729', 'BOB-2026-084'],
        completedAt: null,
      },
      {
        folio: 'OT-2026-1048',
        customer: 'Francisco Jiménez',
        address: 'Calle Nardo 18 · Temixco Sur',
        status: 'Pendiente',
        serials: ['HWTC80210010'],
        completedAt: null,
      },
      {
        folio: 'OT-2026-1017',
        customer: 'Rosa Isela Pacheco',
        address: 'Jiutepec Industrial',
        status: 'Realizada',
        serials: ['ZTEG123456735'],
        completedAt: '2026-12-22T13:35:00-06:00',
      },
    ],
    audit: [
      {
        id: 'a1',
        at: '2026-12-23T11:18:03-06:00',
        user: 'Carlos Mendoza',
        action: 'Entrega de material',
        device: 'Android · SM-A546E',
        coordinates: '18.9215, -99.2340',
        spoofed: false,
        folio: 'DEL-2026-0845',
      },
      {
        id: 'a2',
        at: '2026-12-23T09:42:19-06:00',
        user: 'Ana Torres',
        action: 'Acuse de entrega',
        device: 'Android · Pixel 8',
        coordinates: '18.8421, -99.2258',
        spoofed: true,
        folio: 'DEL-2026-0842',
      },
      {
        id: 'a3',
        at: '2026-12-22T16:05:11-06:00',
        user: 'Luis Hernández',
        action: 'Consumo de material',
        device: 'Android · SM-A546E',
        coordinates: '18.9230, -99.2310',
        spoofed: false,
        folio: 'OT-2026-1017',
      },
    ],
  };
}

const timestamp = (value) =>
  new Date(value).toLocaleString('es-MX', { dateStyle: 'short', timeStyle: 'medium' });
const roleTitle = (role) =>
  role === 'warehouse_manager'
    ? 'Encargado de almacén'
    : role === 'installer'
      ? 'Instalador'
      : 'Administrador';
const traceabilityLabel = (type) =>
  type === 'serial' ? 'Serializado' : type === 'lot' ? 'Por lote' : 'General';
const getAvailableStock = (product) =>
  product.type === 'serial'
    ? product.units.filter(
        (unit) =>
          unit.status === 'warehouse' ||
          (unit.status === 'partial' && unit.holder === 'Almacén Central Cuernavaca'),
      ).length
    : product.stock;

const meterTone = (remaining, original) => {
  const percent = original ? remaining / original : 0;
  return percent > 0.5 ? 'text-emerald-300' : percent >= 0.2 ? 'text-amber-300' : 'text-rose-300';
};
const meterBarTone = (remaining, original) => {
  const percent = original ? remaining / original : 0;
  return percent > 0.5 ? 'bg-emerald-400' : percent >= 0.2 ? 'bg-amber-400' : 'bg-rose-500';
};

function Panel({ children, className = '' }) {
  return (
    <section
      className={
        'rounded-2xl border border-slate-800 bg-slate-900/90 shadow-lg shadow-black/10 ' + className
      }
    >
      {children}
    </section>
  );
}

function Badge({ children, tone = 'slate' }) {
  const tones = {
    slate: 'bg-slate-800 text-slate-300 ring-slate-700',
    blue: 'bg-sky-400/10 text-sky-300 ring-sky-400/20',
    green: 'bg-emerald-400/10 text-emerald-300 ring-emerald-400/20',
    amber: 'bg-amber-400/10 text-amber-300 ring-amber-400/20',
    red: 'bg-rose-400/10 text-rose-300 ring-rose-400/20',
  };
  return (
    <span
      className={
        'inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ' +
        tones[tone]
      }
    >
      {children}
    </span>
  );
}

function Button({
  children,
  onClick,
  variant = 'primary',
  className = '',
  disabled = false,
  type = 'button',
}) {
  const variants = {
    primary: 'bg-sky-500 text-slate-950 hover:bg-sky-400',
    secondary: 'border border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700',
    success: 'bg-emerald-500 text-slate-950 hover:bg-emerald-400',
    danger: 'bg-rose-500/15 text-rose-300 ring-1 ring-inset ring-rose-400/25 hover:bg-rose-500/20',
    ghost: 'text-slate-300 hover:bg-slate-800',
  };
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={
        'inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-3.5 py-2 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-40 ' +
        variants[variant] +
        ' ' +
        className
      }
    >
      {children}
    </button>
  );
}

function Modal({ title, subtitle, onClose, children, size = 'max-w-2xl' }) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/80 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={
          'max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl border border-slate-700 bg-slate-900 p-5 shadow-2xl sm:rounded-3xl ' +
          size
        }
      >
        <div className="mb-5 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold text-white">{title}</h2>
            {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function PageHeading({ eyebrow, title, description, action }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-300">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-black tracking-tight text-white sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-400">{description}</p>}
      </div>
      {action}
    </div>
  );
}

function Empty({ title, detail }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center">
      <Package className="mx-auto h-8 w-8 text-slate-600" />
      <p className="mt-3 font-bold text-slate-200">{title}</p>
      <p className="mt-1 text-sm text-slate-500">{detail}</p>
    </div>
  );
}

export default function InventarioFibraTelmex() {
  const [data, setData] = useState(createInitialData);
  const [role, setRole] = useState('administrator');
  const [view, setView] = useState('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('Todas');
  const [modal, setModal] = useState(null);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [stagedScan, setStagedScan] = useState('');
  const [notice, setNotice] = useState('');

  const nav = ROLE_NAV[role];
  const currentRole = ROLE_META[role];
  const visibleProducts = useMemo(
    () =>
      data.products.filter(
        (product) =>
          (categoryFilter === 'Todas' || product.category === categoryFilter) &&
          (product.name.toLowerCase().includes(search.toLowerCase()) ||
            product.sku.toLowerCase().includes(search.toLowerCase())),
      ),
    [data.products, search, categoryFilter],
  );

  const addAudit = (entry) => {
    setData((current) => ({
      ...current,
      audit: [
        {
          id: 'a-' + Date.now(),
          at: new Date().toISOString(),
          user: currentRole.user,
          device: 'Demo · navegador actual',
          coordinates: '18.9215, -99.2340',
          spoofed: false,
          ...entry,
        },
        ...current.audit,
      ],
    }));
  };

  const switchRole = (nextRole) => {
    setRole(nextRole);
    setView(ROLE_NAV[nextRole][0].id);
    setSearch('');
    setNotice('');
  };

  const toast = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(''), 3500);
  };

  const navigate = (nextView) => {
    setView(nextView);
    setSearch('');
  };

  const openScan = () => setScannerOpen(true);
  const closeModal = () => setModal(null);

  const updateProduct = (productId, updater) => {
    setData((current) => ({
      ...current,
      products: current.products.map((product) =>
        product.id === productId ? updater(product) : product,
      ),
    }));
  };

  const activeInstallerUnits = data.products.flatMap((product) =>
    product.units
      .filter(
        (unit) =>
          (unit.status === 'assigned' ||
            unit.status === 'depleted' ||
            unit.status === 'return_pending') &&
          unit.holder === 'Luis Hernández',
      )
      .map((unit) => ({
        ...unit,
        productId: product.id,
        productName: product.name,
        productSku: product.sku,
      })),
  );

  const pendingInstallerDeliveries = data.deliveries.filter(
    (delivery) =>
      delivery.installer === currentRole.user && delivery.status === 'Pendiente de acuse',
  );
  const currentMonthDeliveries = data.deliveries.filter((delivery) => {
    const createdAt = new Date(delivery.createdAt);
    const now = new Date();
    return createdAt.getFullYear() === now.getFullYear() && createdAt.getMonth() === now.getMonth();
  });
  const categorySummary = CATEGORY_NAMES.map((category) => {
    const products = data.products.filter((product) => product.category === category);
    return {
      label: category,
      value: products.reduce((sum, product) => sum + product.stock, 0),
      percent:
        data.products.reduce((sum, product) => sum + product.stock, 0) > 0
          ? Math.round(
              (products.reduce((sum, product) => sum + product.stock, 0) /
                data.products.reduce((sum, product) => sum + product.stock, 0)) *
                100,
            )
          : 0,
    };
  }).filter((category) => category.value > 0);

  const kpis = [
    {
      key: 'products',
      label: 'Total productos',
      value: data.products.length,
      helper: 'Referencias activas · toca para ver cuáles',
      icon: Package,
      tone: 'blue',
    },
    {
      key: 'stock',
      label: 'Stock general',
      value: data.products.reduce((sum, product) => sum + product.stock, 0).toLocaleString('es-MX'),
      helper: 'Unidades y lotes · toca para desglosar',
      icon: Box,
      tone: 'green',
    },
    {
      key: 'lowStock',
      label: 'Stock bajo',
      value: data.products.filter((product) => getAvailableStock(product) <= product.min).length,
      helper: 'Productos debajo del mínimo',
      icon: AlertTriangle,
      tone: 'amber',
    },
    {
      key: 'deliveries',
      label: 'Entregas del mes',
      value: currentMonthDeliveries.length,
      helper: 'Registros disponibles en esta muestra',
      icon: Truck,
      tone: 'blue',
    },
    {
      key: 'returns',
      label: 'Pendientes de devolución',
      value: data.returns.length,
      helper: 'Revisión física requerida',
      icon: RotateCcw,
      tone: 'amber',
    },
    {
      key: 'security',
      label: 'Alertas de seguridad',
      value: data.audit.filter((entry) => entry.spoofed).length,
      helper: 'Eventos con ubicación simulada',
      icon: ShieldCheck,
      tone: 'red',
    },
  ];

  const openSeries = (product) => setModal({ type: 'series', productId: product.id });

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      <div className="flex min-h-dvh">
        <aside
          className={
            (sidebarCollapsed ? 'w-[76px]' : 'w-64') +
            ' fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-slate-800 bg-slate-950 transition-all lg:flex'
          }
        >
          <div className="flex h-[76px] items-center gap-3 border-b border-slate-800 px-4">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-cyan-400 text-slate-950">
              <span className="text-sm font-black">FT</span>
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <p className="truncate text-sm font-black tracking-wide text-white">
                  INVENTARIO FIBRA
                </p>
                <p className="text-[11px] font-semibold text-slate-500">
                  TELMEX · DEMO INTERACTIVA
                </p>
              </div>
            )}
            <button
              type="button"
              aria-label="Contraer menú"
              onClick={() => setSidebarCollapsed((value) => !value)}
              className="ml-auto rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>
          <div className="px-3 pt-5">
            {!sidebarCollapsed && (
              <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-600">
                Menú de {currentRole.label}
              </p>
            )}
            <nav className="space-y-1">
              {nav.map((item) => {
                const Icon = item.icon;
                const active = view === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    title={sidebarCollapsed ? item.label : undefined}
                    onClick={() => navigate(item.id)}
                    className={
                      'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition ' +
                      (active
                        ? 'bg-cyan-400/10 text-cyan-300 ring-1 ring-inset ring-cyan-300/15'
                        : 'text-slate-400 hover:bg-slate-900 hover:text-white')
                    }
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {!sidebarCollapsed && <span>{item.label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>
          <div className="mt-auto border-t border-slate-800 p-3">
            <button
              type="button"
              onClick={openScan}
              title={sidebarCollapsed ? 'Escanear' : undefined}
              className={
                'flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-3 py-3 text-sm font-black text-slate-950 hover:bg-emerald-400 ' +
                (sidebarCollapsed ? '' : '')
              }
            >
              <ScanLine className="h-5 w-5" />
              {!sidebarCollapsed && 'ESCANEAR'}
            </button>
            {!sidebarCollapsed && (
              <p className="mt-3 text-center text-[10px] text-slate-600">
                Lecturas simuladas · sin cambios automáticos
              </p>
            )}
          </div>
        </aside>

        <div
          className={
            (sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-64') + ' min-w-0 flex-1 transition-all'
          }
        >
          <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/95 px-3 py-3 backdrop-blur sm:px-5">
            <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-black tracking-wide text-white sm:text-base">
                  INVENTARIO FIBRA TELMEX
                </p>
                <p className="truncate text-xs text-slate-500">
                  {currentRole.description} ·{' '}
                  <span className="text-cyan-300">{currentRole.user}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="demo-role">
                  Cambiar rol de demostración
                </label>
                <select
                  id="demo-role"
                  value={role}
                  onChange={(event) => switchRole(event.target.value)}
                  className="max-w-[170px] rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs font-bold text-white sm:max-w-none sm:px-3 sm:text-sm"
                >
                  <option value="administrator">Administrador · Demo</option>
                  <option value="warehouse_manager">Encargado de almacén · Demo</option>
                  <option value="installer">Instalador · Demo</option>
                </select>
                <Button onClick={openScan} variant="success" className="hidden sm:inline-flex">
                  <ScanLine className="h-4 w-4" />
                  ESCANEAR
                </Button>
                <button
                  type="button"
                  onClick={openScan}
                  aria-label="Escanear"
                  className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-slate-950 sm:hidden"
                >
                  <ScanLine className="h-5 w-5" />
                </button>
              </div>
            </div>
          </header>

          <main className="mx-auto max-w-[1500px] px-3 pb-24 pt-5 sm:px-5 lg:px-7 lg:pb-8">
            <div className="mb-5 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-amber-200">
              <CircleAlert className="h-4 w-4 shrink-0" />
              <span>
                <strong>Prototipo interactivo:</strong> usa datos de muestra locales. Ninguna acción
                cambia el inventario real.
              </span>
            </div>
            {view === 'dashboard' && role === 'administrator' && (
              <section>
                <PageHeading
                  eyebrow="Control total"
                  title="Dashboard"
                  description="Resumen de inventario, entregas y seguridad."
                />
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
                  {kpis.map((item) => {
                    const Icon = item.icon;
                    const tone =
                      item.tone === 'red'
                        ? 'text-rose-300 bg-rose-400/10'
                        : item.tone === 'amber'
                          ? 'text-amber-300 bg-amber-400/10'
                          : item.tone === 'green'
                            ? 'text-emerald-300 bg-emerald-400/10'
                            : 'text-cyan-300 bg-cyan-400/10';
                    return (
                      <Panel key={item.key} className="p-0">
                        <button
                          type="button"
                          onClick={() => setModal({ type: 'kpi', key: item.key })}
                          aria-label={item.label + ': ' + item.value + '. Abrir desglose'}
                          className="w-full rounded-2xl p-4 text-left transition hover:bg-slate-800/60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-cyan-300"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                                {item.label}
                              </p>
                              <p className="mt-2 text-2xl font-black text-white sm:text-3xl">
                                {item.value}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500 sm:text-xs">
                                {item.helper}
                              </p>
                            </div>
                            <span className={'rounded-xl p-2 ' + tone}>
                              <Icon className="h-4 w-4 sm:h-5 sm:w-5" />
                            </span>
                          </div>
                          <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-bold text-cyan-300">
                            Ver desglose <ChevronRight className="h-3 w-3" />
                          </span>
                        </button>
                      </Panel>
                    );
                  })}
                </div>
                <div className="mt-4 grid gap-4 xl:grid-cols-2">
                  <Panel className="p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h2 className="font-extrabold text-white">Tendencia de movimientos</h2>
                        <p className="text-xs text-slate-500">
                          Gráfica ilustrativa · aún no hay histórico diario en esta muestra
                        </p>
                      </div>
                      <BarChart3 className="h-5 w-5 text-cyan-300" />
                    </div>
                    <div className="flex h-40 items-end gap-2 border-b border-l border-slate-800 px-2 pb-1">
                      {[38, 58, 44, 72, 53, 88, 63, 94, 71, 82, 56, 99].map((height, index) => (
                        <div
                          key={index}
                          className="group relative flex-1 rounded-t-md bg-gradient-to-t from-sky-700 to-cyan-300/90 opacity-80 transition hover:opacity-100"
                          style={{ height: height + '%' }}
                          title={'Semana ' + (index + 1)}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-[10px] text-slate-600">
                      <span>Nov 10</span>
                      <span>Nov 24</span>
                      <span>Dic 08</span>
                      <span>Dic 23</span>
                    </div>
                  </Panel>
                  <Panel className="p-4 sm:p-5">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <h2 className="font-extrabold text-white">Distribución por categoría</h2>
                        <p className="text-xs text-slate-500">Existencias de muestra</p>
                      </div>
                      <Package className="h-5 w-5 text-cyan-300" />
                    </div>
                    <div className="space-y-4">
                      {categorySummary.map((item, index) => {
                        const colors = [
                          'bg-cyan-400',
                          'bg-emerald-400',
                          'bg-amber-400',
                          'bg-indigo-400',
                        ];
                        return (
                          <div key={item.label}>
                            <div className="mb-1 flex justify-between text-xs">
                              <span className="text-slate-300">{item.label}</span>
                              <span className="font-mono text-slate-500">{item.value}</span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className={'h-full rounded-full ' + colors[index % colors.length]}
                                style={{ width: item.percent + '%' }}
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </Panel>
                </div>
                <Panel className="mt-4 overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-4">
                    <div>
                      <h2 className="font-extrabold text-white">Movimientos recientes</h2>
                      <p className="text-xs text-slate-500">Busca folio, material o usuario</p>
                    </div>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                      <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="Buscar movimientos"
                        className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm outline-none focus:border-cyan-400 sm:w-64"
                      />
                    </div>
                  </div>
                  <div className="divide-y divide-slate-800">
                    {data.deliveries
                      .filter((item) =>
                        (item.folio + item.installer + item.items)
                          .toLowerCase()
                          .includes(search.toLowerCase()),
                      )
                      .map((item) => (
                        <div
                          key={item.folio}
                          className="flex flex-wrap items-center justify-between gap-3 p-4"
                        >
                          <div className="min-w-0">
                            <p className="font-mono text-sm font-bold text-cyan-300">
                              {item.folio}
                            </p>
                            <p className="mt-1 text-sm text-slate-300">
                              {item.installer} · {item.items}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {timestamp(item.createdAt)}
                            </p>
                          </div>
                          <Badge tone={item.spoofed ? 'red' : 'green'}>
                            {item.spoofed ? 'Alerta GPS' : item.status}
                          </Badge>
                        </div>
                      ))}
                    {data.deliveries.length === 0 && (
                      <Empty title="Sin movimientos" detail="No hay resultados que coincidan." />
                    )}
                  </div>
                </Panel>
              </section>
            )}

            {view === 'catalog' && (
              <section>
                <PageHeading
                  eyebrow={
                    role === 'warehouse_manager' ? 'Inventario físico' : 'Productos y trazabilidad'
                  }
                  title="Catálogo e inventario"
                  description="Busca productos, consulta unidades serializadas e imprime etiquetas internas."
                  action={
                    role === 'administrator' ? (
                      <Button onClick={() => setModal({ type: 'newProduct' })}>
                        <Plus className="h-4 w-4" />
                        Nuevo producto
                      </Button>
                    ) : null
                  }
                />
                <div className="mb-4 flex flex-col gap-2 sm:flex-row">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Buscar por SKU o nombre"
                      className="w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-cyan-400"
                    />
                  </div>
                  <label className="flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-3">
                    <Filter className="h-4 w-4 text-slate-500" />
                    <select
                      value={categoryFilter}
                      onChange={(event) => setCategoryFilter(event.target.value)}
                      className="bg-transparent py-2.5 text-sm text-slate-200 outline-none"
                    >
                      <option>Todas</option>
                      {CATEGORY_NAMES.map((category) => (
                        <option key={category}>{category}</option>
                      ))}
                    </select>
                  </label>
                </div>
                <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                  {visibleProducts.map((product) => {
                    const serialCount = product.units.length;
                    const availableCount = getAvailableStock(product);
                    const low = availableCount <= product.min;
                    const totalMeters = product.units
                      .filter((unit) => unit.originalMeters)
                      .reduce((sum, unit) => sum + unit.remainingMeters, 0);
                    const originalMeters = product.units
                      .filter((unit) => unit.originalMeters)
                      .reduce((sum, unit) => sum + unit.originalMeters, 0);
                    return (
                      <Panel key={product.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-mono text-xs font-bold text-cyan-300">
                              {product.sku}
                            </p>
                            <h2 className="mt-1 font-bold leading-snug text-white">
                              {product.name}
                            </h2>
                            <p className="mt-1 text-xs text-slate-500">{product.category}</p>
                          </div>
                          <Badge
                            tone={
                              product.type === 'serial'
                                ? 'blue'
                                : product.type === 'lot'
                                  ? 'amber'
                                  : 'slate'
                            }
                          >
                            {traceabilityLabel(product.type)}
                          </Badge>
                        </div>
                        <div className="mt-4 flex items-end justify-between gap-3">
                          <div>
                            <p className="text-xs text-slate-500">
                              {product.type === 'serial' ? 'Unidades trazadas' : 'Stock disponible'}
                            </p>
                            <p
                              className={
                                'mt-1 text-2xl font-black ' + (low ? 'text-rose-300' : 'text-white')
                              }
                            >
                              {product.stock}
                              {product.id === 'coil' ? ' bobinas' : ''}
                            </p>
                            {product.type === 'serial' && (
                              <p className="mt-1 text-xs text-slate-500">
                                {availableCount} disponibles en almacén
                              </p>
                            )}
                          </div>
                          {low && <Badge tone="red">Stock crítico</Badge>}
                        </div>
                        {product.id === 'coil' && (
                          <div className="mt-3">
                            <div className="mb-1 flex justify-between text-xs">
                              <span className="text-slate-500">Metros restantes</span>
                              <span className="font-mono text-emerald-300">
                                {totalMeters.toLocaleString('es-MX')} /{' '}
                                {originalMeters.toLocaleString('es-MX')} m
                              </span>
                            </div>
                            <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className="h-full rounded-full bg-emerald-400"
                                style={{
                                  width:
                                    (originalMeters ? (totalMeters / originalMeters) * 100 : 0) +
                                    '%',
                                }}
                              />
                            </div>
                          </div>
                        )}
                        <div className="mt-4 flex flex-wrap gap-2">
                          {product.type === 'serial' && (
                            <Button variant="secondary" onClick={() => openSeries(product)}>
                              <FileSearch className="h-4 w-4" />
                              Ver {serialCount} series
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            onClick={() => setModal({ type: 'label', productId: product.id })}
                          >
                            <QrCode className="h-4 w-4" />
                            Etiqueta QR
                          </Button>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
                {visibleProducts.length === 0 && (
                  <Empty title="No hay productos" detail="Prueba otra búsqueda o categoría." />
                )}
              </section>
            )}

            {view === 'deliveries' && role !== 'installer' && (
              <section>
                <PageHeading
                  eyebrow="Trazabilidad"
                  title={
                    role === 'administrator'
                      ? 'Entregas y verificación GPS'
                      : 'Entregas y devoluciones'
                  }
                  description={
                    role === 'administrator'
                      ? 'Folios, responsables, materiales y estado de ubicación.'
                      : 'Verifica físicamente las bobinas que regresan antes de actualizar su estado.'
                  }
                />
                {role === 'administrator' ? (
                  <Panel className="divide-y divide-slate-800 overflow-hidden">
                    {data.deliveries.map((item) => (
                      <article key={item.folio} className="p-4 sm:p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="font-mono font-black text-cyan-300">{item.folio}</p>
                            <p className="mt-1 font-bold text-white">{item.installer}</p>
                            <p className="text-sm text-slate-400">{item.warehouse}</p>
                          </div>
                          <Badge tone={item.spoofed ? 'red' : 'green'}>{item.status}</Badge>
                        </div>
                        <p className="mt-3 text-sm text-slate-300">{item.items}</p>
                        <div
                          className={
                            'mt-3 flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-semibold ' +
                            (item.spoofed
                              ? 'bg-rose-400/10 text-rose-300'
                              : 'bg-emerald-400/10 text-emerald-300')
                          }
                        >
                          <MapPin className="h-4 w-4" />
                          {item.gps}
                        </div>
                        <p className="mt-2 text-xs text-slate-600">{timestamp(item.createdAt)}</p>
                      </article>
                    ))}
                  </Panel>
                ) : (
                  <Panel className="divide-y divide-slate-800 overflow-hidden">
                    {data.returns.map((item) => (
                      <article key={item.folio} className="p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <p className="font-mono font-bold text-cyan-300">{item.serial}</p>
                            <p className="text-sm text-slate-400">
                              {item.installer} · {item.folio}
                            </p>
                          </div>
                          <Badge tone="amber">{item.condition}</Badge>
                        </div>
                        <div className="mt-3 flex items-center justify-between text-sm">
                          <span className="text-slate-500">Saldo en sistema</span>
                          <span
                            className={
                              'font-mono font-bold ' + meterTone(item.remaining, item.original)
                            }
                          >
                            {item.remaining} / {item.original} m
                          </span>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className={
                              'h-full rounded-full ' + meterBarTone(item.remaining, item.original)
                            }
                            style={{ width: (item.remaining / item.original) * 100 + '%' }}
                          />
                        </div>
                        <Button
                          className="mt-4 w-full"
                          onClick={() => setModal({ type: 'verifyReturn', folio: item.folio })}
                        >
                          <BadgeCheck className="h-4 w-4" />
                          Verificar / registrar devolución
                        </Button>
                      </article>
                    ))}
                    {data.returns.length === 0 && (
                      <div className="p-5">
                        <Empty title="Sin devoluciones pendientes" detail="Todo está revisado." />
                      </div>
                    )}
                  </Panel>
                )}
              </section>
            )}

            {view === 'users' && role === 'administrator' && (
              <section>
                <PageHeading
                  eyebrow="Acceso y permisos"
                  title="Usuarios y roles"
                  description="Da de alta encargados de almacén e instaladores, o cambia su acceso."
                  action={
                    <Button onClick={() => setModal({ type: 'newUser' })}>
                      <Plus className="h-4 w-4" />
                      Nuevo usuario
                    </Button>
                  }
                />
                <div className="grid gap-3 md:grid-cols-2">
                  {data.users.map((user) => (
                    <Panel key={user.id} className="p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="font-bold text-white">{user.name}</p>
                          <p className="truncate text-sm text-slate-400">{user.email}</p>
                          <p className="mt-1 text-xs text-slate-600">{user.location}</p>
                        </div>
                        <Badge tone={user.active ? 'green' : 'red'}>
                          {user.active ? 'Activo' : 'Desactivado'}
                        </Badge>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800 pt-3">
                        <span className="text-sm text-cyan-300">{roleTitle(user.role)}</span>
                        <Button
                          variant={user.active ? 'danger' : 'success'}
                          onClick={() => {
                            setData((current) => ({
                              ...current,
                              users: current.users.map((item) =>
                                item.id === user.id ? { ...item, active: !item.active } : item,
                              ),
                            }));
                            addAudit({
                              action: user.active ? 'Cuenta desactivada' : 'Cuenta activada',
                              folio: user.email,
                            });
                            toast(
                              user.active
                                ? 'Usuario desactivado en el prototipo.'
                                : 'Usuario activado en el prototipo.',
                            );
                          }}
                        >
                          {user.active ? 'Desactivar' : 'Activar'}
                        </Button>
                      </div>
                    </Panel>
                  ))}
                </div>
              </section>
            )}

            {view === 'audit' && role === 'administrator' && (
              <section>
                <PageHeading
                  eyebrow="Solo lectura"
                  title="Auditoría y seguridad"
                  description="Eventos de muestra con hora, actor, dispositivo y señal GPS."
                />
                <Panel className="divide-y divide-slate-800 overflow-hidden">
                  {data.audit.map((item) => (
                    <article key={item.id} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-bold text-white">{item.action}</p>
                          <p className="mt-1 text-sm text-cyan-300">
                            {item.user} · {item.folio}
                          </p>
                        </div>
                        <Badge tone={item.spoofed ? 'red' : 'green'}>
                          {item.spoofed ? 'Spoofing detectado' : 'Sin alerta'}
                        </Badge>
                      </div>
                      <div className="mt-3 grid gap-2 text-xs text-slate-400 sm:grid-cols-3">
                        <p className="flex items-center gap-2">
                          <Clock3 className="h-4 w-4 text-slate-500" />
                          {timestamp(item.at)}
                        </p>
                        <p className="flex items-center gap-2">
                          <UserRound className="h-4 w-4 text-slate-500" />
                          {item.device}
                        </p>
                        <p className="flex items-center gap-2">
                          <MapPin className="h-4 w-4 text-slate-500" />
                          {item.coordinates}
                        </p>
                      </div>
                    </article>
                  ))}
                </Panel>
              </section>
            )}

            {view === 'warehouse' && role === 'warehouse_manager' && (
              <section>
                <PageHeading
                  eyebrow="Operación rápida"
                  title="Almacén"
                  description="Recibe materiales, entrega series exactas y verifica devoluciones."
                />
                <div className="grid gap-3 md:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'receive' })}
                    className="group rounded-2xl border border-emerald-500/20 bg-gradient-to-br from-emerald-500/10 to-slate-900 p-5 text-left transition hover:border-emerald-400/40"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-emerald-400/15 text-emerald-300">
                      <ArrowDownToLine className="h-6 w-6" />
                    </span>
                    <h2 className="mt-4 text-lg font-black text-white">Recibir en almacén</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Entrada continua por serie, escáner o captura manual.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-emerald-300">
                      Abrir captura <ChevronRight className="h-4 w-4" />
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setModal({ type: 'deliver' })}
                    className="group rounded-2xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/10 to-slate-900 p-5 text-left transition hover:border-cyan-400/40"
                  >
                    <span className="grid h-12 w-12 place-items-center rounded-2xl bg-cyan-400/15 text-cyan-300">
                      <ArrowUpFromLine className="h-6 w-6" />
                    </span>
                    <h2 className="mt-4 text-lg font-black text-white">Entregar a instalador</h2>
                    <p className="mt-1 text-sm text-slate-400">
                      Selecciona cada serie exacta que sale del almacén.
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold text-cyan-300">
                      Preparar entrega <ChevronRight className="h-4 w-4" />
                    </span>
                  </button>
                </div>
                <div className="mt-4 grid gap-4 xl:grid-cols-2">
                  <Panel className="p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-extrabold text-white">Stock crítico</h2>
                      <AlertTriangle className="h-5 w-5 text-amber-300" />
                    </div>
                    {data.products
                      .filter((product) => getAvailableStock(product) <= product.min)
                      .map((product) => (
                        <div
                          key={product.id}
                          className="flex items-center justify-between border-t border-slate-800 py-3"
                        >
                          <div>
                            <p className="text-sm font-bold text-white">{product.name}</p>
                            <p className="text-xs text-slate-500">{product.sku}</p>
                          </div>
                          <Badge tone="red">{getAvailableStock(product)} disponibles</Badge>
                        </div>
                      ))}
                  </Panel>
                  <Panel className="p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h2 className="font-extrabold text-white">Devoluciones por revisar</h2>
                      <RotateCcw className="h-5 w-5 text-amber-300" />
                    </div>
                    {data.returns.slice(0, 3).map((item) => (
                      <div
                        key={item.folio}
                        className="flex items-center justify-between gap-3 border-t border-slate-800 py-3"
                      >
                        <div>
                          <p className="font-mono text-sm font-bold text-cyan-300">{item.serial}</p>
                          <p className="text-xs text-slate-500">
                            {item.installer} · {item.folio}
                          </p>
                        </div>
                        <Badge tone="amber">Revisión</Badge>
                      </div>
                    ))}
                    <Button
                      variant="secondary"
                      className="mt-2 w-full"
                      onClick={() => navigate('deliveries')}
                    >
                      Abrir devoluciones
                    </Button>
                  </Panel>
                </div>
                <Panel className="mt-4 p-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="font-extrabold text-white">Solicitudes de instaladores</h2>
                      <p className="mt-1 text-xs text-slate-500">
                        Vincula el surtido con la solicitud y genera su folio de entrega.
                      </p>
                    </div>
                    <Badge tone="amber">
                      {data.requests.filter((item) => item.status === 'Pendiente').length}{' '}
                      pendientes
                    </Badge>
                  </div>
                  {data.requests.length === 0 ? (
                    <Empty
                      title="No hay solicitudes pendientes"
                      detail="Las solicitudes que envíen los instaladores aparecerán aquí."
                    />
                  ) : (
                    <div className="space-y-2">
                      {data.requests.map((item) => (
                        <article
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-white">{item.product}</p>
                            <p className="mt-1 text-xs text-slate-400">
                              {item.installer} · {item.folio} · {item.quantity} solicitado(s)
                            </p>
                            <p className="mt-1 text-xs text-slate-500">{item.reason}</p>
                            {item.deliveryFolio && (
                              <p className="mt-1 font-mono text-xs text-cyan-300">
                                Entrega {item.deliveryFolio}
                              </p>
                            )}
                          </div>
                          {item.status === 'Pendiente' ? (
                            <Button
                              onClick={() => setModal({ type: 'deliver', requestId: item.id })}
                            >
                              <Truck className="h-4 w-4" />
                              Preparar entrega
                            </Button>
                          ) : (
                            <Badge tone="green">{item.status}</Badge>
                          )}
                        </article>
                      ))}
                    </div>
                  )}
                </Panel>
                <Panel className="mt-4 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-extrabold text-white">Alta rápida de producto</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        El almacén puede capturar una solicitud; el administrador valida productos
                        nuevos.
                      </p>
                    </div>
                    <Button variant="secondary" onClick={openScan}>
                      <ScanLine className="h-4 w-4" />
                      Escanear código
                    </Button>
                  </div>
                </Panel>
              </section>
            )}

            {view === 'myMaterial' && role === 'installer' && (
              <section>
                <PageHeading
                  eyebrow="Vista móvil de campo"
                  title="Mi material asignado"
                  description="Series exactas y metros disponibles para tus órdenes."
                />
                {pendingInstallerDeliveries.length > 0 && (
                  <Panel className="mb-4 border-amber-500/20 p-4">
                    <div className="mb-3 flex items-center gap-2">
                      <Truck className="h-5 w-5 text-amber-300" />
                      <div>
                        <h2 className="font-bold text-white">Entregas por recibir</h2>
                        <p className="text-xs text-slate-500">
                          Revisa folio y material antes de confirmar el acuse.
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {pendingInstallerDeliveries.map((delivery) => (
                        <article
                          key={delivery.folio}
                          className="rounded-xl border border-slate-800 bg-slate-950 p-3"
                        >
                          <p className="font-mono text-sm font-bold text-cyan-300">
                            {delivery.folio}
                          </p>
                          <p className="mt-1 text-xs text-slate-400">{delivery.items}</p>
                          <p className="mt-1 text-[11px] text-amber-200">
                            Confirma solo si recibiste físicamente las series listadas.
                          </p>
                          <Button
                            className="mt-3 w-full sm:w-auto"
                            onClick={() => {
                              setData((current) => ({
                                ...current,
                                deliveries: current.deliveries.map((item) =>
                                  item.folio === delivery.folio
                                    ? {
                                        ...item,
                                        status: 'Recibida',
                                        gps: 'No capturado en esta demo',
                                      }
                                    : item,
                                ),
                              }));
                              addAudit({
                                action: 'Acuse de entrega',
                                folio: delivery.folio,
                                serials: delivery.items
                                  .split(',')
                                  .map((item) => item.trim().split(' ')[0]),
                                coordinates: 'Sin captura · demo',
                              });
                              toast('Acuse guardado en la muestra; ubicación real no capturada.');
                            }}
                          >
                            <BadgeCheck className="h-4 w-4" />
                            Confirmar recepción
                          </Button>
                        </article>
                      ))}
                    </div>
                  </Panel>
                )}
                <div className="space-y-3">
                  {activeInstallerUnits.map((unit) => {
                    const coil = unit.originalMeters;
                    const percent = coil ? Math.round((unit.remainingMeters / coil) * 100) : 0;
                    return (
                      <Panel key={unit.id} className="p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="font-mono text-sm font-black text-cyan-300">
                              {unit.serial}
                            </p>
                            <h2 className="mt-1 font-bold text-white">{unit.productName}</h2>
                            <p className="mt-1 text-xs text-slate-500">
                              {unit.productSku} · {unit.folio}
                            </p>
                          </div>
                          <Badge
                            tone={
                              unit.status === 'depleted'
                                ? 'red'
                                : unit.status === 'return_pending'
                                  ? 'amber'
                                  : 'blue'
                            }
                          >
                            {STATUS_LABEL[unit.status]}
                          </Badge>
                        </div>
                        {coil && (
                          <div className="mt-4">
                            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                              <span className="text-slate-500">Metros restantes</span>
                              <span
                                className={
                                  'font-mono font-bold ' + meterTone(unit.remainingMeters, coil)
                                }
                              >
                                {unit.remainingMeters} m / {coil.toLocaleString('es-MX')} m (
                                {percent}%)
                              </span>
                            </div>
                            <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                              <div
                                className={
                                  'h-full rounded-full ' + meterBarTone(unit.remainingMeters, coil)
                                }
                                style={{ width: percent + '%' }}
                              />
                            </div>
                            <div className="mt-3 flex flex-wrap gap-2">
                              <Button
                                disabled={
                                  unit.remainingMeters <= 0 || unit.status === 'return_pending'
                                }
                                onClick={() => setModal({ type: 'consume', unitId: unit.id })}
                              >
                                <ScissorsIcon />
                                Reportar consumo / Metros
                              </Button>
                              <Button
                                variant="secondary"
                                disabled={unit.status === 'return_pending'}
                                onClick={() => setModal({ type: 'returnCoil', unitId: unit.id })}
                              >
                                <RotateCcw className="h-4 w-4" />
                                Solicitar devolución
                              </Button>
                            </div>
                          </div>
                        )}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                          <span className="text-xs text-slate-500">
                            Toca la serie para ver su hoja de vida
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setModal({ type: 'life', productId: unit.productId, unitId: unit.id })
                            }
                            className="text-xs font-bold text-cyan-300 underline underline-offset-2"
                          >
                            Ver hoja de vida
                          </button>
                        </div>
                      </Panel>
                    );
                  })}
                </div>
                {activeInstallerUnits.length === 0 && (
                  <Empty
                    title="No hay material asignado"
                    detail="Cuando almacén te entregue materiales, aparecerán aquí."
                  />
                )}
              </section>
            )}

            {view === 'installations' && role === 'installer' && (
              <section>
                <PageHeading
                  eyebrow="Órdenes de trabajo"
                  title="Instalaciones"
                  description="Completa la orden y confirma qué material se utilizó."
                />
                <div className="space-y-3">
                  {data.installations.map((item) => (
                    <Panel key={item.folio} className="p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="font-mono font-black text-cyan-300">{item.folio}</p>
                          <h2 className="mt-1 font-bold text-white">{item.customer}</h2>
                          <p className="text-sm text-slate-400">{item.address}</p>
                        </div>
                        <Badge tone={item.status === 'Realizada' ? 'green' : 'amber'}>
                          {item.status}
                        </Badge>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.serials.map((serial) => (
                          <button
                            type="button"
                            key={serial}
                            onClick={() => {
                              const product = data.products.find((entry) =>
                                entry.units.some((unit) => unit.serial === serial),
                              );
                              const unit =
                                product && product.units.find((entry) => entry.serial === serial);
                              if (product && unit)
                                setModal({ type: 'life', productId: product.id, unitId: unit.id });
                            }}
                            className="rounded-lg bg-slate-950 px-2.5 py-1.5 font-mono text-xs text-cyan-300"
                          >
                            {serial}
                          </button>
                        ))}
                      </div>
                      {item.status === 'Pendiente' ? (
                        <Button
                          className="mt-4 w-full sm:w-auto"
                          onClick={() => setModal({ type: 'completeInstall', folio: item.folio })}
                        >
                          <Check className="h-4 w-4" />
                          Marcar instalación completada
                        </Button>
                      ) : (
                        <p className="mt-3 text-xs text-slate-500">
                          Completada {timestamp(item.completedAt)}
                        </p>
                      )}
                    </Panel>
                  ))}
                </div>
              </section>
            )}

            {view === 'request' && role === 'installer' && (
              <RequestMaterial
                data={data}
                setData={setData}
                toast={toast}
                user={currentRole.user}
              />
            )}
          </main>

          <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
            <div
              className="mx-auto grid max-w-2xl"
              style={{ gridTemplateColumns: 'repeat(' + nav.length + ', minmax(0, 1fr))' }}
            >
              {nav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={
                      'flex min-w-0 flex-col items-center gap-1 px-1 py-2 text-[10px] font-bold ' +
                      (view === item.id ? 'text-cyan-300' : 'text-slate-500')
                    }
                  >
                    <Icon className="h-5 w-5" />
                    <span className="max-w-full truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      {modal?.type === 'kpi' && (
        <KpiDetailModal
          metric={kpis.find((item) => item.key === modal.key)}
          data={data}
          onClose={closeModal}
        />
      )}
      {scannerOpen && (
        <ScannerModal
          onClose={() => setScannerOpen(false)}
          onStage={(value) => {
            setStagedScan(value);
            setScannerOpen(false);
            toast('Lectura preparada. Confirma la operación para modificar la muestra.');
          }}
        />
      )}
      {modal?.type === 'series' && (
        <SeriesModal
          product={data.products.find((item) => item.id === modal.productId)}
          onClose={closeModal}
          onLife={(unitId) => setModal({ type: 'life', productId: modal.productId, unitId })}
        />
      )}
      {modal?.type === 'life' && (
        <LifeModal
          product={data.products.find((item) => item.id === modal.productId)}
          unitId={modal.unitId}
          data={data}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'label' && (
        <LabelModal
          product={data.products.find((item) => item.id === modal.productId)}
          onClose={closeModal}
        />
      )}
      {modal?.type === 'newUser' && (
        <NewUserModal
          onClose={closeModal}
          onSave={(user) => {
            if (
              data.users.some(
                (existing) => existing.email.toLowerCase() === user.email.trim().toLowerCase(),
              )
            ) {
              toast('Ese correo ya está registrado en esta muestra.');
              return;
            }
            setData((current) => ({
              ...current,
              users: [
                ...current.users,
                { id: 'u-' + Date.now(), active: true, location: 'Por asignar', ...user },
              ],
            }));
            addAudit({ action: 'Usuario agregado', folio: user.email });
            closeModal();
            toast('Usuario agregado en el prototipo.');
          }}
        />
      )}
      {modal?.type === 'newProduct' && (
        <NewProductModal
          stagedScan={stagedScan}
          onClearScan={() => setStagedScan('')}
          onClose={closeModal}
          onSave={(product) => {
            if (
              data.products.some(
                (existing) => existing.sku.toLowerCase() === product.sku.trim().toLowerCase(),
              )
            ) {
              toast('Ese SKU ya existe en esta muestra.');
              return;
            }
            setData((current) => ({
              ...current,
              products: [...current.products, { id: 'p-' + Date.now(), units: [], ...product }],
            }));
            addAudit({ action: 'Producto agregado', folio: product.sku });
            closeModal();
            toast('Producto agregado al catálogo de muestra.');
          }}
        />
      )}
      {modal?.type === 'receive' && (
        <ReceiveModal
          data={data}
          stagedScan={stagedScan}
          onClearScan={() => setStagedScan('')}
          onClose={closeModal}
          onReceive={(productId, serials, quantity) => {
            const product = data.products.find((item) => item.id === productId);
            if (!product) return;
            if (product.type === 'serial') {
              updateProduct(productId, (current) => ({
                ...current,
                stock: current.stock + serials.length,
                units: [
                  ...current.units,
                  ...serials.map((serial, index) => ({
                    id: 'new-' + Date.now() + '-' + index,
                    serial,
                    status: 'warehouse',
                    holder: '',
                    folio: '',
                    receivedBy: 'Carlos Mendoza',
                    receivedAt: new Date().toISOString(),
                    originalMeters: current.id === 'coil' ? current.originalMeters : null,
                    remainingMeters: current.id === 'coil' ? current.originalMeters : null,
                    gps: 'Pendiente',
                  })),
                ],
              }));
            } else {
              updateProduct(productId, (current) => ({
                ...current,
                stock: current.stock + quantity,
              }));
            }
            addAudit({
              action: 'Entrada registrada',
              folio: product.sku,
              serials: product.type === 'serial' ? serials : undefined,
            });
            closeModal();
            toast('Entrada confirmada en la muestra.');
          }}
        />
      )}
      {modal?.type === 'deliver' && (
        <DeliverModal
          data={data}
          request={data.requests.find((item) => item.id === modal.requestId)}
          request={data.requests.find((item) => item.id === modal.requestId)}
          onClose={closeModal}
          onDeliver={(installer, productId, selectedUnits, quantity, requestId) => {
            const product = data.products.find((item) => item.id === productId);
            if (!product) return;
            const folio = 'DEL-2026-' + String(8500 + data.deliveries.length).padStart(4, '0');
            const serials =
              product.type === 'serial'
                ? selectedUnits
                    .map((id) => product.units.find((unit) => unit.id === id)?.serial)
                    .filter(Boolean)
                : [];
            if (product.type === 'serial') {
              updateProduct(productId, (current) => ({
                ...current,
                units: current.units.map((unit) =>
                  selectedUnits.includes(unit.id)
                    ? { ...unit, status: 'assigned', holder: installer, folio }
                    : unit,
                ),
              }));
            } else {
              updateProduct(productId, (current) => ({
                ...current,
                stock: Math.max(0, current.stock - quantity),
              }));
            }
            setData((current) => ({
              ...current,
              deliveries: [
                {
                  folio,
                  installer,
                  warehouse: 'Almacén Central Cuernavaca',
                  items:
                    product.type === 'serial'
                      ? serials.join(', ')
                      : quantity + ' × ' + product.name,
                  status: 'Pendiente de acuse',
                  gps: 'Pendiente de ubicación',
                  spoofed: false,
                  createdAt: new Date().toISOString(),
                },
                ...current.deliveries,
              ],
              requests: current.requests.map((item) => {
                if (item.id !== requestId) return item;
                const delivered = product.type === 'serial' ? selectedUnits.length : quantity;
                const remaining = Math.max(0, item.quantity - delivered);
                return {
                  ...item,
                  quantity: remaining,
                  fulfilledQuantity: (item.fulfilledQuantity || 0) + delivered,
                  status: remaining === 0 ? 'Atendida' : 'Pendiente',
                  deliveryFolio: folio,
                };
              }),
            }));
            addAudit({
              action: 'Entrega de material',
              folio,
              serials,
            });
            closeModal();
            toast('Entrega confirmada en la muestra.');
          }}
        />
      )}
      {modal?.type === 'consume' && (
        <ConsumeModal
          unit={activeInstallerUnits.find((item) => item.id === modal.unitId)}
          onClose={closeModal}
          onSave={(unitId, amount, folio) => {
            const product = data.products.find((item) =>
              item.units.some((unit) => unit.id === unitId),
            );
            if (!product) return;
            updateProduct(product.id, (current) => ({
              ...current,
              units: current.units.map((unit) =>
                unit.id === unitId
                  ? {
                      ...unit,
                      remainingMeters: Math.max(0, unit.remainingMeters - amount),
                      status: unit.remainingMeters - amount <= 0 ? 'depleted' : unit.status,
                      folio,
                    }
                  : unit,
              ),
            }));
            addAudit({
              action: 'Consumo de metros',
              folio,
              serial: product.units.find((unit) => unit.id === unitId)?.serial,
              meters: amount,
            });
            closeModal();
            toast('Consumo descontado en la muestra.');
          }}
        />
      )}
      {modal?.type === 'returnCoil' && (
        <ReturnCoilModal
          unit={activeInstallerUnits.find((item) => item.id === modal.unitId)}
          onClose={closeModal}
          onSave={(unit, condition) => {
            const folio = 'RET-2026-' + String(40 + data.returns.length).padStart(4, '0');
            setData((current) => ({
              ...current,
              returns: [
                {
                  folio,
                  serial: unit.serial,
                  installer: 'Luis Hernández',
                  remaining: unit.remainingMeters,
                  original: unit.originalMeters,
                  condition,
                },
                ...current.returns,
              ],
            }));
            const product = data.products.find((item) =>
              item.units.some((entry) => entry.id === unit.id),
            );
            if (product)
              updateProduct(product.id, (current) => ({
                ...current,
                units: current.units.map((entry) =>
                  entry.id === unit.id ? { ...entry, status: 'return_pending', folio } : entry,
                ),
              }));
            addAudit({
              action: 'Solicitud de devolución',
              folio,
              serial: unit.serial,
              metersRemaining: unit.remainingMeters,
              condition,
            });
            closeModal();
            toast('Solicitud enviada; almacén debe verificar físicamente.');
          }}
        />
      )}
      {modal?.type === 'verifyReturn' && (
        <VerifyReturnModal
          data={data}
          folio={modal.folio}
          onClose={closeModal}
          onVerify={(returnItem) => {
            const product = data.products.find((entry) =>
              entry.units.some((unit) => unit.serial === returnItem.serial),
            );
            if (product)
              updateProduct(product.id, (current) => ({
                ...current,
                units: current.units.map((unit) =>
                  unit.serial === returnItem.serial
                    ? {
                        ...unit,
                        status: returnItem.remaining > 0 ? 'partial' : 'depleted',
                        holder: 'Almacén Central Cuernavaca',
                        folio: returnItem.folio,
                      }
                    : unit,
                ),
              }));
            setData((current) => ({
              ...current,
              returns: current.returns.filter((item) => item.folio !== returnItem.folio),
            }));
            addAudit({
              action: 'Devolución verificada',
              folio: returnItem.folio,
              serial: returnItem.serial,
              metersRemaining: returnItem.remaining,
            });
            closeModal();
            toast('Devolución verificada en la muestra.');
          }}
        />
      )}
      {modal?.type === 'completeInstall' && (
        <CompleteInstallModal
          key={modal.folio}
          data={data}
          folio={modal.folio}
          onClose={closeModal}
          onComplete={(folio, selectedSerials) => {
            setData((current) => ({
              ...current,
              installations: current.installations.map((item) =>
                item.folio === folio
                  ? { ...item, status: 'Realizada', completedAt: new Date().toISOString() }
                  : item,
              ),
            }));
            setData((current) => ({
              ...current,
              products: current.products.map((product) => ({
                ...product,
                units: product.units.map((unit) =>
                  selectedSerials.includes(unit.serial) && !unit.originalMeters
                    ? { ...unit, status: 'installed', folio, holder: 'Luis Hernández' }
                    : unit,
                ),
              })),
            }));
            addAudit({ action: 'Instalación completada', folio, serials: selectedSerials });
            closeModal();
            toast('Instalación marcada como realizada.');
          }}
        />
      )}
      {notice && (
        <div
          role="status"
          className="fixed bottom-20 left-1/2 z-[90] -translate-x-1/2 rounded-xl border border-emerald-500/30 bg-slate-900 px-4 py-3 text-sm font-semibold text-emerald-200 shadow-2xl lg:bottom-6"
        >
          {notice}
        </div>
      )}
    </div>
  );
}

function KpiDetailModal({ metric, data, onClose }) {
  if (!metric) return null;
  const now = new Date();
  const inCurrentMonth = (entry) => {
    const date = new Date(entry.createdAt);
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  };
  const products = data.products;
  let rows = [];
  const note =
    'Datos locales de muestra. En producción el desglose debe consultarse desde el inventario real.';

  if (metric.key === 'products') {
    rows = products.map((product) => ({
      title: product.name,
      detail: product.sku + ' · ' + product.category + ' · ' + traceabilityLabel(product.type),
      value:
        product.type === 'serial'
          ? getAvailableStock(product) + ' en almacén / ' + product.stock + ' trazadas'
          : product.stock.toLocaleString('es-MX') + ' disponibles',
      tone: getAvailableStock(product) <= product.min ? 'red' : 'blue',
    }));
  } else if (metric.key === 'stock') {
    rows = products.map((product) => {
      const counts = product.units.reduce((totals, unit) => {
        totals[unit.status] = (totals[unit.status] || 0) + 1;
        return totals;
      }, {});
      const breakdown =
        product.type === 'serial'
          ? [
              (counts.warehouse || 0) + ' en almacén',
              (counts.assigned || 0) + ' asignadas',
              (counts.installed || 0) + ' instaladas',
              (counts.damaged || 0) + ' dañadas',
              (counts.partial || 0) + ' parciales',
              (counts.depleted || 0) + ' agotadas',
            ]
              .filter((part) => !part.startsWith('0 '))
              .join(' · ')
          : traceabilityLabel(product.type) + ' · mínimo ' + product.min;
      return {
        title: product.name,
        detail:
          product.sku +
          ' · ' +
          getAvailableStock(product) +
          ' disponibles en almacén · ' +
          breakdown,
        value: product.stock.toLocaleString('es-MX') + ' totales',
        tone: getAvailableStock(product) <= product.min ? 'red' : 'blue',
      };
    });
  } else if (metric.key === 'lowStock') {
    rows = products
      .filter((product) => getAvailableStock(product) <= product.min)
      .map((product) => ({
        title: product.name,
        detail:
          product.sku +
          ' · mínimo ' +
          product.min +
          ' · faltan ' +
          Math.max(0, product.min - getAvailableStock(product)) +
          ' para el mínimo',
        value: getAvailableStock(product).toLocaleString('es-MX') + ' disponibles',
        tone: 'red',
      }));
  } else if (metric.key === 'deliveries') {
    rows = data.deliveries.filter(inCurrentMonth).map((delivery) => ({
      title: delivery.folio + ' · ' + delivery.installer,
      detail: delivery.items + ' · ' + timestamp(delivery.createdAt),
      value: delivery.spoofed ? 'Alerta GPS' : delivery.status,
      tone: delivery.spoofed ? 'red' : 'green',
    }));
  } else if (metric.key === 'returns') {
    rows = data.returns.map((item) => ({
      title: item.serial + ' · ' + item.folio,
      detail:
        item.installer +
        ' · ' +
        item.remaining +
        ' m / ' +
        item.original +
        ' m · ' +
        item.condition,
      value: 'Verificación pendiente',
      tone: 'amber',
    }));
  } else if (metric.key === 'security') {
    rows = data.audit
      .filter((event) => event.spoofed)
      .map((event) => ({
        title: event.action + ' · ' + event.folio,
        detail:
          event.user +
          ' · ' +
          event.device +
          ' · ' +
          event.coordinates +
          ' · ' +
          timestamp(event.at),
        value: 'GPS simulado',
        tone: 'red',
      }));
  }

  return (
    <Modal
      title={metric.label}
      subtitle={metric.value + ' · desglose de la muestra'}
      onClose={onClose}
    >
      <p className="mb-3 text-xs text-slate-500">{note}</p>
      {rows.length === 0 ? (
        <Empty
          title="Sin registros para mostrar"
          detail="No hay elementos con este estado en la muestra actual."
        />
      ) : (
        <div className="max-h-[60dvh] space-y-2 overflow-y-auto">
          {rows.map((row) => (
            <article
              key={row.title}
              className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3"
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-bold text-white">{row.title}</h3>
                <p className="mt-1 break-words text-xs text-slate-400">{row.detail}</p>
              </div>
              <Badge tone={row.tone}>{row.value}</Badge>
            </article>
          ))}
        </div>
      )}
      {metric.key === 'deliveries' && rows.length < Number(metric.value) && (
        <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-xs text-amber-200">
          Solo se cuentan los folios existentes en esta demo; no se inventan movimientos históricos.
        </p>
      )}
    </Modal>
  );
}

function ScissorsIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <circle cx="6" cy="6" r="3" />
      <circle cx="6" cy="18" r="3" />
      <path d="m8.2 8.2 12.3 12.3M8.2 15.8 19 5" />
    </svg>
  );
}

function SeriesModal({ product, onClose, onLife }) {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('Todas');
  if (!product) return null;
  const filtered = product.units.filter(
    (unit) =>
      (unit.serial.toLowerCase().includes(search.toLowerCase()) ||
        unit.holder.toLowerCase().includes(search.toLowerCase()) ||
        unit.folio.toLowerCase().includes(search.toLowerCase())) &&
      (status === 'Todas' || STATUS_LABEL[unit.status] === status),
  );
  return (
    <Modal
      title={'Series de ' + product.name}
      subtitle={
        filtered.length + ' de ' + product.units.length + ' unidades · historial individual'
      }
      onClose={onClose}
    >
      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar serie, folio o responsable"
            className="w-full rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm"
          />
        </div>
        <select
          value={status}
          onChange={(event) => setStatus(event.target.value)}
          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm"
        >
          <option>Todas</option>
          {Object.values(STATUS_LABEL).map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
      </div>
      <div className="max-h-[55dvh] space-y-2 overflow-y-auto">
        {filtered.map((unit) => (
          <button
            type="button"
            key={unit.id}
            onClick={() => onLife(unit.id)}
            className="flex w-full flex-col gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3 text-left hover:border-cyan-500/40"
          >
            <div className="flex w-full items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-mono text-sm font-bold text-cyan-300">{unit.serial}</p>
                <p className="mt-1 truncate text-xs text-slate-500">
                  {unit.holder || 'Sin asignar'}
                  {unit.folio ? ' · ' + unit.folio : ''}
                  {unit.remainingMeters != null
                    ? ' · ' + unit.remainingMeters + ' m restantes'
                    : ''}
                </p>
              </div>
              <Badge
                tone={
                  unit.status === 'warehouse'
                    ? 'green'
                    : unit.status === 'damaged'
                      ? 'red'
                      : unit.status === 'partial' || unit.status === 'return_pending'
                        ? 'amber'
                        : unit.status === 'depleted'
                          ? 'red'
                          : 'blue'
                }
              >
                {STATUS_LABEL[unit.status]}
              </Badge>
            </div>
            {unit.originalMeters != null && (
              <div className="w-full">
                <div className="mb-1 flex justify-between text-[11px]">
                  <span className="text-slate-500">Metros restantes</span>
                  <span
                    className={
                      'font-mono font-bold ' + meterTone(unit.remainingMeters, unit.originalMeters)
                    }
                  >
                    {unit.remainingMeters} / {unit.originalMeters} m
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={
                      'h-full rounded-full ' +
                      meterBarTone(unit.remainingMeters, unit.originalMeters)
                    }
                    style={{
                      width:
                        Math.max(
                          0,
                          Math.min(100, (unit.remainingMeters / unit.originalMeters) * 100),
                        ) + '%',
                    }}
                  />
                </div>
              </div>
            )}
          </button>
        ))}
      </div>
      {filtered.length === 0 && (
        <Empty title="Sin coincidencias" detail="Cambia el texto o el estado." />
      )}
    </Modal>
  );
}

function LifeModal({ product, unitId, data, onClose }) {
  const unit = product?.units.find((item) => item.id === unitId);
  if (!unit) return null;
  const relatedDeliveries = data.deliveries.filter((delivery) =>
    delivery.items.split(',').some((item) => item.trim().startsWith(unit.serial)),
  );
  const relatedAudit = data.audit.filter(
    (event) => event.serial === unit.serial || event.serials?.includes(unit.serial),
  );
  const relatedInstallations = data.installations.filter(
    (installation) =>
      installation.status === 'Realizada' && installation.serials.includes(unit.serial),
  );
  const events = [
    {
      at: unit.receivedAt || '2026-12-18T10:24:00-06:00',
      title: 'Ingreso en almacén',
      detail: 'Recibió ' + (unit.receivedBy || 'Carlos Mendoza'),
      icon: ArrowDownToLine,
      tone: 'text-emerald-300',
    },
    ...relatedDeliveries.map((delivery) => ({
      at: delivery.createdAt,
      title: 'Entrega a instalador',
      detail:
        delivery.folio +
        ' · ' +
        delivery.installer +
        ' · ' +
        delivery.warehouse +
        ' · ' +
        delivery.gps,
      icon: Truck,
      tone: delivery.spoofed ? 'text-rose-300' : 'text-cyan-300',
    })),
    ...relatedAudit.map((event) => ({
      at: event.at,
      title: event.action,
      detail: [
        event.folio,
        event.user,
        event.meters ? event.meters + ' m consumidos' : '',
        event.metersRemaining != null ? event.metersRemaining + ' m verificados' : '',
        event.condition || '',
        event.device || '',
        event.coordinates || '',
      ]
        .filter(Boolean)
        .join(' · '),
      icon: event.action.toLowerCase().includes('consumo')
        ? Activity
        : event.action.toLowerCase().includes('devolución')
          ? RotateCcw
          : Check,
      tone: event.spoofed ? 'text-rose-300' : 'text-emerald-300',
    })),
    ...relatedInstallations.map((installation) => ({
      at: installation.completedAt || new Date().toISOString(),
      title: 'Instalación completada',
      detail: installation.folio + ' · ' + installation.customer,
      icon: BadgeCheck,
      tone: 'text-emerald-300',
    })),
    ...(unit.status === 'installed' &&
    unit.folio &&
    !relatedInstallations.some((installation) => installation.folio === unit.folio)
      ? [
          {
            at: unit.receivedAt || '2026-12-23T11:18:00-06:00',
            title: 'Instalación registrada',
            detail: unit.folio + ' · ' + (unit.holder || 'Responsable registrado'),
            icon: BadgeCheck,
            tone: 'text-emerald-300',
          },
        ]
      : []),
    ...(unit.gps?.includes('simulado')
      ? [
          {
            at: relatedDeliveries[0]?.createdAt || unit.receivedAt,
            title: 'Alerta de ubicación',
            detail: unit.gps,
            icon: MapPin,
            tone: 'text-rose-300',
          },
        ]
      : []),
  ].sort((first, second) => new Date(first.at) - new Date(second.at));
  return (
    <Modal title="Hoja de vida" subtitle={unit.serial + ' · ' + product.name} onClose={onClose}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <Badge tone="blue">{STATUS_LABEL[unit.status]}</Badge>
        <span className="rounded-full bg-slate-950 px-3 py-1 text-xs font-mono text-slate-400">
          SELLO · TELMEX-TRACE-{unit.serial.slice(-6)}
        </span>
      </div>
      {unit.remainingMeters != null && (
        <Panel className="mb-4 p-3">
          <p className="text-xs text-slate-500">Metros restantes</p>
          <p
            className={
              'mt-1 font-mono text-xl font-black ' +
              meterTone(unit.remainingMeters, unit.originalMeters)
            }
          >
            {unit.remainingMeters} / {unit.originalMeters} m
          </p>
        </Panel>
      )}
      <div className="space-y-0">
        {events.map((event, index) => {
          const Icon = event.icon;
          return (
            <div key={event.title} className="relative flex gap-3 pb-5 last:pb-0">
              <div className="relative flex w-8 justify-center">
                <span
                  className={
                    'z-10 grid h-8 w-8 place-items-center rounded-full bg-slate-800 ' + event.tone
                  }
                >
                  <Icon className="h-4 w-4" />
                </span>
                {index < events.length - 1 && (
                  <span className="absolute top-8 h-full w-px bg-slate-700" />
                )}
              </div>
              <div className="min-w-0 pt-1">
                <p className="font-bold text-white">{event.title}</p>
                <p className="mt-1 text-sm text-slate-400">{event.detail}</p>
                <p className="mt-1 text-xs text-slate-600">{timestamp(event.at)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

function LabelModal({ product, onClose }) {
  if (!product) return null;
  return (
    <Modal
      title="Etiqueta QR interna"
      subtitle="El QR identifica el SKU; escanearlo no cambia existencias."
      onClose={onClose}
      size="max-w-md"
    >
      <div className="rounded-2xl border border-slate-700 bg-white p-5 text-center text-slate-950">
        <p className="text-xs font-black tracking-[0.2em]">INVENTARIO FIBRA TELMEX</p>
        <div className="mx-auto my-4 inline-block rounded-xl bg-white p-2">
          <QRCodeSVG value={'TELMEX-INV:' + product.sku} size={180} level="M" />
        </div>
        <p className="font-mono text-lg font-black">{product.sku}</p>
        <p className="mt-1 text-sm">{product.name}</p>
        <p className="mt-3 text-[10px] text-slate-500">
          Etiqueta interna · Confirma toda operación en la aplicación
        </p>
      </div>
      <Button onClick={() => window.print()} className="mt-4 w-full">
        <Printer className="h-4 w-4" />
        Imprimir etiqueta
      </Button>
      <style>
        {
          '@media print { body * { visibility: hidden !important; } [role="dialog"], [role="dialog"] * { visibility: visible !important; } [role="dialog"] { position: absolute !important; inset: 0 !important; max-height: none !important; } }'
        }
      </style>
    </Modal>
  );
}

function ScannerModal({ onClose, onStage }) {
  const [value, setValue] = useState('');
  const [read, setRead] = useState('');
  const simulate = (item) => {
    setValue(item);
    setRead(item);
  };
  return (
    <Modal
      title="Escáner QR / código de barras"
      subtitle="La lectura queda preparada; no modifica el stock automáticamente."
      onClose={onClose}
    >
      <div className="relative overflow-hidden rounded-2xl border border-emerald-400/40 bg-black p-4">
        <div className="relative grid h-48 place-items-center rounded-xl border border-emerald-500/25 bg-[radial-gradient(ellipse_at_center,rgba(16,185,129,.12),transparent_70%)]">
          <QrCode className="h-14 w-14 text-emerald-300/70" />
          <div className="absolute left-4 right-4 top-1/2 h-0.5 animate-pulse bg-emerald-300 shadow-[0_0_14px_4px_rgba(52,211,153,.55)]" />
          <span className="absolute bottom-3 rounded-full bg-slate-950/80 px-3 py-1 text-[10px] font-bold uppercase tracking-widest text-emerald-300">
            Visor de cámara demo
          </span>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {['QR', 'EAN-13', 'Code 128', 'Code 39', 'Data Matrix'].map((item) => (
          <Badge key={item} tone="green">
            {item}
          </Badge>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => simulate('ZTEG123456729')}>
          <Package className="h-4 w-4" />
          Simular ONT
        </Button>
        <Button variant="secondary" onClick={() => simulate('BOB-2026-084')}>
          <Box className="h-4 w-4" />
          Simular bobina
        </Button>
      </div>
      <label className="mt-4 block text-xs font-bold uppercase tracking-wider text-slate-500">
        Entrada manual
      </label>
      <input
        value={value}
        onChange={(event) => {
          setValue(event.target.value);
          setRead('');
        }}
        placeholder="Escanea o pega un código"
        className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 font-mono text-sm outline-none focus:border-emerald-400"
      />
      {read && (
        <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-emerald-300">
          <Check className="h-4 w-4" />
          Lectura detectada: {read}
        </p>
      )}
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button variant="success" disabled={!value.trim()} onClick={() => onStage(value.trim())}>
          Preparar lectura
        </Button>
      </div>
    </Modal>
  );
}

function NewUserModal({ onClose, onSave }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');
  const [role, setRole] = useState('installer');
  return (
    <Modal
      title="Nuevo usuario"
      subtitle="Alta de muestra para probar permisos por rol."
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ name, email, role, location });
        }}
        className="space-y-3"
      >
        <label className="block text-sm text-slate-300">
          Nombre
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
        <label className="block text-sm text-slate-300">
          Correo
          <input
            required
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
        <label className="block text-sm text-slate-300">
          Zona o almacén asignado
          <input
            required
            value={location}
            onChange={(event) => setLocation(event.target.value)}
            placeholder="Cuernavaca Centro"
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
        <label className="block text-sm text-slate-300">
          Rol
          <select
            value={role}
            onChange={(event) => setRole(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          >
            <option value="warehouse_manager">Encargado de almacén</option>
            <option value="installer">Instalador</option>
          </select>
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Agregar
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function NewProductModal({ stagedScan, onClearScan, onClose, onSave }) {
  const [sku, setSku] = useState(stagedScan || '');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('ONT');
  const [type, setType] = useState('serial');
  const [stock, setStock] = useState('0');
  const [minimum, setMinimum] = useState('5');
  return (
    <Modal
      title="Alta manual de producto"
      subtitle="El nuevo SKU queda en la muestra; requiere validación antes de alta real."
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave({
            sku,
            name,
            category,
            type,
            stock: type === 'serial' ? 0 : Number(stock),
            min: Number(minimum),
          });
          if (stagedScan) onClearScan();
        }}
        className="grid gap-3 sm:grid-cols-2"
      >
        <label className="text-sm text-slate-300">
          SKU
          <input
            required
            value={sku}
            onChange={(event) => setSku(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono"
          />
        </label>
        <label className="text-sm text-slate-300">
          Nombre
          <input
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
        <label className="text-sm text-slate-300">
          Categoría
          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          >
            {CATEGORY_NAMES.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Trazabilidad
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          >
            <option value="serial">Serializado</option>
            <option value="lot">Por lote</option>
            <option value="general">General</option>
          </select>
        </label>
        {type === 'serial' ? (
          <p className="rounded-xl border border-cyan-500/15 bg-cyan-500/5 p-3 text-xs text-cyan-200">
            Los productos serializados inician en 0. Registra cada serie desde “Recibir en almacén”.
          </p>
        ) : (
          <label className="text-sm text-slate-300">
            Stock inicial
            <input
              type="number"
              min="0"
              value={stock}
              onChange={(event) => setStock(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
            />
          </label>
        )}
        <label className="text-sm text-slate-300">
          Punto de reposición
          <input
            type="number"
            min="0"
            value={minimum}
            onChange={(event) => setMinimum(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2 sm:col-span-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit">
            <Plus className="h-4 w-4" />
            Agregar producto
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function ReceiveModal({ data, stagedScan, onClearScan, onClose, onReceive }) {
  const serialProducts = data.products.filter((item) => item.type === 'serial');
  const [productId, setProductId] = useState(serialProducts[0]?.id || data.products[0]?.id);
  const [serialText, setSerialText] = useState(stagedScan || '');
  const [quantity, setQuantity] = useState('1');
  const product = data.products.find((item) => item.id === productId);
  const lines = serialText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  const localDuplicates = lines.filter((line, index) => lines.indexOf(line) !== index);
  const existing = lines.filter((line) =>
    product?.units.some((unit) => unit.serial.toLowerCase() === line.toLowerCase()),
  );
  const valid =
    product?.type !== 'serial' ||
    (lines.length > 0 && localDuplicates.length === 0 && existing.length === 0);
  const appendSample = (serial) =>
    setSerialText((current) => (current.trim() ? current.trimEnd() + '\n' + serial : serial));
  return (
    <Modal
      title="Recibir en almacén"
      subtitle="Captura continua · revisar duplicados antes de confirmar."
      onClose={onClose}
    >
      <label className="block text-sm text-slate-300">
        Producto
        <select
          value={productId}
          onChange={(event) => setProductId(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
        >
          {data.products.map((item) => (
            <option key={item.id} value={item.id}>
              {item.sku} · {item.name}
            </option>
          ))}
        </select>
      </label>
      {product?.type === 'serial' ? (
        <>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => appendSample('ZTEG123456739')}>
              <ScanLine className="h-4 w-4" />
              Simular ONT
            </Button>
            <Button variant="secondary" onClick={() => appendSample('BOB-2026-231')}>
              <ScanLine className="h-4 w-4" />
              Simular bobina
            </Button>
            {stagedScan && (
              <Button
                variant="ghost"
                onClick={() => {
                  appendSample(stagedScan);
                  onClearScan();
                }}
              >
                <Plus className="h-4 w-4" />
                Añadir lectura {stagedScan}
              </Button>
            )}
          </div>
          <label className="mt-4 block text-sm text-slate-300">
            Series · una por renglón
            <textarea
              rows="7"
              value={serialText}
              onChange={(event) => setSerialText(event.target.value)}
              placeholder={'ZTEG123456739\nZTEG123456740'}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-3 font-mono text-sm outline-none focus:border-cyan-400"
            />
          </label>
          <p className="mt-2 text-xs text-slate-500">{lines.length} series capturadas</p>
          {localDuplicates.length > 0 && (
            <p className="mt-2 flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-sm font-semibold text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              Duplicadas en la captura: {Array.from(new Set(localDuplicates)).join(', ')}
            </p>
          )}
          {existing.length > 0 && (
            <p className="mt-2 flex items-center gap-2 rounded-xl bg-rose-500/10 p-3 text-sm font-semibold text-rose-300">
              <AlertTriangle className="h-4 w-4" />
              Ya existen en inventario: {Array.from(new Set(existing)).join(', ')}
            </p>
          )}
          {!localDuplicates.length && !existing.length && lines.length > 0 && (
            <p className="mt-2 flex items-center gap-2 text-sm text-emerald-300">
              <Check className="h-4 w-4" />
              Sin duplicados detectados en la muestra.
            </p>
          )}
        </>
      ) : (
        <label className="mt-4 block text-sm text-slate-300">
          Cantidad de entrada
          <input
            type="number"
            min="1"
            value={quantity}
            onChange={(event) => setQuantity(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button disabled={!valid} onClick={() => onReceive(productId, lines, Number(quantity))}>
          <Check className="h-4 w-4" />
          Confirmar ingreso
        </Button>
      </div>
    </Modal>
  );
}

function DeliverModal({ data, request, onClose, onDeliver }) {
  const installers = ['Luis Hernández', 'Ana Torres', 'Jorge Ramírez'];
  const requestedProduct = data.products.find((item) => item.sku === request?.sku);
  const [installer, setInstaller] = useState(request?.installer || installers[0]);
  const [productId, setProductId] = useState(requestedProduct?.id || data.products[0].id);
  const [selectedUnits, setSelectedUnits] = useState([]);
  const [quantity, setQuantity] = useState(String(request?.quantity || 1));
  const product = data.products.find((item) => item.id === productId);
  const available =
    product?.units.filter(
      (unit) =>
        unit.status === 'warehouse' ||
        (unit.status === 'partial' && unit.holder === 'Almacén Central Cuernavaca'),
    ) || [];
  return (
    <Modal
      title="Entregar a instalador"
      subtitle="Selecciona materiales y confirma la salida del almacén."
      onClose={onClose}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm text-slate-300">
          Instalador
          <select
            value={installer}
            onChange={(event) => setInstaller(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          >
            {installers.map((name) => (
              <option key={name}>{name}</option>
            ))}
          </select>
        </label>
        <label className="text-sm text-slate-300">
          Producto
          <select
            value={productId}
            onChange={(event) => {
              setProductId(event.target.value);
              setSelectedUnits([]);
            }}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          >
            {data.products.map((item) => (
              <option key={item.id} value={item.id}>
                {item.sku} · {item.name}
              </option>
            ))}
          </select>
        </label>
      </div>
      {product?.type === 'serial' ? (
        <div className="mt-4">
          <p className="mb-2 text-xs text-slate-500">
            {selectedUnits.length} serie(s) seleccionadas · solo unidades disponibles
            {request ? ' · solicitud pendiente: ' + request.quantity : ''}
          </p>
          <div className="max-h-56 space-y-2 overflow-y-auto">
            {available.map((unit) => (
              <label
                key={unit.id}
                className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 px-3"
              >
                <input
                  type="checkbox"
                  checked={selectedUnits.includes(unit.id)}
                  onChange={(event) =>
                    setSelectedUnits((current) =>
                      event.target.checked
                        ? [...current, unit.id]
                        : current.filter((id) => id !== unit.id),
                    )
                  }
                  className="h-5 w-5 accent-cyan-400"
                />
                <span className="font-mono text-sm text-cyan-300">{unit.serial}</span>
                {unit.remainingMeters != null && (
                  <span className="ml-auto text-xs text-slate-500">{unit.remainingMeters} m</span>
                )}
              </label>
            ))}
          </div>
          {available.length === 0 && (
            <Empty title="Sin series disponibles" detail="Selecciona otro producto." />
          )}
        </div>
      ) : (
        <label className="mt-4 block text-sm text-slate-300">
          Cantidad
          <input
            type="number"
            min="1"
            max={product?.stock}
            value={quantity}
            readOnly={Boolean(request)}
            onChange={(event) => setQuantity(event.target.value)}
            className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
          />
        </label>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          disabled={
            product?.type === 'serial'
              ? selectedUnits.length === 0 || (request && selectedUnits.length > request.quantity)
              : Number(quantity) < 1 || Number(quantity) > (product?.stock || 0)
          }
          onClick={() =>
            onDeliver(installer, productId, selectedUnits, Number(quantity), request?.id)
          }
        >
          <Truck className="h-4 w-4" />
          Confirmar entrega
        </Button>
      </div>
    </Modal>
  );
}

function ConsumeModal({ unit, onClose, onSave }) {
  const [folio, setFolio] = useState('');
  const [meters, setMeters] = useState('');
  if (!unit) return null;
  const amount = Number(meters);
  const valid =
    folio.trim().length > 0 &&
    Number.isFinite(amount) &&
    amount > 0 &&
    amount <= unit.remainingMeters;
  return (
    <Modal
      title="Reportar consumo / Metros"
      subtitle={unit.serial + ' · saldo disponible ' + unit.remainingMeters + ' m'}
      onClose={onClose}
    >
      <label className="block text-sm text-slate-300">
        Folio de instalación
        <input
          value={folio}
          onChange={(event) => setFolio(event.target.value)}
          placeholder="OT-2026-1042"
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono"
        />
      </label>
      <label className="mt-3 block text-sm text-slate-300">
        Metros usados
        <input
          type="number"
          min="0.1"
          max={unit.remainingMeters}
          step="0.1"
          value={meters}
          onChange={(event) => setMeters(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono"
        />
      </label>
      {amount > unit.remainingMeters && (
        <p className="mt-2 text-sm font-bold text-rose-300">
          No puede exceder los {unit.remainingMeters} m disponibles.
        </p>
      )}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button disabled={!valid} onClick={() => onSave(unit.id, amount, folio.trim())}>
          <Check className="h-4 w-4" />
          Confirmar consumo
        </Button>
      </div>
    </Modal>
  );
}

function ReturnCoilModal({ unit, onClose, onSave }) {
  const [condition, setCondition] = useState('Empezada / Parcial');
  if (!unit) return null;
  return (
    <Modal
      title="Solicitar devolución de bobina"
      subtitle={unit.serial + ' · almacén debe verificar físicamente el saldo.'}
      onClose={onClose}
    >
      <div className="rounded-xl bg-slate-950 p-3">
        <p className="text-xs text-slate-500">Metros restantes declarados</p>
        <p
          className={
            'mt-1 font-mono text-xl font-black ' +
            meterTone(unit.remainingMeters, unit.originalMeters)
          }
        >
          {unit.remainingMeters} / {unit.originalMeters} m
        </p>
      </div>
      <label className="mt-4 block text-sm text-slate-300">
        Estado propuesto
        <select
          value={condition}
          onChange={(event) => setCondition(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
        >
          <option>Empezada / Parcial</option>
          <option>Agotada (0 m)</option>
        </select>
      </label>
      <p className="mt-3 text-xs text-amber-300">
        La bobina no cambia de estado hasta que almacén registre la verificación física.
      </p>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button onClick={() => onSave(unit, condition)}>
          <RotateCcw className="h-4 w-4" />
          Enviar a revisión
        </Button>
      </div>
    </Modal>
  );
}

function VerifyReturnModal({ data, folio, onClose, onVerify }) {
  const item = data.returns.find((entry) => entry.folio === folio);
  const [checked, setChecked] = useState(false);
  const [meters, setMeters] = useState(String(item?.remaining ?? 0));
  if (!item) return null;
  const verifiedMeters = Number(meters);
  const validMeters =
    Number.isFinite(verifiedMeters) && verifiedMeters >= 0 && verifiedMeters <= item.original;
  return (
    <Modal
      title="Verificar devolución"
      subtitle={item.serial + ' · ' + item.installer}
      onClose={onClose}
    >
      <p className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-200">
        Confirma el estado después de revisar físicamente la bobina.
      </p>
      <div className="mt-4 rounded-xl bg-slate-950 p-4">
        <p className="font-mono font-bold text-cyan-300">{item.folio}</p>
        <p className="mt-2 font-bold text-white">
          {item.remaining} m / {item.original} m
        </p>
      </div>
      <label className="mt-4 block text-sm text-slate-300">
        Metros medidos físicamente
        <input
          type="number"
          min="0"
          max={item.original}
          step="0.1"
          value={meters}
          onChange={(event) => setMeters(event.target.value)}
          className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono"
        />
      </label>
      {!validMeters && (
        <p className="mt-2 text-xs font-semibold text-rose-300">
          El saldo debe estar entre 0 y {item.original} metros.
        </p>
      )}
      <label className="mt-4 flex items-start gap-3 text-sm text-slate-300">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => setChecked(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-emerald-400"
        />
        <span>Verifiqué físicamente la bobina y confirmo los metros medidos.</span>
      </label>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button
          disabled={!checked || !validMeters}
          onClick={() => onVerify({ ...item, remaining: verifiedMeters })}
        >
          <BadgeCheck className="h-4 w-4" />
          Registrar devolución
        </Button>
      </div>
    </Modal>
  );
}

function CompleteInstallModal({ data, folio, onClose, onComplete }) {
  const order = data.installations.find((item) => item.folio === folio);
  const equipmentSerials =
    order?.serials.filter((serial) => {
      const product = data.products.find((item) =>
        item.units.some((unit) => unit.serial === serial),
      );
      return !product?.units.find((unit) => unit.serial === serial)?.originalMeters;
    }) || [];
  const [selected, setSelected] = useState(equipmentSerials);
  if (!order) return null;
  return (
    <Modal
      title="Completar instalación"
      subtitle={folio + ' · ' + order.customer}
      onClose={onClose}
    >
      <p className="mb-3 text-sm text-slate-400">
        Marca los equipos instalados. Las bobinas son consumibles: registra sus metros en “Mi
        material”; no se marcarán como instaladas.
      </p>
      <div className="space-y-2">
        {equipmentSerials.map((serial) => (
          <label
            key={serial}
            className="flex min-h-11 items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 px-3"
          >
            <input
              type="checkbox"
              checked={selected.includes(serial)}
              onChange={(event) =>
                setSelected((current) =>
                  event.target.checked
                    ? [...current, serial]
                    : current.filter((item) => item !== serial),
                )
              }
              className="h-5 w-5 accent-cyan-400"
            />
            <span className="font-mono text-sm text-cyan-300">{serial}</span>
          </label>
        ))}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>
          Cancelar
        </Button>
        <Button onClick={() => onComplete(folio, selected)}>
          <Check className="h-4 w-4" />
          Confirmar instalación
        </Button>
      </div>
    </Modal>
  );
}

function RequestMaterial({ data, setData, toast, user }) {
  const [productId, setProductId] = useState(data.products[0].id);
  const [quantity, setQuantity] = useState('1');
  const [folio, setFolio] = useState('');
  const [reason, setReason] = useState('');
  const [done, setDone] = useState(false);
  const submit = (event) => {
    event.preventDefault();
    if (!folio.trim() || !reason.trim()) return;
    const product = data.products.find((item) => item.id === productId);
    setData((current) => ({
      ...current,
      requests: [
        {
          id: 'req-' + Date.now(),
          product: product?.name || '',
          sku: product?.sku || '',
          quantity: Number(quantity),
          folio: folio.trim(),
          reason: reason.trim(),
          installer: user,
          status: 'Pendiente',
        },
        ...current.requests,
      ],
    }));
    setDone(true);
    toast('Solicitud enviada en la muestra.');
  };
  return (
    <section>
      <PageHeading
        eyebrow="Abastecimiento de campo"
        title="Solicitar material"
        description="Envía una solicitud a almacén vinculada a una orden de trabajo."
      />
      <Panel className="p-4 sm:p-5">
        <form onSubmit={submit} className="space-y-3">
          <label className="block text-sm text-slate-300">
            Material
            <select
              value={productId}
              onChange={(event) => setProductId(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
            >
              {data.products.map((item) => (
                <option value={item.id} key={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm text-slate-300">
            Cantidad
            <input
              type="number"
              min="1"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Folio de cliente
            <input
              required
              value={folio}
              onChange={(event) => setFolio(event.target.value)}
              placeholder="OT-2026-1042"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 font-mono"
            />
          </label>
          <label className="block text-sm text-slate-300">
            Motivo
            <input
              required
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Material adicional para instalación"
              className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5"
            />
          </label>
          <Button type="submit" className="w-full sm:w-auto">
            <ArrowDownToLine className="h-4 w-4" />
            Enviar solicitud
          </Button>
        </form>
      </Panel>
      {done && (
        <Panel className="mt-4 border-emerald-500/20 p-4">
          <p className="flex items-center gap-2 font-bold text-emerald-300">
            <Check className="h-4 w-4" />
            Solicitud enviada
          </p>
          <p className="mt-1 text-sm text-slate-400">Almacén la verá como pendiente.</p>
        </Panel>
      )}
      {data.requests.length > 0 && (
        <div className="mt-4 space-y-2">
          {data.requests.map((item) => (
            <Panel key={item.id} className="flex items-center justify-between gap-3 p-4">
              <div>
                <p className="font-bold text-white">{item.product}</p>
                <p className="text-xs text-slate-500">
                  {item.folio} · {item.quantity} · {item.reason}
                </p>
              </div>
              <Badge tone="amber">{item.status}</Badge>
            </Panel>
          ))}
        </div>
      )}
    </section>
  );
}
