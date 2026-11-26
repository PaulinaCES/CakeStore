import { useState } from 'react';
import { Campo } from '../../components/Campo.jsx';
import { Boton } from '../../components/Boton.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { vendedorApi } from '../../services/endpoints.js';
import { etiquetaEstado, fechaHoraLocal, precio } from '../../utils/format.js';

const estados = ['pendiente', 'confirmado', 'en_preparacion', 'listo', 'entregado', 'cancelado'];
export default function PedidosVendedor() {
  const toast = useToast();
  const [filtro, setFiltro] = useState('');
  const { datos, cargando, error } = useApi(() => vendedorApi.pedidos(filtro ? { estado: filtro } : {}), [filtro], { valorInicial: { pedidos: [] } });
  const guardar = async (pedido, estado) => {
    try { await vendedorApi.cambiarEstadoPedido(pedido.id, estado); toast.exito('Estado actualizado.'); window.location.reload(); }
    catch (requestError) { toast.error(requestError.message); }
  };
  return (
    <div>
      <h1>Pedidos</h1>
      <Campo etiqueta="Estado"><select className="select" value={filtro} onChange={(e) => setFiltro(e.target.value)}><option value="">Todos</option>{estados.map((e) => <option key={e} value={e}>{etiquetaEstado(e)}</option>)}</select></Campo>
      {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (datos?.pedidos || []).map((pedido) => (
        <article className="panel" key={pedido.id} style={{ marginBottom: 10 }}>
          <h2>{pedido.folio} · {pedido.cliente}</h2>
          <p>{fechaHoraLocal(pedido.fecha_entrega)} · {pedido.productos} producto(s) · {precio(pedido.total)}</p>
          {pedido.cliente_telefono ? <p>Teléfono de cuenta: {pedido.cliente_telefono}</p> : null}
          {pedido.nota_cliente ? <p><strong>Contacto y notas:</strong> {pedido.nota_cliente}</p> : null}
          <p>Pago seleccionado: {pedido.metodo_pago} (CakeStore no procesa el pago).</p>
          <div className="fila" style={{ gap: 8 }}><select className="select" id={`estado-${pedido.id}`} defaultValue={pedido.estado}>{estados.map((e) => <option key={e} value={e}>{etiquetaEstado(e)}</option>)}</select><Boton variante="primario" onClick={() => guardar(pedido, document.getElementById(`estado-${pedido.id}`).value)}>Actualizar estado</Boton></div>
        </article>
      ))}
    </div>
  );
}
