/**
 * Iconos SVG en linea (sin dependencias externas).
 * Se usan con el componente <Icono nombre="carrito" />.
 */

const TRAZOS = {
  buscar: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="M20 20l-3.6-3.6" />
    </>
  ),
  carrito: (
    <>
      <path d="M6 6h15l-1.6 9.2a2 2 0 0 1-2 1.8H9.1a2 2 0 0 1-2-1.7L5.6 4.8A1 1 0 0 0 4.6 4H3" />
      <circle cx="9.5" cy="20" r="1.4" />
      <circle cx="17.5" cy="20" r="1.4" />
    </>
  ),
  usuario: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M4.5 20c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6" />
    </>
  ),
  ubicacion: (
    <>
      <path d="M12 21s7-5.6 7-11a7 7 0 1 0-14 0c0 5.4 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.6" />
    </>
  ),
  estrella: (
    <path d="M12 3.6l2.6 5.3 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8L3.5 9.7l5.9-.8z" />
  ),
  menu: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  ),
  cerrar: (
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </>
  ),
  'chevron-derecha': <path d="M9 5l7 7-7 7" />,
  'chevron-izquierda': <path d="M15 5l-7 7 7 7" />,
  'chevron-abajo': <path d="M5 9l7 7 7-7" />,
  reloj: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </>
  ),
  telefono: (
    <path d="M6.5 3.5h3l1.5 4-2 1.4a12 12 0 0 0 6.1 6.1l1.4-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z" />
  ),
  correo: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.4" />
      <path d="M4 7l8 5.6L20 7" />
    </>
  ),
  filtro: (
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
      <circle cx="9" cy="7" r="1.8" />
      <circle cx="15" cy="12" r="1.8" />
      <circle cx="8" cy="17" r="1.8" />
    </>
  ),
  corazon: (
    <path d="M12 20s-7-4.3-7-9.2A4.3 4.3 0 0 1 12 8.1a4.3 4.3 0 0 1 7 2.7C19 15.7 12 20 12 20z" />
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  mas: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  menos: <path d="M5 12h14" />,
  basura: (
    <>
      <path d="M4 7h16" />
      <path d="M9 7V4.8h6V7" />
      <path d="M6 7l1 12.2A1.6 1.6 0 0 0 8.6 20.7h6.8A1.6 1.6 0 0 0 17 19.2L18 7" />
    </>
  ),
  editar: (
    <>
      <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
      <path d="M14.5 5.5l3 3" />
    </>
  ),
  salir: (
    <>
      <path d="M15 4h3.5A1.5 1.5 0 0 1 20 5.5v13A1.5 1.5 0 0 1 18.5 20H15" />
      <path d="M10 8l-4 4 4 4" />
      <path d="M6 12h9" />
    </>
  ),
  campana: (
    <>
      <path d="M7 9.5a5 5 0 0 1 10 0c0 4 1.5 5.5 1.5 5.5h-13S7 13.5 7 9.5z" />
      <path d="M10.4 18.5a2 2 0 0 0 3.2 0" />
    </>
  ),
  torta: (
    <>
      <path d="M4 20h16v-6.4a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2z" />
      <path d="M5.5 11.6c1.3-1 2.6-1 4-.2 1.3.9 2.7.9 4 0 1.4-.9 2.7-.9 4 .2" />
      <path d="M12 5.5v2" />
      <circle cx="12" cy="4" r="1.2" />
    </>
  ),
  comparar: (
    <>
      <path d="M4 20V9" />
      <path d="M10 20V4" />
      <path d="M16 20v-7" />
      <path d="M3 20h18" />
    </>
  ),
  imagen: (
    <>
      <rect x="3" y="4.5" width="18" height="15" rx="2.4" />
      <circle cx="8.5" cy="10" r="1.6" />
      <path d="M4 17l4.6-4.4 3.2 3 3-2.6L20 18" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4.5 19.5l1.2-4A7.6 7.6 0 1 1 8.6 18z" />
      <path d="M9 9.6c0 2.3 2.1 4.4 4.4 4.4.6 0 1.1-.5 1.1-1l-1.3-.8-1 .7c-.7-.3-1.3-1-1.6-1.7l.7-1-.8-1.3c-.5 0-1 .5-1 1.1z" />
    </>
  ),
  calendario: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="2.4" />
      <path d="M3.5 9.5h17" />
      <path d="M8 3.5v3" />
      <path d="M16 3.5v3" />
    </>
  ),
  paquete: (
    <>
      <path d="M12 3l8 4.2v9.6L12 21l-8-4.2V7.2z" />
      <path d="M4 7.2l8 4.3 8-4.3" />
      <path d="M12 11.5V21" />
    </>
  ),
  tendencia: (
    <>
      <path d="M4 16.5l5-5 3.5 3.5L20 8" />
      <path d="M15 8h5v5" />
    </>
  ),
  'ubicacion-usuario': (
    <>
      <circle cx="12" cy="12" r="3.2" />
      <path d="M12 2.5v3.3" />
      <path d="M12 18.2v3.3" />
      <path d="M2.5 12h3.3" />
      <path d="M18.2 12h3.3" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5" />
      <path d="M12 8.2h.01" />
    </>
  ),
  alerta: (
    <>
      <path d="M12 4l8.5 15H3.5z" />
      <path d="M12 10v4" />
      <path d="M12 17h.01" />
    </>
  ),
  'flecha-derecha': (
    <>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </>
  ),
  facebook: (
    <path d="M14 8.5h2.5V5.5H14c-2 0-3.2 1.3-3.2 3.3v1.7H8.5v3h2.3V21h3v-7.5h2.4l.5-3h-2.9V9.2c0-.5.3-.7.7-.7z" />
  ),
  instagram: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="4.6" />
      <circle cx="12" cy="12" r="3.6" />
      <circle cx="16.8" cy="7.2" r="0.9" />
    </>
  ),
  pastel: (
    <>
      <path d="M5 20h14v-5.5a1.8 1.8 0 0 0-1.8-1.8H6.8A1.8 1.8 0 0 0 5 14.5z" />
      <path d="M5 15c1.2-1 2.4-1 3.6-.2 1.2.8 2.4.8 3.6 0 1.2-.8 2.4-.8 3.6.2" />
      <path d="M12 6.5V9" />
      <circle cx="12" cy="5" r="1.1" />
    </>
  ),
  'panel': (
    <>
      <rect x="4" y="4" width="7" height="7" rx="1.6" />
      <rect x="13" y="4" width="7" height="7" rx="1.6" />
      <rect x="4" y="13" width="7" height="7" rx="1.6" />
      <rect x="13" y="13" width="7" height="7" rx="1.6" />
    </>
  ),
  'lista': (
    <>
      <path d="M8 6h12" />
      <path d="M8 12h12" />
      <path d="M8 18h12" />
      <path d="M4 6h.01" />
      <path d="M4 12h.01" />
      <path d="M4 18h.01" />
    </>
  ),
  'etiqueta': (
    <>
      <path d="M4 12.5V5.5A1.5 1.5 0 0 1 5.5 4h7l7 7-8.5 8.5z" />
      <circle cx="8.3" cy="8.3" r="1.2" />
    </>
  ),
  'ubicacion-actual': (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v8" />
      <path d="M8 12h8" />
    </>
  ),
  'exterior': (
    <>
      <path d="M14 5h5v5" />
      <path d="M19 5l-7.5 7.5" />
      <path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10" />
    </>
  ),
  'ojo': (
    <>
      <path d="M2.5 12S6 6 12 6s9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.8" />
    </>
  ),
  'descargar': (
    <>
      <path d="M12 4v10" />
      <path d="M8 11l4 4 4-4" />
      <path d="M5 19h14" />
    </>
  ),
  'candado': (
    <>
      <rect x="5" y="10.5" width="14" height="9.5" rx="2.2" />
      <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
    </>
  ),
  'sobre-dinero': (
    <>
      <rect x="3" y="7" width="18" height="11" rx="2.2" />
      <circle cx="12" cy="12.5" r="2.6" />
      <path d="M6.5 10.5h.01" />
      <path d="M17.5 14.5h.01" />
    </>
  ),
};

export function Icono({ nombre, tamano = 20, className = '', relleno = false, ...resto }) {
  const contenido = TRAZOS[nombre];
  if (!contenido) return null;

  const rellenos = relleno ? { fill: 'currentColor', stroke: 'none' } : {};

  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
      {...rellenos}
      {...resto}
    >
      {contenido}
    </svg>
  );
}

export default Icono;
