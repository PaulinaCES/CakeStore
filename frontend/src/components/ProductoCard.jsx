import { Link } from 'react-router-dom';
import { FotoLocal } from './FotoLocal.jsx';
import { Insignia } from './Insignia.jsx';
import { Boton } from './Boton.jsx';
import { Icono } from './Iconos.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { disponibilidad, precio as fmtPrecio, porcentajeOferta, distancia as fmtDistancia } from '../utils/format.js';
import { AgendarPedidoButton } from './AgendarPedidoButton.jsx';
import { BotonCompararProducto } from './BotonCompararProducto.jsx';

/** Tarjeta de producto con accion de agregar al carrito. */
export function ProductoCard({ producto, onConflicto, soloLectura = false }) {
  const { agregar } = useCart();
  const toast = useToast();

  const disp = disponibilidad(producto);
  const oferta = porcentajeOferta(producto.precio, producto.precio_oferta);
  const agotado = producto.disponibilidad === 'agotado' || Number(producto.existencias ?? 0) <= 0;
  const pasteleria = producto.pasteleria || {};
  const soloCatalogo = soloLectura || pasteleria.tipo === 'comercial';

  const manejarAgregar = (evento) => {
    evento.preventDefault();
    evento.stopPropagation();
    const resultado = agregar(producto, 1);
    if (resultado.ok) {
      toast.exito(`"${producto.nombre}" se agrego al carrito.`);
      return;
    }
    if (resultado.motivo === 'otra_pasteleria') {
      onConflicto?.(producto, resultado.pasteleria);
      return;
    }
    toast.error('Este producto no tiene existencias disponibles.');
  };

  return (
    <article className="tarjeta tarjeta--enlace">
      <Link to={`/productos/${producto.id}`} className="tarjeta__media" aria-label={producto.nombre}>
        <FotoLocal src={producto.imagen_url} alt={producto.nombre} fallback="Sin foto" className="producto-card__foto" />
        {oferta ? <span className="etiqueta-flotante etiqueta-flotante--oferta">-{oferta}%</span> : null}
        {agotado ? <span className="etiqueta-flotante etiqueta-flotante--agotado">Agotado</span> : null}
      </Link>

      <div className="tarjeta__cuerpo">
        {producto.categoria?.nombre ? <span className="eyebrow">{producto.categoria.nombre}</span> : null}

        <h3>
          <Link to={`/productos/${producto.id}`} style={{ color: 'inherit' }}>
            {producto.nombre}
          </Link>
        </h3>

        {pasteleria.nombre ? (
          <Link
            to={`/pastelerias/${pasteleria.slug || pasteleria.id}`}
            className="texto-tenue"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Icono nombre="ubicacion" tamano={14} />
            {pasteleria.nombre}
          </Link>
        ) : null}

        {producto.ingredientes?.length ? (
          <p className="texto-tenue" style={{ margin: '7px 0', fontSize: '0.78rem', lineHeight: 1.35 }}>
            Ingredientes: {producto.ingredientes.slice(0, 4).map((item) => item.nombre || item).join(', ')}
            {producto.ingredientes.length > 4 ? '...' : ''}
          </p>
        ) : null}

        <div className="fila" style={{ gap: 8 }}>
          {oferta ? <span className="precio--tachado">{fmtPrecio(producto.precio)}</span> : null}
          <span className={`precio ${oferta ? 'precio--oferta' : ''}`}>
            {fmtPrecio(producto.precio_final ?? producto.precio)}
          </span>
        </div>

        <div className="fila" style={{ gap: 10, fontSize: '0.82rem' }}>
          {producto.tamano ? <span className="texto-tenue">{producto.tamano}</span> : null}
          {producto.porciones ? <span className="texto-tenue">· {producto.porciones}</span> : null}
          {pasteleria.distancia_km !== undefined && pasteleria.distancia_km !== null ? (
            <span className="texto-tenue">· {fmtDistancia(pasteleria.distancia_km)}</span>
          ) : null}
        </div>

        <div className="fila" style={{ justifyContent: 'space-between', marginTop: 'auto', paddingTop: 8 }}>
          <Insignia tono={disp.tono} delgada>
            {disp.texto}
          </Insignia>
          {!soloCatalogo ? (
            <div className="fila" style={{ gap: 7, flexWrap: 'wrap' }}>
              <Boton
                variante="suave"
                tamano="sm"
                icono="carrito"
                onClick={manejarAgregar}
                deshabilitado={agotado}
                aria-label={`Agregar ${producto.nombre} al carrito`}
              >
                {agotado ? 'Sin existencias' : 'Agregar al carrito'}
              </Boton>
              <AgendarPedidoButton producto={producto} pasteleria={pasteleria} />
            </div>
          ) : <span className="texto-tenue">Solo referencia</span>}
          <BotonCompararProducto producto={producto} />
        </div>
      </div>
    </article>
  );
}

export default ProductoCard;
