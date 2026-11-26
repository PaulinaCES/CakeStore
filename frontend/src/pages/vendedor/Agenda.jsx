import { useState } from 'react';
import { Boton } from '../../components/Boton.jsx';
import { Campo } from '../../components/Campo.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { vendedorApi } from '../../services/endpoints.js';
import { etiquetaEstado, fechaHoraLocal, precio } from '../../utils/format.js';

const estados = ['recibido', 'confirmado', 'en_preparacion', 'listo', 'entregado', 'cancelado'];
export default function Agenda() {
  const toast = useToast();
  const [dia, setDia] = useState('');
  const { datos, cargando, error } = useApi(() => vendedorApi.encargos(dia ? { desde: `${dia} 00:00:00`, hasta: `${dia} 23:59:59` } : {}), [dia], { valorInicial: { encargos: [] } });
  const [edicion, setEdicion] = useState({});
  const guardar = async (item) => {
    try {
      await vendedorApi.actualizarEncargo(item.id, edicion[item.id] || {});
      toast.exito('Encargo actualizado.');
      window.location.reload();
    } catch (requestError) { toast.error(requestError.message); }
  };
  return (
    <div>
      <h1>Agenda de encargos</h1>
      <Campo etiqueta="Filtrar por fecha"><input className="input" type="date" value={dia} onChange={(e) => setDia(e.target.value)} /></Campo>
      {cargando ? <p>Cargando agenda...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (
        <div className="tabla-envoltura"><table className="tabla">
          <thead><tr><th>Entrega</th><th>Cliente</th><th>Encargo</th><th>Diseno</th><th>Estado y cotizacion</th><th></th></tr></thead>
          <tbody>{(datos?.encargos || []).map((item) => {
            const form = edicion[item.id] || {};
            return <tr key={item.id}>
              <td>{fechaHoraLocal(item.fecha_entrega)}</td>
              <td>{item.cliente_nombre}<br />{item.cliente_email}</td>
              <td>{item.folio} · {item.titulo}<br />{item.tipo_pastel} {item.tamano} · {item.porciones} porciones<br />{item.sabor} / {item.relleno}<br />Texto: {item.texto_pastel || '—'}</td>
              <td>{item.descripcion_diseno || '—'}<br />{item.observaciones || ''}</td>
              <td>
                <select className="select" value={form.estado ?? item.estado} onChange={(e) => setEdicion((a) => ({ ...a, [item.id]: { ...a[item.id], estado: e.target.value } }))}>{estados.map((estado) => <option key={estado} value={estado}>{etiquetaEstado(estado)}</option>)}</select>
                <input className="input" type="number" min="0" step="0.01" aria-label="Total MXN" placeholder={`Total ${precio(item.total)}`} value={form.total ?? item.total} onChange={(e) => setEdicion((a) => ({ ...a, [item.id]: { ...a[item.id], total: Number(e.target.value) } }))} />
                <input className="input" type="number" min="0" step="0.01" aria-label="Anticipo MXN" placeholder={`Anticipo ${precio(item.anticipo)}`} value={form.anticipo ?? item.anticipo} onChange={(e) => setEdicion((a) => ({ ...a, [item.id]: { ...a[item.id], anticipo: Number(e.target.value) } }))} />
                <strong>Saldo: {precio((form.total ?? item.total) - (form.anticipo ?? item.anticipo))}</strong>
              </td>
              <td><Boton variante="primario" tamano="sm" onClick={() => guardar(item)}>Guardar</Boton></td>
            </tr>;
          })}</tbody>
        </table></div>
      )}
    </div>
  );
}
