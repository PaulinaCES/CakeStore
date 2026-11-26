import { useEffect } from 'react';
import { Icono } from './Iconos.jsx';

/** Ventana modal accesible. */
export function Modal({ abierto, titulo, children, pie, onCerrar, ancho = null }) {
  useEffect(() => {
    if (!abierto) return undefined;
    const manejar = (evento) => {
      if (evento.key === 'Escape') onCerrar?.();
    };
    document.addEventListener('keydown', manejar);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', manejar);
      document.body.style.overflow = '';
    };
  }, [abierto, onCerrar]);

  if (!abierto) return null;

  return (
    <div
      className="modal-fondo"
      role="dialog"
      aria-modal="true"
      aria-label={titulo}
      onClick={(evento) => {
        if (evento.target === evento.currentTarget) onCerrar?.();
      }}
    >
      <div className="modal" style={ancho ? { maxWidth: ancho } : undefined}>
        <div className="modal__cabecera">
          <h3>{titulo}</h3>
          <button type="button" className="modal__cerrar" onClick={onCerrar} aria-label="Cerrar">
            <Icono nombre="cerrar" tamano={20} />
          </button>
        </div>
        <div className="modal__cuerpo">{children}</div>
        {pie ? <div className="modal__pie">{pie}</div> : null}
      </div>
    </div>
  );
}

export default Modal;
