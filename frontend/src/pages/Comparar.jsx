import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { useApi } from '../hooks/useApi.js';
import { pasteleriasApi } from '../services/endpoints.js';
import { precio } from '../utils/format.js';

const KEY = 'cake_store_comparar';
function idsGuardados() {
  try { const values = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(values) ? values : []; }
  catch { return []; }
}
export function Comparar() {
  const [ids, setIds] = useState(idsGuardados);
  const { datos, cargando, error } = useApi(() => ids.length ? pasteleriasApi.comparar(ids) : Promise.resolve({ comparacion: [] }), [ids.join(',')], { valorInicial: { comparacion: [] } });
  const quitar = (id) => { const next = ids.filter((value) => Number(value) !== Number(id)); localStorage.setItem(KEY, JSON.stringify(next)); setIds(next); };
  return (
    <div className="contenedor seccion">
      <h1>Comparar pastelerias</h1>
      <p>Selecciona hasta cuatro establecimientos desde sus fichas para compararlos.</p>
      {!ids.length ? <p>No hay pastelerias seleccionadas. Explora el <Link to="/pastelerias">directorio</Link>.</p> : null}
      {cargando ? <p>Cargando comparacion...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (
        <div className="rejilla rejilla--3">{(datos?.comparacion || []).map((p) => (
          <article className="panel" key={p.id}>
            <h2><Link to={`/pastelerias/${p.slug}`}>{p.nombre}</Link></h2>
            <p>{p.direccion?.municipio}, {p.direccion?.estado_geo}</p>
            <p><strong>Calificacion:</strong> {Number(p.calificacion_promedio).toFixed(1)} / 5 ({p.total_resenas} resenas)</p>
            <p><strong>Abierto ahora:</strong> {p.abierto_ahora ? 'Si' : 'No'}</p>
            <p><strong>Horario semanal:</strong></p>
            {(p.horarios || []).map((h) => <div key={h.dia_semana}>{['Dom','Lun','Mar','Mie','Jue','Vie','Sab'][h.dia_semana]}: {h.cerrado ? 'Cerrado' : `${h.abre}–${h.cierra}`}</div>)}
            <p><strong>Rango de precios:</strong> {p.precio_minimo == null ? 'Sin productos' : `${precio(p.precio_minimo)} – ${precio(p.precio_maximo)}`}</p>
            <p><strong>Productos disponibles:</strong> {p.productos_disponibles}</p>
            <Boton variante="texto" onClick={() => quitar(p.id)}>Quitar</Boton>
          </article>
        ))}</div>
      )}
    </div>
  );
}
export default Comparar;
