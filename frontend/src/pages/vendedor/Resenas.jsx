import { useState } from 'react';
import { Boton } from '../../components/Boton.jsx';
import { Campo } from '../../components/Campo.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { vendedorApi } from '../../services/endpoints.js';
import { etiquetaEstado } from '../../utils/format.js';
export default function ResenasVendedor() {
  const toast = useToast();
  const { datos, cargando, error } = useApi(() => vendedorApi.resenas(), []);
  const [respuesta, setRespuesta] = useState({});
  const responder = async (resena) => {
    try { await vendedorApi.responderResena(resena.id, respuesta[resena.id]); toast.exito('Respuesta publicada.'); window.location.reload(); }
    catch (requestError) { toast.error(requestError.message); }
  };
  return (
    <div><h1>Resenas de clientes</h1>
      {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (datos?.recibidas || []).map((r) => (
        <article className="panel" key={r.id} style={{ marginBottom: 10 }}><strong>{r.autor}</strong> · {r.calificacion}/5 · {etiquetaEstado(r.estado)}{r.verificada ? ' · Compra verificada' : ''}<p>{r.comentario}</p>
          {r.estado === 'aprobada' ? <><Campo etiqueta="Responder"><textarea className="textarea" value={respuesta[r.id] ?? r.respuesta_vendedor ?? ''} onChange={(e) => setRespuesta((a) => ({ ...a, [r.id]: e.target.value }))} maxLength={600} /></Campo><Boton variante="contorno" onClick={() => responder(r)}>Publicar respuesta</Boton></> : null}
        </article>
      ))}
    </div>
  );
}
