import { useEffect, useState } from 'react';
import { Boton } from '../../components/Boton.jsx';
import { Campo } from '../../components/Campo.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { vendedorApi } from '../../services/endpoints.js';
import { FotoLocal } from '../../components/FotoLocal.jsx';
import { comprimirImagen } from '../../utils/compressImage.js';

const dias = ['Domingo', 'Lunes', 'Martes', 'Miercoles', 'Jueves', 'Viernes', 'Sabado'];
const base = { nombre: '', descripcion: '', tipo: 'independiente', telefono: '', email: '', calle: '', numero: '', colonia: '', municipio: '', estado_geo: '', codigo_postal: '', lat: '', lng: '', sitio_web: '', envio_base: '0', acepta_encargos: true };

export default function MiPasteleria() {
  const toast = useToast();
  const { datos, cargando, error } = useApi(() => vendedorApi.miPasteleria(), []);
  const [form, setForm] = useState(base);
  const [horarios, setHorarios] = useState(dias.map((_, dia) => ({ dia_semana: dia, abre: '10:00', cierra: '20:00', cerrado: dia === 0 })));
  const [enviando, setEnviando] = useState(false);
  const [subiendoLogo, setSubiendoLogo] = useState(false);
  const noExiste = error?.codigo === 'SIN_PASTELERIA';

  useEffect(() => {
    if (!datos?.pasteleria) return;
    setForm({ ...base, ...datos.pasteleria, ...datos.pasteleria.direccion, acepta_encargos: datos.pasteleria.acepta_encargos });
    if (datos.horarios?.length) setHorarios(datos.horarios);
  }, [datos]);

  const cambiar = (e) => setForm((a) => ({ ...a, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const subirLogo = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendoLogo(true);
    try {
      const optimizada = await comprimirImagen(archivo, 900);
      const subida = await vendedorApi.subirImagen(optimizada);
      await vendedorApi.actualizarPasteleria({ logo_url: subida.url });
      setForm((actual) => ({ ...actual, logo_url: subida.url }));
      toast.exito('Logo optimizado y guardado.');
    } catch (requestError) {
      toast.error(requestError.message || 'No se pudo guardar el logo.');
    } finally {
      setSubiendoLogo(false);
      e.target.value = '';
    }
  };
  const usarUbicacion = () => {
    if (!navigator.geolocation) { toast.error('El navegador no permite compartir ubicación.'); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setForm((actual) => ({ ...actual, lat: String(coords.latitude), lng: String(coords.longitude) })),
      () => toast.error('No se pudo obtener ubicación. Puedes dejar las coordenadas vacías y mostrar solo la ciudad o colonia.'),
      { timeout: 10000 }
    );
  };
  const submit = async (e) => {
    e.preventDefault();
    setEnviando(true);
    try {
      const datosEnviar = {
        ...form,
        calle: form.calle || null,
        lat: form.lat === '' ? null : Number(form.lat),
        lng: form.lng === '' ? null : Number(form.lng),
        envio_base: Number(form.envio_base),
      };
      if (noExiste) await vendedorApi.crearPasteleria(datosEnviar);
      else await vendedorApi.actualizarPasteleria(datosEnviar);
      await vendedorApi.guardarHorarios(horarios);
      toast.exito(noExiste ? 'Pasteleria enviada para aprobacion.' : 'Pasteleria y horarios actualizados.');
      window.location.reload();
    } catch (requestError) { toast.error(requestError.message); }
    finally { setEnviando(false); }
  };
  if (cargando) return <div className="panel">Cargando...</div>;
  if (error && !noExiste) return <div className="aviso aviso--error">{error.message}</div>;

  return (
    <div>
      <h1>Mi pasteleria</h1>
      <form className="panel" onSubmit={submit}>
        <div className="rejilla rejilla--2">
          <Campo etiqueta="Nombre"><input className="input" name="nombre" value={form.nombre || ''} onChange={cambiar} required minLength={3} /></Campo>
          <Campo etiqueta="Tipo"><select className="select" name="tipo" value={form.tipo || 'independiente'} onChange={cambiar}><option value="independiente">Independiente</option><option value="comercial">Comercial</option></select></Campo>
          <Campo etiqueta="Descripcion"><textarea className="textarea" name="descripcion" value={form.descripcion || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Telefono"><input className="input" name="telefono" value={form.telefono || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Correo"><input className="input" type="email" name="email" value={form.email || ''} onChange={cambiar} required /></Campo>
          <Campo etiqueta="Calle (opcional)"><input className="input" name="calle" value={form.calle || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Numero"><input className="input" name="numero" value={form.numero || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Colonia"><input className="input" name="colonia" value={form.colonia || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Municipio"><input className="input" name="municipio" value={form.municipio || ''} onChange={cambiar} required /></Campo>
          <Campo etiqueta="Estado"><input className="input" name="estado_geo" value={form.estado_geo || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Codigo postal"><input className="input" name="codigo_postal" value={form.codigo_postal || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Latitud (opcional)"><input className="input" type="number" step="any" name="lat" value={form.lat ?? ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Longitud (opcional)"><input className="input" type="number" step="any" name="lng" value={form.lng ?? ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Sitio web"><input className="input" name="sitio_web" value={form.sitio_web || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Costo de envio (MXN)"><input className="input" type="number" min="0" step="0.01" name="envio_base" value={form.envio_base ?? 0} onChange={cambiar} /></Campo>
          <label className="fila"><input type="checkbox" name="acepta_encargos" checked={Boolean(form.acepta_encargos)} onChange={cambiar} /> Aceptar encargos personalizados</label>
        </div>
        <p className="texto-tenue">Sin coordenadas exactas, solo se mostrará la ciudad y colonia; no se calculará una distancia.</p>
        <Boton type="button" variante="contorno" onClick={usarUbicacion}>Usar mi ubicación para fijar el punto exacto</Boton>
        {!noExiste ? (
          <section className="panel panel--compacto espaciado-arriba">
            <h2>Logo real de la pastelería</h2>
            <FotoLocal src={form.logo_url} alt="Logo de la pastelería" fallback="Sin logo" className="vendedor-logo-preview" />
            <Campo etiqueta="Subir / cambiar logo">
              <input className="input" type="file" accept="image/*" onChange={subirLogo} disabled={subiendoLogo} />
            </Campo>
            <p className="texto-tenue">Se convierte a WebP y se guarda en CakeStore. Máximo 5 MB antes de optimizar.</p>
          </section>
        ) : null}
        <h2>Horarios semanales</h2>
        {horarios.map((horario, index) => (
          <div className="fila" key={horario.dia_semana} style={{ gap: 12, marginBottom: 8 }}>
            <strong style={{ width: 100 }}>{dias[horario.dia_semana]}</strong>
            <input aria-label="Abre" className="input" type="time" value={horario.abre || ''} disabled={horario.cerrado} onChange={(e) => setHorarios((a) => a.map((h, i) => i === index ? { ...h, abre: e.target.value } : h))} />
            <input aria-label="Cierra" className="input" type="time" value={horario.cierra || ''} disabled={horario.cerrado} onChange={(e) => setHorarios((a) => a.map((h, i) => i === index ? { ...h, cierra: e.target.value } : h))} />
            <label><input type="checkbox" checked={Boolean(horario.cerrado)} onChange={(e) => setHorarios((a) => a.map((h, i) => i === index ? { ...h, cerrado: e.target.checked } : h))} /> Cerrado</label>
          </div>
        ))}
        <Boton type="submit" variante="primario" cargando={enviando}>{noExiste ? 'Registrar pasteleria' : 'Guardar cambios'}</Boton>
      </form>
    </div>
  );
}
