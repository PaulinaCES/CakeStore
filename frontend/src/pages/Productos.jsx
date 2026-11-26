import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Buscador } from '../components/Buscador.jsx';
import { Campo } from '../components/Campo.jsx';
import { Boton } from '../components/Boton.jsx';
import { Paginacion } from '../components/Paginacion.jsx';
import { ProductoCard } from '../components/ProductoCard.jsx';
import { EsqueletoTarjetas } from '../components/Spinner.jsx';
import { EstadoVacio } from '../components/EstadoVacio.jsx';
import { Modal } from '../components/Modal.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { catalogoApi, productosApi } from '../services/endpoints.js';

/** Catalogo de productos con filtros. */
export function Productos() {
  const [parametros, setParametros] = useSearchParams();
  const toast = useToast();
  const { reemplazarCon } = useCart();

  const [pagina, setPagina] = useState(1);
  const [conflicto, setConflicto] = useState(null);

  const [filtros, setFiltros] = useState({
    busqueda: parametros.get('q') || '',
    categoria: parametros.get('categoria') || '',
    orden: parametros.get('orden') || 'relevancia',
    precio_min: parametros.get('precio_min') || '',
    precio_max: parametros.get('precio_max') || '',
    solo_disponibles: parametros.get('solo_disponibles') || '',
    disponible_hoy: parametros.get('disponible_hoy') || '',
  });

  const { datos: categorias } = useApi(() => catalogoApi.categorias(), []);

  const consulta = useMemo(
    () => ({
      busqueda: filtros.busqueda || undefined,
      categoria: filtros.categoria || undefined,
      orden: filtros.orden,
      precio_min: filtros.precio_min || undefined,
      precio_max: filtros.precio_max || undefined,
      solo_disponibles: filtros.solo_disponibles || undefined,
      disponible_hoy: filtros.disponible_hoy || undefined,
      pagina,
      limite: 12,
    }),
    [filtros, pagina]
  );

  const { datos, cargando } = useApi(() => productosApi.listar(consulta), [JSON.stringify(consulta)], {
    valorInicial: { productos: [], paginacion: null },
  });

  const actualizar = (clave, valor) => {
    setFiltros((actual) => ({ ...actual, [clave]: valor }));
    setPagina(1);
  };

  const limpiar = () => {
    setFiltros({ busqueda: '', categoria: '', orden: 'relevancia', precio_min: '', precio_max: '', solo_disponibles: '', disponible_hoy: '' });
    setParametros({});
    setPagina(1);
  };

  const productos = datos?.productos || [];
  const hayFiltros = Object.entries(filtros).some(([clave, valor]) => !['orden', 'busqueda'].includes(clave) && valor);

  return (
    <div className="contenedor seccion">
      <div className="seccion__encabezado">
        <div>
          <span className="eyebrow">Catalogo</span>
          <h1 style={{ fontSize: '2rem' }}>Productos disponibles</h1>
          <p>Precios en pesos mexicanos, con tamano, porciones, ingredientes y alergenos.</p>
        </div>
      </div>

      <div className="espaciado-abajo" style={{ maxWidth: 620 }}>
        <Buscador
          valorInicial={filtros.busqueda}
          onEnviar={(texto) => actualizar('busqueda', texto)}
          placeholder="Busca un pastel, postre o pan..."
        />
      </div>

      <div className="chips espaciado-abajo">
        <button type="button" className={`chip ${!filtros.categoria ? 'chip--activa' : ''}`} onClick={() => actualizar('categoria', '')}>
          Todas
        </button>
        {(categorias?.categorias || []).map((categoria) => (
          <button
            key={categoria.id}
            type="button"
            className={`chip ${filtros.categoria === categoria.slug ? 'chip--activa' : ''}`}
            onClick={() => actualizar('categoria', categoria.slug)}
          >
            {categoria.nombre}
          </button>
        ))}
      </div>

      <div className="barra-filtros">
        <Campo etiqueta="Ordenar">
          <select className="select" value={filtros.orden} onChange={(e) => actualizar('orden', e.target.value)}>
            <option value="relevancia">Relevancia</option>
            <option value="populares">Mas vendidos</option>
            <option value="precio_asc">Precio: menor</option>
            <option value="precio_desc">Precio: mayor</option>
            <option value="novedad">Novedades</option>
            <option value="nombre">Nombre (A-Z)</option>
          </select>
        </Campo>

        <Campo etiqueta="Precio minimo">
          <input
            className="input"
            type="number"
            min="0"
            placeholder="0"
            value={filtros.precio_min}
            onChange={(e) => actualizar('precio_min', e.target.value)}
          />
        </Campo>

        <Campo etiqueta="Precio maximo">
          <input
            className="input"
            type="number"
            min="0"
            placeholder="Sin limite"
            value={filtros.precio_max}
            onChange={(e) => actualizar('precio_max', e.target.value)}
          />
        </Campo>

        <Campo etiqueta="Disponibilidad">
          <select className="select" value={filtros.solo_disponibles} onChange={(e) => actualizar('solo_disponibles', e.target.value)}>
            <option value="">Todos</option>
            <option value="true">Solo con existencias</option>
          </select>
        </Campo>

        <Campo etiqueta="Hoy">
          <select className="select" value={filtros.disponible_hoy} onChange={(e) => actualizar('disponible_hoy', e.target.value)}>
            <option value="">Cualquiera</option>
            <option value="true">Disponible hoy</option>
          </select>
        </Campo>

        {hayFiltros ? (
          <Boton variante="texto" onClick={limpiar} icono="cerrar">
            Limpiar
          </Boton>
        ) : null}
      </div>

      <div className="resultado-barra">
        <span className="texto-tenue">
          {cargando ? 'Cargando...' : `${datos?.paginacion?.total ?? productos.length} productos`}
        </span>
      </div>

      {cargando ? (
        <EsqueletoTarjetas cantidad={8} />
      ) : productos.length === 0 ? (
        <EstadoVacio
          titulo="Sin productos"
          mensaje="No hay productos que coincidan con los filtros seleccionados."
          accion={
            <Boton variante="contorno" onClick={limpiar}>
              Limpiar filtros
            </Boton>
          }
        />
      ) : (
        <>
          <div className="rejilla rejilla--4">
            {productos.map((producto) => (
              <ProductoCard key={producto.id} producto={producto} onConflicto={(p, pasteleria) => setConflicto({ producto: p, pasteleria })} />
            ))}
          </div>
          <Paginacion paginacion={datos?.paginacion} onCambiar={setPagina} />
        </>
      )}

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

export default Productos;
