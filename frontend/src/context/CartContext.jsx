import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const CartContext = createContext(null);
const CLAVE = 'cake_store_carrito';

function leerCarrito() {
  try {
    const crudo = localStorage.getItem(CLAVE);
    const datos = crudo ? JSON.parse(crudo) : { items: [] };
    return Array.isArray(datos.items) ? datos : { items: [] };
  } catch {
    return { items: [] };
  }
}

function itemDeProducto(producto, cantidad, existencias) {
  const pasteleria = producto.pasteleria || {};
  const productoId = producto.id ?? producto.producto_id;

  return {
    producto_id: productoId,
    nombre: producto.nombre,
    precio: Number(producto.precio_final ?? producto.precio),
    precio_normal: Number(producto.precio),
    imagen_url: producto.imagen_url,
    tamano: producto.tamano,
    porciones: producto.porciones,
    existencias,
    pasteleria_id: pasteleria.id ?? producto.pasteleria_id,
    pasteleria_nombre: pasteleria.nombre ?? producto.pasteleria_nombre,
    pasteleria_slug: pasteleria.slug ?? producto.pasteleria_slug,
    envio_base: Number(pasteleria.envio_base ?? producto.envio_base ?? 0),
    cantidad: Math.min(Math.max(1, Math.floor(Number(cantidad) || 1)), existencias),
  };
}

/**
 * Carrito de compras persistente.
 *
 * Regla del backend: un pedido pertenece a UNA sola pasteleria. Por eso el
 * carrito guarda productos de un unico establecimiento; si el usuario agrega
 * un producto de otra pasteleria se le pide confirmar para reemplazar.
 */
export function CartProvider({ children }) {
  const [items, setItems] = useState(() => leerCarrito().items);
  const itemsRef = useRef(items);

  useEffect(() => {
    itemsRef.current = items;
    localStorage.setItem(CLAVE, JSON.stringify({ items }));
  }, [items]);

  const publicarItems = useCallback((siguientes) => {
    itemsRef.current = siguientes;
    setItems(siguientes);
  }, []);

  const pasteleriaId = items.length > 0 ? items[0].pasteleria_id : null;
  const pasteleriaNombre = items.length > 0 ? items[0].pasteleria_nombre : null;

  const agregar = useCallback((producto, cantidad = 1) => {
    const existencias = Number(producto.existencias ?? 0);
    if (existencias <= 0) return { ok: false, motivo: 'sin_existencias' };

    const actuales = itemsRef.current;
    const tiendaId = producto.pasteleria?.id ?? producto.pasteleria_id;
    if (actuales.length > 0 && Number(actuales[0].pasteleria_id) !== Number(tiendaId)) {
      return { ok: false, motivo: 'otra_pasteleria', pasteleria: actuales[0].pasteleria_nombre };
    }

    const productoId = Number(producto.id ?? producto.producto_id);
    const unidades = Math.max(1, Math.floor(Number(cantidad) || 1));
    const existente = actuales.find((item) => Number(item.producto_id) === productoId);
    const siguientes = existente
      ? actuales.map((item) => Number(item.producto_id) === productoId
        ? { ...item, existencias, cantidad: Math.min(item.cantidad + unidades, existencias) }
        : item)
      : [...actuales, itemDeProducto(producto, unidades, existencias)];

    publicarItems(siguientes);
    return { ok: true };
  }, [publicarItems]);

  const reemplazarCon = useCallback((producto, cantidad = 1) => {
    const existencias = Number(producto.existencias ?? 0);
    if (existencias <= 0) return { ok: false, motivo: 'sin_existencias' };
    publicarItems([itemDeProducto(producto, cantidad, existencias)]);
    return { ok: true };
  }, [publicarItems]);

  const actualizarCantidad = useCallback((productoId, cantidad) => {
    const actuales = itemsRef.current;
    const nuevaCantidad = Math.floor(Number(cantidad));
    if (!Number.isFinite(nuevaCantidad)) return;
    if (nuevaCantidad <= 0) {
      publicarItems(actuales.filter((item) => Number(item.producto_id) !== Number(productoId)));
      return;
    }

    const siguientes = actuales.map((item) =>
      Number(item.producto_id) === Number(productoId)
        ? { ...item, cantidad: Math.min(nuevaCantidad, item.existencias) }
        : item
    );
    publicarItems(siguientes);
  }, [publicarItems]);

  const quitar = useCallback((productoId) => {
    publicarItems(itemsRef.current.filter((item) => Number(item.producto_id) !== Number(productoId)));
  }, [publicarItems]);

  const vaciar = useCallback(() => publicarItems([]), [publicarItems]);

  const total = useMemo(
    () => items.reduce((acumulado, item) => acumulado + item.precio * item.cantidad, 0),
    [items]
  );

  const cantidadTotal = useMemo(
    () => items.reduce((acumulado, item) => acumulado + item.cantidad, 0),
    [items]
  );

  const valor = useMemo(
    () => ({
      items,
      pasteleriaId,
      pasteleriaNombre,
      envioBase: items.length > 0 ? Number(items[0].envio_base ?? 0) : 0,
      total,
      cantidadTotal,
      agregar,
      reemplazarCon,
      actualizarCantidad,
      quitar,
      vaciar,
    }),
    [items, pasteleriaId, pasteleriaNombre, total, cantidadTotal, agregar, reemplazarCon, actualizarCantidad, quitar, vaciar]
  );

  return <CartContext.Provider value={valor}>{children}</CartContext.Provider>;
}

export function useCart() {
  const contexto = useContext(CartContext);
  if (!contexto) throw new Error('useCart debe usarse dentro de <CartProvider>.');
  return contexto;
}

export default CartContext;
