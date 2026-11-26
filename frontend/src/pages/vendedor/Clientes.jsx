import { useApi } from '../../hooks/useApi.js';
import { vendedorApi } from '../../services/endpoints.js';
import { precio, fechaHoraLocal } from '../../utils/format.js';
export default function ClientesVendedor() {
  const { datos, cargando, error } = useApi(() => vendedorApi.clientes(), []);
  return <div><h1>Clientes</h1>{cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : <div className="tabla-envoltura"><table className="tabla"><thead><tr><th>Cliente</th><th>Pedidos</th><th>Total comprado</th><th>Ultimo pedido</th></tr></thead><tbody>{(datos?.clientes || []).map((c) => <tr key={c.id}><td>{c.nombre}<br />{c.email}<br />{c.telefono}</td><td>{c.pedidos}</td><td>{precio(c.total_comprado)}</td><td>{fechaHoraLocal(c.ultimo_pedido)}</td></tr>)}</tbody></table></div>}</div>;
}
