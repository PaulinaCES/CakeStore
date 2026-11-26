import { useState } from 'react';
import { Icono } from './Iconos.jsx';

/**
 * Imagen con carga diferida y sustituto elegante.
 *
 * - Usa loading="lazy" y decoding="async" para no bloquear el render.
 * - Si la imagen no existe o falla, muestra un recuadro con el color de la
 *   marca y un icono, de modo que nunca se vea una imagen rota.
 */

const TONOS = [
  ['#F3E2DD', '#A66D69'],
  ['#EFE6D9', '#70483D'],
  ['#E8C9C1', '#392A27'],
  ['#F8F3EA', '#A66D69'],
];

const ICONOS = {
  producto: 'pastel',
  categoria: 'pastel',
  logo: 'torta',
  portada: 'imagen',
};

function tonoPara(semilla = '') {
  let suma = 0;
  for (let i = 0; i < semilla.length; i += 1) suma += semilla.charCodeAt(i);
  return TONOS[suma % TONOS.length];
}

export function ImagenDiferida({
  src,
  alt = '',
  tipo = 'producto',
  className = '',
  estilo,
  eager = false,
}) {
  const [fallo, setFallo] = useState(false);

  if (!src || fallo) {
    const [fondo, tinta] = tonoPara(alt || tipo);
    return (
      <div
        className={`imagen-fallback ${className}`.trim()}
        style={{ background: `linear-gradient(150deg, ${fondo}, #ffffff)`, color: tinta, ...estilo }}
        role="img"
        aria-label={alt}
      >
        <Icono nombre={ICONOS[tipo] || 'imagen'} tamano={tipo === 'portada' ? 46 : 40} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className={className}
      style={estilo}
      onError={() => setFallo(true)}
    />
  );
}

export default ImagenDiferida;
