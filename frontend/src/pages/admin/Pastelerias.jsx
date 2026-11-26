import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../services/endpoints.js';
export default function PasteleriasAdmin() {
  const toast = useToast();
  const { datos, cargando, error } = useApi(() => adminApi.pastelerias({ estado: 'pendiente' }), []);
  const decidir = async (p, aprobar) => { try { if (aprobar) await adminApi.aprobarPasteleria(p.id); else { const motivo = window.prompt('Motivo de rechazo'); if (!motivo) return; await adminApi.rechazarPasteleria(p.id, motivo); } toast.exito('Solicitud procesada.'); window.location.reload(); } catch (e) { toast.error(e.message); } };
  return <div><h1>Pastelerias pendientes</h1>{cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (datos?.pastelerias || []).map((p) => <article className="panel" key={p.id} style={{ marginBottom: 10 }}><h2>{p.nombre}</h2><p>{p.propietario} · {p.propietario_email}</p><p>{p.municipio}, {p.estado_geo} · {p.productos} productos</p><button className="btn btn--primario" onClick={() => decidir(p, true)}>Aprobar</button>{' '}<button className="btn btn--contorno" onClick={() => decidir(p, false)}>Rechazar</button></article>)}</div>;
}
