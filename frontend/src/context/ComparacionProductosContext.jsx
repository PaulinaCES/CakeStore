import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';

const ComparacionProductosContext = createContext(null);
const CLAVE = 'cake_store_productos_comparar';
const LIMITE = 3;

function leerSeleccion() {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) || '[]');
    return Array.isArray(datos)
      ? datos.filter((item) => Number.isInteger(Number(item?.id)) && Number(item.id) > 0).slice(0, LIMITE)
      : [];
  } catch {
    return [];
  }
}

export function ComparacionProductosProvider({ children }) {
  const [productos, setProductos] = useState(leerSeleccion);
  const productosRef = useRef(productos);

  useEffect(() => {
    productosRef.current = productos;
    localStorage.setItem(CLAVE, JSON.stringify(productos));
  }, [productos]);

  const actualizar = useCallback((siguiente) => {
    productosRef.current = siguiente;
    setProductos(siguiente);
  }, []);

  const agregar = useCallback((producto) => {
    const id = Number(producto?.id);
    if (!Number.isInteger(id) || id < 1) return { ok: false, motivo: 'producto_invalido' };

    const actuales = productosRef.current;
    if (actuales.some((item) => Number(item.id) === id)) return { ok: false, motivo: 'ya_agregado' };
    if (actuales.length >= LIMITE) return { ok: false, motivo: 'limite' };

    const siguiente = [
      ...actuales,
      {
        id,
        nombre: producto.nombre || 'Producto',
        pasteleria: producto.pasteleria?.nombre || '',
        imagen_url: producto.imagen_url || '',
      },
    ];
    actualizar(siguiente);
    return { ok: true };
  }, [actualizar]);

  const quitar = useCallback((id) => {
    actualizar(productosRef.current.filter((item) => Number(item.id) !== Number(id)));
  }, [actualizar]);

  const limpiar = useCallback(() => actualizar([]), [actualizar]);

  const valor = useMemo(
    () => ({ productos, ids: productos.map((item) => item.id), agregar, quitar, limpiar, limite: LIMITE }),
    [productos, agregar, quitar, limpiar]
  );

  return (
    <ComparacionProductosContext.Provider value={valor}>
      {children}
    </ComparacionProductosContext.Provider>
  );
}

export function useComparacionProductos() {
  const contexto = useContext(ComparacionProductosContext);
  if (!contexto) throw new Error('useComparacionProductos debe usarse dentro de ComparacionProductosProvider.');
  return contexto;
}
