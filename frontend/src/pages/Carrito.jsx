import { Link } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { precio } from '../utils/format.js';
import { FotoLocal } from '../components/FotoLocal.jsx';
import { Icono } from '../components/Iconos.jsx';

export function Carrito() {
  const { items, total, actualizarCantidad, quitar, pasteleriaNombre, envioBase, vaciar } = useCart();
  const { autenticado } = useAuth();

  if (!items.length) {
    return (
      <div className="contenedor seccion">
        <div className="estado-vacio">
          <h1>Tu carrito esta vacio</h1>
          <Link className="btn btn--primario" to="/productos">Ver productos</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="contenedor seccion">
      <h1>Carrito</h1>
      <p className="texto-suave">Pedido para <strong>{pasteleriaNombre}</strong></p>
      <div className="carrito-rejilla">
        <section>
          {items.map((item) => (
            <div className="linea-carrito" key={item.producto_id}>
              <Link to={`/productos/${item.producto_id}`} className="linea-carrito__media">
                <FotoLocal src={item.imagen_url} alt={item.nombre} fallback="Sin foto" />
              </Link>
              <div>
                <h3><Link to={`/productos/${item.producto_id}`}>{item.nombre}</Link></h3>
                <div className="texto-suave">{precio(item.precio)} c/u</div>
                {item.tamano || item.porciones ? (
                  <div className="texto-tenue">{[item.tamano, item.porciones].filter(Boolean).join(' · ')}</div>
                ) : null}
                <Boton variante="texto" tamano="sm" icono="basura" onClick={() => quitar(item.producto_id)}>
                  Quitar
                </Boton>
              </div>
              <div className="cantidad-control" aria-label={`Cantidad de ${item.nombre}`}>
                <button
                  type="button"
                  aria-label={`Quitar una unidad de ${item.nombre}`}
                  onClick={() => actualizarCantidad(item.producto_id, item.cantidad - 1)}
                >
                  <Icono nombre="menos" tamano={15} />
                </button>
                <span aria-live="polite">{item.cantidad}</span>
                <button
                  type="button"
                  aria-label={`Agregar una unidad de ${item.nombre}`}
                  disabled={item.cantidad >= item.existencias}
                  onClick={() => actualizarCantidad(item.producto_id, item.cantidad + 1)}
                >
                  <Icono nombre="mas" tamano={15} />
                </button>
              </div>
              <strong>{precio(item.precio * item.cantidad)}</strong>
            </div>
          ))}
        </section>
        <aside className="resumen-compra">
          <h2>Resumen</h2>
          <p>Subtotal: <strong>{precio(total)}</strong></p>
          <p>Envío estimado: <strong>{precio(envioBase)}</strong> (se aplica si eliges domicilio)</p>
          <h3>Total sin envío: {precio(total)}</h3>
          {autenticado ? <Boton variante="primario" a="/checkout">Continuar pedido</Boton> : <Boton variante="primario" a="/login">Iniciar sesion para pedir</Boton>}
          <div style={{ marginTop: 10 }}><Boton variante="texto" onClick={vaciar}>Vaciar carrito</Boton></div>
          <p className="texto-tenue">La existencia se vuelve a validar al registrar el pedido. No se procesa ningún pago en línea.</p>
        </aside>
      </div>
    </div>
  );
}

export default Carrito;
