/**
 * Campo de formulario: etiqueta, control y mensajes.
 * Uso: <Campo etiqueta="Correo"><input className="input" .../></Campo>
 */
export function Campo({ etiqueta, htmlFor, ayuda, error, requerido = false, children, className = '' }) {
  return (
    <div className={`campo ${error ? 'campo--error' : ''} ${className}`.trim()}>
      {etiqueta ? (
        <label className="campo__etiqueta" htmlFor={htmlFor}>
          {etiqueta}
          {requerido ? <span style={{ color: 'var(--peligro)' }}> *</span> : null}
        </label>
      ) : null}
      {children}
      {error ? <span className="campo__error">{error}</span> : null}
      {!error && ayuda ? <span className="campo__ayuda">{ayuda}</span> : null}
    </div>
  );
}

export default Campo;
