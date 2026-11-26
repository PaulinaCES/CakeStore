import { Link } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { pedidosApi } from '../services/endpoints.js';
import { precio, etiquetaEstado } from '../utils/format.js';

export function MisPedidos() {
  const { datos, cargando, error } = useApi(() => pedidosApi.mios(), [], { valorInicial: { pedidos: [] } });
  const pedidos = datos?.pedidos || [];

  return (
    <div className="contenedor seccion">
      <h1>Mis pedidos</h1>
      {cargando ? <p>Cargando pedidos...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : pedidos.length === 0 ? (
        <p>No tienes pedidos registrados.</p>
      ) : (
        <div className="tabla-envoltura">
          <table className="tabla">
            <thead><tr><th>Folio</th><th>Pasteleria</th><th>Total</th><th>Estado</th><th></th></tr></thead>
            <tbody>
              {pedidos.map((pedido) => (
                <tr key={pedido.id}>
                  <td>{pedido.folio}</td><td>{pedido.pasteleria || '—'}</td><td>{precio(pedido.total)}</td><td>{etiquetaEstado(pedido.estado)}</td>
                  <td><Link to={`/pedidos/${pedido.id}`}>Ver</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
export default MisPedidos;
