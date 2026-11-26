/** Indicador de carga circular reutilizable. */
export function Spinner({ centro = false, className = '' }) {
  const clases = ['spinner', centro ? 'spinner--centro' : '', className].filter(Boolean).join(' ');
  return <span className={clases} role="status" aria-label="Cargando" />;
}

/** Bloque de esqueleto para listas mientras cargan. */
export function Esqueleto({ alto = 16, ancho = '100%', className = '', estilo }) {
  return (
    <span
      className={`esqueleto ${className}`.trim()}
      style={{ display: 'block', height: alto, width: ancho, ...estilo }}
      aria-hidden="true"
    />
  );
}

/** Rejilla de tarjetas fantasma (usada mientras se cargan resultados). */
export function EsqueletoTarjetas({ cantidad = 8, alto = 260 }) {
  return (
    <div className="rejilla rejilla--4" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, indice) => (
        <div key={indice} className="tarjeta">
          <Esqueleto alto={Math.round(alto * 0.62)} />
          <div className="tarjeta__cuerpo">
            <Esqueleto alto={14} ancho="70%" />
            <Esqueleto alto={12} ancho="45%" />
            <Esqueleto alto={18} ancho="35%" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default Spinner;
