/** Insignia (chip) de estado o etiqueta compacta. */
export function Insignia({ children, tono = '', delgada = false, className = '', ...resto }) {
  const clases = [
    'insignia',
    tono ? `insignia--${tono}` : '',
    delgada ? 'insignia--delgada' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <span className={clases} {...resto}>
      {children}
    </span>
  );
}

export default Insignia;
