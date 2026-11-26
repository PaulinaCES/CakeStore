import { useState } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { Boton } from '../components/Boton.jsx';
import { Campo } from '../components/Campo.jsx';
import { usuariosApi } from '../services/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { guardarSesion } from '../services/api.js';

export function Perfil() {
  const { usuario, resumen, cerrarSesion, setUsuario } = useAuth();
  const toast = useToast();
  const [form, setForm] = useState({ nombre: usuario?.nombre || '', telefono: usuario?.telefono || '', calle: usuario?.calle || '', colonia: usuario?.colonia || '', municipio: usuario?.municipio || '', estado_geo: usuario?.estado_geo || '', codigo_postal: usuario?.codigo_postal || '', lat: usuario?.lat ?? '', lng: usuario?.lng ?? '' });
  const [password, setPassword] = useState({ actual: '', nueva: '' });
  const [guardando, setGuardando] = useState(false);
  const change = (e) => setForm((a) => ({ ...a, [e.target.name]: e.target.value }));
  const guardar = async (e) => {
    e.preventDefault(); setGuardando(true);
    try { const r = await usuariosApi.actualizarPerfil({ ...form, lat: form.lat === '' ? undefined : Number(form.lat), lng: form.lng === '' ? undefined : Number(form.lng) }); guardarSesion(null, r.usuario); setUsuario(r.usuario); toast.exito('Perfil actualizado.'); }
    catch (error) { toast.error(error.message); }
    finally { setGuardando(false); }
  };
  const cambiarPassword = async (e) => {
    e.preventDefault();
    try { await usuariosApi.cambiarPassword({ password_actual: password.actual, password_nueva: password.nueva }); setPassword({ actual: '', nueva: '' }); toast.exito('Contrasena actualizada.'); }
    catch (error) { toast.error(error.message); }
  };
  const ubicar = () => {
    if (!navigator.geolocation) { toast.error('El navegador no proporciona geolocalizacion.'); return; }
    navigator.geolocation.getCurrentPosition((p) => setForm((a) => ({ ...a, lat: p.coords.latitude, lng: p.coords.longitude })), () => toast.error('No se pudo obtener tu ubicacion.'), { timeout: 10000 });
  };
  return (
    <div className="contenedor seccion">
      <div className="panel" style={{ maxWidth: 620 }}>
        <h1>Mi perfil</h1>
        <form onSubmit={guardar}>
          <Campo etiqueta="Nombre"><input className="input" name="nombre" value={form.nombre} onChange={change} required /></Campo>
          <Campo etiqueta="Correo (no editable)"><input className="input" value={usuario?.email || ''} disabled /></Campo>
          <Campo etiqueta="Telefono"><input className="input" name="telefono" value={form.telefono} onChange={change} /></Campo>
          <Campo etiqueta="Calle"><input className="input" name="calle" value={form.calle} onChange={change} /></Campo>
          <Campo etiqueta="Colonia"><input className="input" name="colonia" value={form.colonia} onChange={change} /></Campo>
          <Campo etiqueta="Municipio"><input className="input" name="municipio" value={form.municipio} onChange={change} /></Campo>
          <Campo etiqueta="Estado"><input className="input" name="estado_geo" value={form.estado_geo} onChange={change} /></Campo>
          <Campo etiqueta="Codigo postal"><input className="input" name="codigo_postal" value={form.codigo_postal} onChange={change} /></Campo>
          <div className="fila" style={{ gap: 8 }}><input className="input" aria-label="Latitud" name="lat" value={form.lat} onChange={change} placeholder="Latitud" /><input className="input" aria-label="Longitud" name="lng" value={form.lng} onChange={change} placeholder="Longitud" /><Boton type="button" variante="contorno" onClick={ubicar}>Usar ubicacion actual</Boton></div>
          <p>Rol: <strong>{usuario?.rol}</strong></p>
          <Boton type="submit" variante="primario" cargando={guardando}>Guardar perfil</Boton>
        </form>
        {resumen ? <p><strong>Pedidos:</strong> {resumen.total_pedidos}</p> : null}
        <form onSubmit={cambiarPassword} style={{ marginTop: 24 }}>
          <h2>Cambiar contrasena</h2>
          <Campo etiqueta="Contrasena actual"><input className="input" type="password" value={password.actual} onChange={(e) => setPassword((a) => ({ ...a, actual: e.target.value }))} required /></Campo>
          <Campo etiqueta="Nueva contrasena"><input className="input" type="password" minLength={8} value={password.nueva} onChange={(e) => setPassword((a) => ({ ...a, nueva: e.target.value }))} required /></Campo>
          <Boton type="submit" variante="contorno">Actualizar contrasena</Boton>
        </form>
        <Boton variante="contorno" onClick={cerrarSesion}>Cerrar sesion</Boton>
      </div>
    </div>
  );
}
export default Perfil;
