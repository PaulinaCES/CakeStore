import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Boton } from '../../components/Boton.jsx';
import { Campo } from '../../components/Campo.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { catalogoApi, vendedorApi } from '../../services/endpoints.js';
import { FotoLocal } from '../../components/FotoLocal.jsx';
import { comprimirImagen } from '../../utils/compressImage.js';

const limpio = { nombre: '', descripcion: '', categoria_id: '', precio: '', precio_oferta: '', tamano: '', porciones: '', imagen_url: '', estado: 'publicado', existencias: 0, minimo_alerta: 3, ingredientes: [], alergenos: [] };
export default function ProductoForm() {
  const { id } = useParams();
  const editar = Boolean(id);
  const navegar = useNavigate();
  const toast = useToast();
  const { datos } = useApi(() => editar ? vendedorApi.producto(id) : Promise.resolve({ producto: null }), [id], { ejecutar: editar });
  const { datos: catalogos } = useApi(async () => {
    const [categorias, alergenos] = await Promise.all([catalogoApi.categorias(), catalogoApi.alergenos()]);
    return { categorias: categorias.categorias, alergenos: alergenos.alergenos };
  }, []);
  const [form, setForm] = useState(limpio);
  const [cargando, setCargando] = useState(false);
  const [subiendoFoto, setSubiendoFoto] = useState(false);
  useEffect(() => { if (datos?.producto) setForm((a) => ({ ...a, ...datos.producto, categoria_id: datos.producto.categoria_id || '', ingredientes: datos.producto.ingredientes || [], alergenos: datos.producto.alergenos || [] })); }, [datos]);
  const cambiar = (e) => setForm((a) => ({ ...a, [e.target.name]: e.target.value }));
  const subir = async (e) => {
    const archivo = e.target.files?.[0];
    if (!archivo) return;
    setSubiendoFoto(true);
    try {
      const optimizada = await comprimirImagen(archivo);
      const r = await vendedorApi.subirImagen(optimizada);
      if (editar) await vendedorApi.actualizarProducto(id, { imagen_url: r.url });
      setForm((a) => ({ ...a, imagen_url: r.url }));
      toast.exito(editar ? 'Foto optimizada y guardada.' : 'Foto lista; guarda el producto para asociarla.');
    } catch (error) { toast.error(error.message); }
    finally { setSubiendoFoto(false); e.target.value = ''; }
  };
  const guardar = async (e) => {
    e.preventDefault(); setCargando(true);
    const datosEnviar = { ...form, precio: Number(form.precio), precio_oferta: form.precio_oferta === '' ? null : Number(form.precio_oferta), categoria_id: form.categoria_id ? Number(form.categoria_id) : null, existencias: Number(form.existencias), minimo_alerta: Number(form.minimo_alerta), ingredientes: Array.isArray(form.ingredientes) ? form.ingredientes.map((x) => x.nombre || x) : [], alergenos: Array.isArray(form.alergenos) ? form.alergenos.map((x) => x.id || x) : [] };
    try {
      if (editar) await vendedorApi.actualizarProducto(id, datosEnviar);
      else await vendedorApi.crearProducto(datosEnviar);
      toast.exito('Producto guardado.'); navegar('/vendedor/productos');
    } catch (error) { toast.error(error.message); }
    finally { setCargando(false); }
  };
  return (
    <div><h1>{editar ? 'Editar producto' : 'Nuevo producto'}</h1>
      <form className="panel" onSubmit={guardar}>
        <Campo etiqueta="Nombre"><input className="input" name="nombre" value={form.nombre || ''} onChange={cambiar} required /></Campo>
        <Campo etiqueta="Descripcion"><textarea className="textarea" name="descripcion" value={form.descripcion || ''} onChange={cambiar} /></Campo>
        <Campo etiqueta="Categoria"><select className="select" name="categoria_id" value={form.categoria_id || ''} onChange={cambiar}><option value="">Sin categoria</option>{(catalogos?.categorias || []).map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}</select></Campo>
        <div className="rejilla rejilla--2">
          <Campo etiqueta="Precio MXN"><input className="input" type="number" min="0" step="0.01" name="precio" value={form.precio ?? ''} onChange={cambiar} required /></Campo>
          <Campo etiqueta="Precio oferta MXN"><input className="input" type="number" min="0" step="0.01" name="precio_oferta" value={form.precio_oferta ?? ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Tamano"><input className="input" name="tamano" value={form.tamano || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Porciones"><input className="input" name="porciones" value={form.porciones || ''} onChange={cambiar} /></Campo>
          <Campo etiqueta="Existencias"><input className="input" type="number" min="0" name="existencias" value={form.existencias ?? 0} onChange={cambiar} /></Campo>
          <Campo etiqueta="Umbral de ultimas piezas"><input className="input" type="number" min="0" name="minimo_alerta" value={form.minimo_alerta ?? 3} onChange={cambiar} /></Campo>
        </div>
        <Campo etiqueta="Ingredientes (separados por coma)"><input className="input" value={(form.ingredientes || []).map((x) => x.nombre || x).join(', ')} onChange={(e) => setForm((a) => ({ ...a, ingredientes: e.target.value.split(',').map((x) => x.trim()).filter(Boolean) }))} /></Campo>
        <Campo etiqueta="Alergenos"><select className="select" multiple value={(form.alergenos || []).map((x) => String(x.id || x))} onChange={(e) => setForm((a) => ({ ...a, alergenos: [...e.target.selectedOptions].map((o) => Number(o.value)) }))}>{(catalogos?.alergenos || []).map((a) => <option key={a.id} value={a.id}>{a.nombre}</option>)}</select></Campo>
        <Campo etiqueta="Foto real del producto"><input className="input" type="file" accept="image/*" onChange={subir} disabled={subiendoFoto} /></Campo>
        <FotoLocal src={form.imagen_url} alt="Foto del producto" fallback="Sin foto" className="producto-form__foto" />
        <p className="texto-tenue">La imagen se convierte a WebP y se optimiza antes de guardarse en CakeStore.</p>
        <Campo etiqueta="Publicacion"><select className="select" name="estado" value={form.estado || 'borrador'} onChange={cambiar}><option value="borrador">Borrador</option><option value="publicado">Publicado</option><option value="pausado">Pausado</option></select></Campo>
        <Boton type="submit" variante="primario" cargando={cargando}>Guardar</Boton>
      </form>
    </div>
  );
}
