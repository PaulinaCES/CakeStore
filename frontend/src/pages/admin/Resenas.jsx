import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../services/endpoints.js';
export default function ResenasAdmin() {
  const toast = useToast(); const { datos, cargando, error } = useApi(() => adminApi.resenas({ estado: 'pendiente' }), []);
  const moderar = async (review, estado) => { try { await adminApi.moderarResena(review.id, estado); toast.exito('Resena moderada.'); window.location.reload(); } catch (e) { toast.error(e.message); } };
  return <div><h1>Moderacion de resenas</h1>{cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (datos?.resenas || []).map((r) => <article className="panel" key={r.id} style={{ marginBottom: 10 }}><strong>{r.pasteleria}</strong> · {r.autor} · {r.calificacion}/5<p>{r.comentario || 'Sin comentario'}</p><button className="btn btn--primario" onClick={() => moderar(r, 'aprobada')}>Aprobar</button>{' '}<button className="btn btn--contorno" onClick={() => moderar(r, 'rechazada')}>Rechazar</button></article>)}</div>;
}
