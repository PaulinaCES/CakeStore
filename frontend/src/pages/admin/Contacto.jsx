import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../services/endpoints.js';
export default function ContactoAdmin() {
  const toast = useToast(); const { datos, cargando, error } = useApi(() => adminApi.contacto(), []);
  const marcar = async (item) => { try { await adminApi.marcarContacto(item.id, !item.atendido); toast.exito('Mensaje actualizado.'); window.location.reload(); } catch (e) { toast.error(e.message); } };
  return <div><h1>Mensajes de contacto</h1>{cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (datos?.mensajes || []).map((m) => <article className="panel" key={m.id} style={{ marginBottom: 10 }}><strong>{m.nombre}</strong> · {m.email} · {m.asunto}<p>{m.mensaje}</p><button className="btn btn--contorno" onClick={() => marcar(m)}>{m.atendido ? 'Marcar pendiente' : 'Marcar atendido'}</button></article>)}</div>;
}
