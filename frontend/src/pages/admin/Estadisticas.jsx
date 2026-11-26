import { useApi } from '../../hooks/useApi.js';
import { adminApi } from '../../services/endpoints.js';
import { precio } from '../../utils/format.js';
export default function EstadisticasAdmin() {
  const { datos, cargando, error } = useApi(() => adminApi.estadisticas(), []);
  return <div><h1>Estadisticas</h1>{cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : <>
    <h2>Ventas y pedidos por mes</h2><div className="tabla-envoltura"><table className="tabla"><thead><tr><th>Mes</th><th>Pedidos</th><th>Ventas entregadas</th></tr></thead><tbody>{(datos.ventas_por_mes || []).map((r) => <tr key={r.periodo}><td>{r.periodo}</td><td>{r.pedidos}</td><td>{precio(r.ventas)}</td></tr>)}</tbody></table></div>
    <h2 className="espaciado-arriba">Pastelerias principales</h2><div className="tabla-envoltura"><table className="tabla"><thead><tr><th>Pasteleria</th><th>Ubicacion</th><th>Ventas</th><th>Calificacion</th></tr></thead><tbody>{(datos.top_pastelerias || []).map((r) => <tr key={r.id}><td>{r.nombre}</td><td>{r.municipio}, {r.estado_geo}</td><td>{precio(r.ventas)}</td><td>{Number(r.calificacion_promedio).toFixed(1)} ({r.total_resenas})</td></tr>)}</tbody></table></div>
  </>}</div>;
}
