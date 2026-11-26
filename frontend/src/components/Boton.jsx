import { Link } from 'react-router-dom';
import { Icono } from './Iconos.jsx';

/**
 * Boton reutilizable.
 *
 * Props:
 *  - variante: 'primario' | 'oscuro' | 'contorno' | 'suave' | 'texto' | 'peligro'
 *  - tamano: 'sm' | 'lg'
 *  - bloque: ocupa todo el ancho
 *  - cargando: muestra spinner y deshabilita
 *  - a: ruta interna (se renderiza como <Link>)
 *  - href: enlace externo (se renderiza como <a>)
 *  - icono / iconoDerecha: nombre del icono
 */
export function Boton({
  children,
  variante = 'primario',
  tamano,
  bloque = false,
  cargando = false,
  a,
  href,
  icono,
  iconoDerecha,
  type = 'button',
  className = '',
  deshabilitado = false,
  ...resto
}) {
  const clases = [
    'btn',
    `btn--${variante}`,
    tamano ? `btn--${tamano}` : '',
    bloque ? 'btn--bloque' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const contenido = (
    <>
      {cargando ? <span className="btn__spinner" aria-hidden="true" /> : null}
      {icono && !cargando ? <Icono nombre={icono} tamano={17} /> : null}
      {children ? <span>{children}</span> : null}
      {iconoDerecha && !cargando ? <Icono nombre={iconoDerecha} tamano={17} /> : null}
    </>
  );

  if (a) {
    return (
      <Link to={a} className={clases} {...resto}>
        {contenido}
      </Link>
    );
  }

  if (href) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={clases} {...resto}>
        {contenido}
      </a>
    );
  }

  return (
    <button
      type={type}
      className={clases}
      disabled={deshabilitado || cargando}
      {...resto}
    >
      {contenido}
    </button>
  );
}

export default Boton;
