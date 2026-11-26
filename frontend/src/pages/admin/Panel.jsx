import { Link } from 'react-router-dom';
import { useApi } from '../../hooks/useApi.js';
import { adminApi } from '../../services/endpoints.js';
import { precio, numero } from '../../utils/format.js';
export default function PanelAdmin() {
  const { datos, cargando, error } = useApi(() => adminApi.resumen(), []);
  if (cargando) return <p>Cargando resumen...</p>;
  if (error) return <p className="aviso aviso--error">{error.message}</p>;
  const cards = [
    ['Usuarios', numero(datos.usuarios?.total), '/admin/usuarios'],
    ['Pastelerias', numero((datos.pastelerias || []).reduce((n, x) => n + Number(x.total), 0)), '/admin/pastelerias'],
    ['Pedidos', numero(datos.pedidos?.total), '/admin/pedidos'],
    ['Ventas registradas', precio(datos.pedidos?.ventas_totales), '/admin/estadisticas'],
    ['Resenas pendientes', numero(datos.resenas_pendientes), '/admin/resenas'],
    ['Encargos activos', numero(datos.encargos_activos), '/admin/encargos'],
  ];
  return <div><h1>Panel administrativo</h1><div className="kpis">{cards.map(([label, value, to]) => <Link className="kpi" key={label} to={to}><div className="kpi__valor">{value}</div><div className="kpi__etiqueta">{label}</div></Link>)}</div></div>;
}
