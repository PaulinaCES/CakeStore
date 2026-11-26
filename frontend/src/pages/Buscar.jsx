import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Buscador } from '../components/Buscador.jsx';
import { Campo } from '../components/Campo.jsx';
import { Boton } from '../components/Boton.jsx';
import { Paginacion } from '../components/Paginacion.jsx';
import { ProductoCard } from '../components/ProductoCard.jsx';
import { PasteleriaCard } from '../components/PasteleriaCard.jsx';
import { EsqueletoTarjetas } from '../components/Spinner.jsx';
import { EstadoVacio } from '../components/EstadoVacio.jsx';
import { Modal } from '../components/Modal.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { catalogoApi, geoApi, pasteleriasApi, productosApi } from '../services/endpoints.js';

const PESTANAS = [
  { clave: 'todo', texto: 'Todo' },
  { clave: 'pastelerias', texto: 'Pastelerias' },
  { clave: 'productos', texto: 'Productos' },
];

const ORDENES = [
  { valor: 'relevancia', texto: 'Relevancia' },
  { valor: 'precio_asc', texto: 'Precio: menor a mayor' },
  { valor: 'precio_desc', texto: 'Precio: mayor a menor' },
  { valor: 'calificacion', texto: 'Mejor calificadas' },
  { valor: 'novedad', texto: 'Mas recientes' },
];

/** Resultados de busqueda con filtros combinados. */
export function Buscar() {
  const [parametros, setParametros] = useSearchParams();
  const toast = useToast();
  const { reemplazarCon } = useCart();

  const q = parametros.get('q') || '';
  const [pestana, setPestana] = useState('todo');
  const [paginaPastelerias, setPaginaPastelerias] = useState(1);
  const [paginaProductos, setPaginaProductos] = useState(1);
  const [conflicto, setConflicto] = useState(null);

  const [filtros, setFiltros] = useState({
    categoria: parametros.get('categoria') || '',
    orden: parametros.get('orden') || 'relevancia',
    precio_max: parametros.get('precio_max') || '',
    tipo: parametros.get('tipo') || '',
    municipio: parametros.get('municipio') || '',
    calificacion_min: parametros.get('calificacion_min') || '',
  });

  const { datos: categorias } = useApi(() => catalogoApi.categorias(), []);
  const { datos: localidades } = useApi(() => geoApi.localidades(), []);

  const consultaPastelerias = useMemo(
    () => ({
      busqueda: q || undefined,
      categoria: filtros.categoria || undefined,
      orden: filtros.orden === 'novedad' ? 'recientes' : filtros.orden,
      precio_max: filtros.precio_max || undefined,
      tipo: filtros.tipo || undefined,
      municipio: filtros.municipio || undefined,
      calificacion_min: filtros.calificacion_min || undefined,
      pagina: paginaPastelerias,
      limite: 8,
    }),
    [q, filtros, paginaPastelerias]
  );

  const consultaProductos = useMemo(
    () => ({
      busqueda: q || undefined,
      categoria: filtros.categoria || undefined,
      orden: filtros.orden,
      precio_max: filtros.precio_max || undefined,
      municipio: filtros.municipio || undefined,
      tipo: filtros.tipo || undefined,
      pagina: paginaProductos,
      limite: 12,
    }),
    [q, filtros, paginaProductos]
  );

  const { datos: resPastelerias, cargando: cargandoPastelerias } = useApi(
    () => pasteleriasApi.listar(consultaPastelerias),
    [JSON.stringify(consultaPastelerias)],
    { valorInicial: { pastelerias: [], paginacion: null } }
  );

  const { datos: resProductos, cargando: cargandoProductos } = useApi(
    () => productosApi.listar(consultaProductos),
    [JSON.stringify(consultaProductos)],
    { valorInicial: { productos: [], paginacion: null } }
  );

  const actualizarFiltro = (clave, valor) => {
    setFiltros((actual) => ({ ...actual, [clave]: valor }));
    setPaginaPastelerias(1);
    setPaginaProductos(1);
  };

  const limpiarFiltros = () => {
    setFiltros({ categoria: '', orden: 'relevancia', precio_max: '', tipo: '', municipio: '', calificacion_min: '' });
    setPaginaPastelerias(1);
    setPaginaProductos(1);
    setParametros(q ? { q } : {});
  };

  const hayFiltros = Object.entries(filtros).some(([clave, valor]) => clave !== 'orden' && valor);

  return (
    <div className="contenedor seccion">
      <div className="seccion__encabezado">
        <div>
          <span className="eyebrow">Buscador</span>
          <h1 style={{ fontSize: '2rem' }}>
            {q ? `Resultados para "${q}"` : 'Explora todo el directorio'}
          </h1>
          <p>Combina filtros de categoria, localidad, precio y calificacion.</p>
        </div>
      </div>

      <div className="espaciado-abajo" style={{ maxWidth: 620 }}>
        <Buscador valorInicial={q} onEnviar={(texto) => setParametros(texto ? { q: texto } : {})} />
      </div>

      <div className="rejilla-con-filtros">
        <aside className="filtros">
          <div className="panel panel--compacto">
            <div className="filtros__grupo">
              <h4>Categoria</h4>
              <Campo>
                <select className="select" value={filtros.categoria} onChange={(e) => actualizarFiltro('categoria', e.target.value)}>
                  <option value="">Todas</option>
                  {(categorias?.categorias || []).map((categoria) => (
                    <option key={categoria.id} value={categoria.slug}>
                      {categoria.nombre}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>

            <div className="filtros__grupo">
              <h4>Ordenar por</h4>
              <Campo>
                <select className="select" value={filtros.orden} onChange={(e) => actualizarFiltro('orden', e.target.value)}>
                  {ORDENES.map((orden) => (
                    <option key={orden.valor} value={orden.valor}>
                      {orden.texto}
                    </option>
                  ))}
                </select>
              </Campo>
            </div>

            <div className="filtros__grupo">
              <h4>Localidad</h4>
              <Campo>
                <select className="select" value={filtros.municipio} onChange={(e) => actualizarFiltro('municipio', e.target.value)}>
                  <option value="">Todas</option>
                  {(localidades?.localidades || []).map((localidad) => (
                    <option key={`${localidad.municipio}-${localidad.estado_geo}`} value={localidad.municipio}>
                      {localidad.municipio} ({localidad.pastelerias})
                    </option>
                  ))}
                </select>
              </Campo>
            </div>

            <div className="filtros__grupo">
              <h4>Tipo de negocio</h4>
              <Campo>
                <select className="select" value={filtros.tipo} onChange={(e) => actualizarFiltro('tipo', e.target.value)}>
                  <option value="">Todos</option>
                  <option value="comercial">Comercial</option>
                  <option value="independiente">Independiente</option>
                </select>
              </Campo>
            </div>

            <div className="filtros__grupo">
              <h4>Precio maximo</h4>
              <Campo ayuda="Pesos mexicanos">
                <input
                  className="input"
                  type="number"
                  min="0"
                  step="10"
                  placeholder="Ej. 350"
                  value={filtros.precio_max}
                  onChange={(e) => actualizarFiltro('precio_max', e.target.value)}
                />
              </Campo>
            </div>

            <div className="filtros__grupo">
              <h4>Calificacion minima</h4>
              <Campo>
                <select
                  className="select"
                  value={filtros.calificacion_min}
                  onChange={(e) => actualizarFiltro('calificacion_min', e.target.value)}
                >
                  <option value="">Cualquiera</option>
                  <option value="3">3 estrellas o mas</option>
                  <option value="4">4 estrellas o mas</option>
                  <option value="4.5">4.5 estrellas o mas</option>
                </select>
              </Campo>
            </div>

            {hayFiltros ? (
              <Boton variante="contorno" tamano="sm" bloque onClick={limpiarFiltros} icono="cerrar">
                Limpiar filtros
              </Boton>
            ) : null}
          </div>
        </aside>

        <div>
          <div className="pestanas">
            {PESTANAS.map((opcion) => (
              <button
                key={opcion.clave}
                type="button"
                className={`pestana ${pestana === opcion.clave ? 'pestana--activa' : ''}`}
                onClick={() => setPestana(opcion.clave)}
              >
                {opcion.texto}
              </button>
            ))}
          </div>

          {(pestana === 'todo' || pestana === 'pastelerias') ? (
            <section className="mb-24">
              {pestana === 'todo' ? <h3 className="espaciado-abajo">Pastelerias</h3> : null}
              {cargandoPastelerias ? (
                <EsqueletoTarjetas cantidad={4} alto={300} />
              ) : (resPastelerias?.pastelerias || []).length === 0 ? (
                <EstadoVacio titulo="Sin pastelerias" mensaje="Prueba con otra palabra o cambia los filtros." />
              ) : (
                <>
                  <div className="rejilla rejilla--3">
                    {(resPastelerias?.pastelerias || []).map((pasteleria) => (
                      <PasteleriaCard key={pasteleria.id} pasteleria={pasteleria} />
                    ))}
                  </div>
                  <Paginacion paginacion={resPastelerias?.paginacion} onCambiar={setPaginaPastelerias} />
                </>
              )}
            </section>
          ) : null}

          {(pestana === 'todo' || pestana === 'productos') ? (
            <section>
              {pestana === 'todo' ? <h3 className="espaciado-abajo">Productos</h3> : null}
              {cargandoProductos ? (
                <EsqueletoTarjetas cantidad={8} />
              ) : (resProductos?.productos || []).length === 0 ? (
                <EstadoVacio titulo="Sin productos" mensaje="Prueba con otra palabra o cambia los filtros." />
              ) : (
                <>
                  <div className="rejilla rejilla--3">
                    {(resProductos?.productos || []).map((producto) => (
                      <ProductoCard key={producto.id} producto={producto} onConflicto={(p, pasteleria) => setConflicto({ producto: p, pasteleria })} />
                    ))}
                  </div>
                  <Paginacion paginacion={resProductos?.paginacion} onCambiar={setPaginaProductos} />
                </>
              )}
            </section>
          ) : null}
        </div>
      </div>

      <Modal
        abierto={Boolean(conflicto)}
        titulo="Tu carrito es de otra pasteleria"
        onCerrar={() => setConflicto(null)}
        pie={
          <>
            <Boton variante="texto" onClick={() => setConflicto(null)}>
              Conservar carrito
            </Boton>
            <Boton
              variante="primario"
              onClick={() => {
                const resultado = reemplazarCon(conflicto.producto, 1);
                if (resultado.ok) {
                  toast.exito('Carrito reemplazado con el nuevo producto.');
                  setConflicto(null);
                }
              }}
            >
              Vaciar y agregar
            </Boton>
          </>
        }
      >
        <p>
          Tu carrito contiene productos de <strong>{conflicto?.pasteleria}</strong>. Cada pedido pertenece a
          una sola pasteleria. ¿Deseas vaciarlo y agregar "{conflicto?.producto?.nombre}"?
        </p>
      </Modal>
    </div>
  );
}

export default Buscar;
