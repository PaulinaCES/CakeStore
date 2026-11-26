import { useParams } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { FotoLocal } from '../components/FotoLocal.jsx';
import { Insignia } from '../components/Insignia.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { productosApi } from '../services/endpoints.js';
import { disponibilidad, precio } from '../utils/format.js';
import { AgendarPedidoButton } from '../components/AgendarPedidoButton.jsx';
import { BotonCompararProducto } from '../components/BotonCompararProducto.jsx';

export function ProductoDetalle() {
  const { id } = useParams();
  const toast = useToast();
  const { agregar } = useCart();
  const { datos, cargando, error } = useApi(() => productosApi.detalle(id), [id], { valorInicial: null });

  if (cargando) return <div className="contenedor seccion"><Spinner centro /></div>;
  if (error || !datos?.producto) return <div className="contenedor seccion"><p className="aviso aviso--error">No se pudo cargar el producto.</p></div>;

  const producto = datos.producto;
  const pasteleria = datos.pasteleria;
  const estado = disponibilidad(producto);

  const agregarAlCarrito = () => {
    const resultado = agregar({ ...producto, pasteleria: { id: pasteleria.id, nombre: pasteleria.nombre, slug: pasteleria.slug, envio_base: pasteleria.envio_base } }, 1);
    if (resultado.ok) toast.exito('Producto agregado al carrito.');
    else if (resultado.motivo === 'otra_pasteleria') toast.info(`Tu carrito contiene productos de ${resultado.pasteleria}. Cada pedido pertenece a una sola pastelería.`);
    else toast.error('El producto no tiene existencias disponibles.');
  };

  return (
    <div className="contenedor seccion">
      <div className="rejilla rejilla--2">
        <FotoLocal src={producto.imagen_url} alt={producto.nombre} fallback="Sin foto" className="producto-detalle__foto" />
        <div>
          <span className="eyebrow">{producto.categoria || 'Pasteleria'}</span>
          <h1>{producto.nombre}</h1>
          <p className="texto-suave">{producto.descripcion}</p>
          <h2 className="precio">{precio(producto.precio_final)}</h2>
          <Insignia tono={estado.tono}>{estado.texto}</Insignia>
          <p><strong>Pasteleria:</strong> {pasteleria.nombre}</p>
          {producto.tamano ? <p><strong>Tamano:</strong> {producto.tamano}</p> : null}
          {producto.porciones ? <p><strong>Porciones:</strong> {producto.porciones}</p> : null}
          {producto.ingredientes?.length ? <p><strong>Ingredientes:</strong> {producto.ingredientes.map((item) => item.nombre).join(', ')}</p> : null}
          {producto.alergenos?.length ? <p><strong>Alergenos:</strong> {producto.alergenos.map((item) => item.nombre).join(', ')}</p> : null}
          <div className="fila" style={{ gap: 10, marginTop: 16 }}>
            {pasteleria.tipo === 'comercial' ? (
              <Insignia tono="info">Catálogo de referencia: no se aceptan pedidos</Insignia>
            ) : (
              <>
                <Boton variante="primario" icono="carrito" onClick={agregarAlCarrito} deshabilitado={estado.texto === 'Agotado'}>
                  Agregar al carrito
                </Boton>
                <AgendarPedidoButton producto={producto} pasteleria={pasteleria} />
              </>
            )}
            <Boton variante="contorno" a={`/pastelerias/${pasteleria.slug || pasteleria.id}`}>Ver pasteleria</Boton>
            <BotonCompararProducto producto={{ ...producto, pasteleria }} />
          </div>
        </div>
      </div>
    </div>
  );
}

export default ProductoDetalle;
