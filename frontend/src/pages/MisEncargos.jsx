import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { Campo } from '../components/Campo.jsx';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { encargosApi, pasteleriasApi } from '../services/endpoints.js';
import { fechaHoraLocal, precio, etiquetaEstado } from '../utils/format.js';

const inicial = {
  pasteleria_id: '', tipo_pastel: '', tamano: '', porciones: '', sabor: '', relleno: '',
  descripcion_diseno: '', texto_pastel: '', fecha_entrega: '', cliente_email: '', observaciones: '',
};

export function MisEncargos() {
  const [params] = useSearchParams();
  const { usuario } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ ...inicial, pasteleria_id: params.get('pasteleria') || '', cliente_email: usuario?.email || '' });
  const [enviando, setEnviando] = useState(false);
  const { datos: tiendas } = useApi(() => pasteleriasApi.listar({ limite: 100 }), [], { valorInicial: { pastelerias: [] } });
  const { datos, cargando, error } = useApi(() => encargosApi.mios(), [], { valorInicial: { encargos: [] } });
  const cambiar = (e) => setForm((actual) => ({ ...actual, [e.target.name]: e.target.value }));

  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      await encargosApi.crear({
        ...form,
        titulo: `${form.tipo_pastel || 'Pastel personalizado'}${form.tamano ? ` ${form.tamano}` : ''}`,
        porciones: form.porciones ? Number(form.porciones) : undefined,
        fecha_entrega: new Date(form.fecha_entrega).toISOString(),
      });
      toast.exito('Solicitud de encargo enviada.');
      window.location.reload();
    } catch (requestError) {
      toast.error(requestError.message || 'No se pudo enviar el encargo.');
    } finally { setEnviando(false); }
  };

  return (
    <div className="contenedor seccion">
      <h1>Pastel personalizado</h1>
      <div className="rejilla rejilla--2">
        <form className="panel" onSubmit={enviar}>
          <Campo etiqueta="Pasteleria">
            <select className="select" name="pasteleria_id" value={form.pasteleria_id} onChange={cambiar} required>
              <option value="">Selecciona una pasteleria</option>
              {(tiendas?.pastelerias || []).map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
          </Campo>
          <Campo etiqueta="Tipo de pastel"><input className="input" name="tipo_pastel" value={form.tipo_pastel} onChange={cambiar} required maxLength={120} /></Campo>
          <Campo etiqueta="Tamano"><input className="input" name="tamano" value={form.tamano} onChange={cambiar} maxLength={120} /></Campo>
          <Campo etiqueta="Porciones"><input className="input" type="number" min="1" max="500" name="porciones" value={form.porciones} onChange={cambiar} /></Campo>
          <Campo etiqueta="Sabor"><input className="input" name="sabor" value={form.sabor} onChange={cambiar} maxLength={120} /></Campo>
          <Campo etiqueta="Relleno"><input className="input" name="relleno" value={form.relleno} onChange={cambiar} maxLength={120} /></Campo>
          <Campo etiqueta="Diseno"><textarea className="textarea" name="descripcion_diseno" value={form.descripcion_diseno} onChange={cambiar} maxLength={2000} /></Campo>
          <Campo etiqueta="Texto en el pastel"><input className="input" name="texto_pastel" value={form.texto_pastel} onChange={cambiar} maxLength={255} /></Campo>
          <Campo etiqueta="Fecha y hora de entrega"><input className="input" type="datetime-local" name="fecha_entrega" value={form.fecha_entrega} onChange={cambiar} required /></Campo>
          <Campo etiqueta="Correo para contacto/recordatorio"><input className="input" type="email" value={usuario?.email || ''} readOnly required /></Campo>
          <Campo etiqueta="Observaciones"><textarea className="textarea" name="observaciones" value={form.observaciones} onChange={cambiar} maxLength={2000} /></Campo>
          <Boton type="submit" variante="primario" cargando={enviando}>Enviar solicitud</Boton>
          <p className="texto-tenue">El vendedor confirmara precio y anticipo. No se procesa ningun pago aqui.</p>
        </form>
        <section>
          <h2>Mis solicitudes</h2>
          {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (datos?.encargos || []).map((item) => (
            <article className="panel" key={item.id} style={{ marginBottom: 10 }}>
              <Link to={`/encargos/${item.id}`}><strong>{item.folio} · {item.titulo}</strong></Link>
              <p>{item.pasteleria} · {fechaHoraLocal(item.fecha_entrega)}</p>
              <p>{etiquetaEstado(item.estado)} · Total {precio(item.total)} · Anticipo {precio(item.anticipo)} · Saldo {precio(item.saldo)}</p>
            </article>
          ))}
        </section>
      </div>
    </div>
  );
}
export default MisEncargos;
