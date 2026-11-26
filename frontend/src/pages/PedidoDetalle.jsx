import { useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { pedidosApi } from '../services/endpoints.js';
import { precio, etiquetaEstado, fechaHoraLocal } from '../utils/format.js';

export function PedidoDetalle() {
  const { id } = useParams();
  const { datos, cargando, error } = useApi(() => pedidosApi.detalle(id), [id], { valorInicial: null });
  if (cargando) return <div className="contenedor seccion"><p>Cargando pedido...</p></div>;
  if (error) return <div className="contenedor seccion"><p className="aviso aviso--error">{error.message}</p></div>;
  const pedido = datos?.pedido;
  if (!pedido) return null;

  return (
    <div className="contenedor seccion">
      <h1>Pedido {pedido.folio}</h1>
      <p>Estado: <strong>{etiquetaEstado(pedido.estado)}</strong></p>
      <p>Registrado: {fechaHoraLocal(pedido.creado_en)}</p>
      <div className="panel">
        {(pedido.detalles || []).map((detalle) => (
          <p key={detalle.id || detalle.producto_id}>{detalle.cantidad} × {detalle.nombre_producto} — {precio(detalle.subtotal)}</p>
        ))}
        <h3>Total: {precio(pedido.total)}</h3>
      </div>
    </div>
  );
}
export default PedidoDetalle;
