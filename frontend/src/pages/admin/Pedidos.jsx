import { useApi } from '../../hooks/useApi.js';
import { adminApi } from '../../services/endpoints.js';
import { etiquetaEstado, fechaHoraLocal, precio } from '../../utils/format.js';
export default function PedidosAdmin() {
  const { datos, cargando, error } = useApi(() => adminApi.pedidos(), []);
  return (
    <div>
      <h1>Pedidos</h1>
      {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead>
              <tr><th>Folio</th><th>Cliente y contacto</th><th>Pastelería / entrega</th><th>Total</th><th>Estado</th><th>Creado</th></tr>
            </thead>
            <tbody>
              {(datos?.pedidos || []).map((pedido) => (
                <tr key={pedido.id}>
                  <td>{pedido.folio}</td>
                  <td>
                    {pedido.cliente}
                    {pedido.cliente_telefono ? <div className="texto-tenue">{pedido.cliente_telefono}</div> : null}
                    {pedido.nota_cliente ? <div className="texto-tenue">{pedido.nota_cliente}</div> : null}
                  </td>
                  <td>
                    {pedido.pasteleria}
                    {pedido.fecha_entrega ? <div className="texto-tenue">{fechaHoraLocal(pedido.fecha_entrega)}</div> : null}
                  </td>
                  <td>{precio(pedido.total)}</td>
                  <td>{etiquetaEstado(pedido.estado)}</td>
                  <td>{fechaHoraLocal(pedido.creado_en)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
