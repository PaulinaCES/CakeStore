const OPCIONES = [
  { valor: '', texto: 'Todas' },
  { valor: 'comercial', texto: 'Comerciales' },
  { valor: 'independiente', texto: 'Pequeñas' },
];

export function FiltroTipoPasteleria({ valor = '', onChange }) {
  return (
    <div className="filtro-tipo-pasteleria" role="group" aria-label="Tipo de pastelería">
      {OPCIONES.map((opcion) => (
        <button
          key={opcion.valor || 'todas'}
          type="button"
          className={`btn ${valor === opcion.valor ? 'btn--primario' : 'btn--contorno'}`}
          aria-pressed={valor === opcion.valor}
          onClick={() => onChange(opcion.valor)}
        >
          {opcion.texto}
        </button>
      ))}
    </div>
  );
}
