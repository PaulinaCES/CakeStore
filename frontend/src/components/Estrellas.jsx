import { Icono } from './Iconos.jsx';

/** Calificacion en estrellas. Modo lectura o interactivo (para calificar). */
export function Estrellas({ valor = 0, total = 5, interactiva = false, tamano = 16, onCambiar, className = '' }) {
  const redondeado = Math.round(Number(valor) || 0);

  if (interactiva) {
    return (
      <span className={`estrellas estrellas--interactiva ${className}`.trim()} role="radiogroup">
        {Array.from({ length: total }, (_, indice) => {
          const numero = indice + 1;
          return (
            <button
              key={numero}
              type="button"
              className={numero <= redondeado ? 'activa' : ''}
              aria-label={`${numero} ${numero === 1 ? 'estrella' : 'estrellas'}`}
              aria-checked={numero === redondeado}
              role="radio"
              onClick={() => onCambiar?.(numero)}
            >
              <Icono nombre="estrella" tamano={tamano + 8} relleno={numero <= redondeado} />
            </button>
          );
        })}
      </span>
    );
  }

  return (
    <span className={`estrellas ${className}`.trim()} title={`${Number(valor).toFixed(1)} de ${total}`}>
      {Array.from({ length: total }, (_, indice) => {
        const activa = indice + 1 <= redondeado;
        return (
          <span key={indice} className={activa ? '' : 'estrellas__vacia'}>
            <Icono nombre="estrella" tamano={tamano} relleno={activa} />
          </span>
        );
      })}
    </span>
  );
}

export default Estrellas;
