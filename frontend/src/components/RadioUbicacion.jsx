const OPCIONES = [
  { valor: 5, texto: '5 km' },
  { valor: 10, texto: '10 km' },
  { valor: 25, texto: '25 km' },
  { valor: 50, texto: '50 km' },
  { valor: 'todas', texto: 'Todas' },
];

export function RadioUbicacion({ valor, onChange, id = 'cake-store-radius' }) {
  return (
    <div className="radio-ubicacion">
      <label className="campo__etiqueta" htmlFor={id}>Radio de búsqueda</label>
      <select
        id={id}
        className="select"
        value={String(valor)}
        onChange={(event) => onChange(event.target.value === 'todas' ? 'todas' : Number(event.target.value))}
      >
        {OPCIONES.map((opcion) => (
          <option key={opcion.valor} value={opcion.valor}>{opcion.texto}</option>
        ))}
      </select>
      <span className="texto-tenue">“Todas” muestra los establecimientos de la localidad seleccionada.</span>
    </div>
  );
}

export default RadioUbicacion;
