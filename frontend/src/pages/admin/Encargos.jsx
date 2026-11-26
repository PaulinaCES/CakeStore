import { useApi } from '../../hooks/useApi.js';
import { adminApi } from '../../services/endpoints.js';
import { etiquetaEstado, fechaHoraLocal, precio } from '../../utils/format.js';
export default function EncargosAdmin() {
  const { datos, cargando, error } = useApi(() => adminApi.encargos(), []);
  return <div><h1>Encargos personalizados</h1>{cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : <div className="tabla-envoltura"><table className="tabla"><thead><tr><th>Folio</th><th>Cliente</th><th>Pasteleria</th><th>Entrega</th><th>Estado</th><th>Total/anticipo/saldo</th></tr></thead><tbody>{(datos?.encargos || []).map((e) => <tr key={e.id}><td>{e.folio} · {e.titulo}</td><td>{e.cliente_nombre}<br />{e.cliente_email}</td><td>{e.pasteleria}</td><td>{fechaHoraLocal(e.fecha_entrega)}</td><td>{etiquetaEstado(e.estado)}</td><td>{precio(e.total)} / {precio(e.anticipo)} / {precio(e.saldo)}</td></tr>)}</tbody></table></div>}</div>;
}
