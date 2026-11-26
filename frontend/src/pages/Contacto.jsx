import { useState } from 'react';
import { Boton } from '../components/Boton.jsx';
import { Campo } from '../components/Campo.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { contactoApi } from '../services/endpoints.js';

export function Contacto() {
  const toast = useToast();
  const [formulario, setFormulario] = useState({ nombre: '', email: '', asunto: '', mensaje: '' });
  const [enviando, setEnviando] = useState(false);
  const cambiar = (e) => setFormulario((a) => ({ ...a, [e.target.name]: e.target.value }));
  const enviar = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try { await contactoApi.enviar(formulario); toast.exito('Mensaje registrado.'); setFormulario({ nombre: '', email: '', asunto: '', mensaje: '' }); }
    catch (error) { toast.error(error.message); }
    finally { setEnviando(false); }
  };
  return (
    <div className="contenedor seccion" style={{ maxWidth: 620 }}>
      <h1>Contacto</h1>
      <form onSubmit={enviar}>
        <Campo etiqueta="Nombre"><input className="input" name="nombre" value={formulario.nombre} onChange={cambiar} required /></Campo>
        <Campo etiqueta="Correo"><input className="input" type="email" name="email" value={formulario.email} onChange={cambiar} required /></Campo>
        <Campo etiqueta="Asunto"><input className="input" name="asunto" value={formulario.asunto} onChange={cambiar} /></Campo>
        <Campo etiqueta="Mensaje"><textarea className="textarea" name="mensaje" value={formulario.mensaje} onChange={cambiar} minLength={10} required /></Campo>
        <Boton type="submit" variante="primario" cargando={enviando}>Enviar</Boton>
      </form>
    </div>
  );
}
export default Contacto;
