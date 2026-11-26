import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { FotoLocal } from '../components/FotoLocal.jsx';
import { Insignia } from '../components/Insignia.jsx';
import { Modal } from '../components/Modal.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { useComparacionProductos } from '../context/ComparacionProductosContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { productosApi } from '../services/endpoints.js';
import { precio } from '../utils/format.js';

export function CompararProductos() {
  const { ids, quitar } = useComparacionProductos();
  const { agregar, reemplazarCon } = useCart();
  const toast = useToast();
  const [detalles, setDetalles] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState(null);
  const [conflicto, setConflicto] = useState(null);
  const claveIds = ids.join(',');

  useEffect(() => {
    let vigente = true;
    const idsActuales = claveIds ? claveIds.split(',').map(Number) : [];

    if (idsActuales.length === 0) {
      setDetalles([]);
      setError(null);
      setCargando(false);
      return () => { vigente = false; };
    }

    setCargando(true);
    setError(null);
    Promise.all(idsActuales.map((id) => productosApi.detalle(id)))
      .then((resultados) => {
        if (vigente) setDetalles(resultados);
      })
      .catch((fallo) => {
        if (vigente) {
          setDetalles([]);
          setError(fallo.message || 'No se pudieron cargar los datos actuales de comparación.');
        }
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => { vigente = false; };
  }, [claveIds]);

  const precios = detalles.map(({ producto }) => Number(producto.precio_final ?? producto.precio));
  const calificaciones = detalles.map(({ pasteleria }) => Number(pasteleria.calificacion_promedio ?? 0));
  const precioMinimo = precios.length ? Math.min(...precios) : null;
  const mejorCalificacion = Math.max(0, ...calificaciones);
  const calificacionDisponible = mejorCalificacion > 0;

  const agregarAlCarrito = (detalle) => {
    const { producto, pasteleria } = detalle;
    if (pasteleria.tipo === 'comercial') {
      toast.info('Los catálogos comerciales son solo de referencia y no aceptan pedidos.');
      return;
    }

    const resultado = agregar({ ...producto, pasteleria }, 1);
    if (resultado.ok) {
      toast.exito(`"${producto.nombre}" se agregó al carrito.`);
    } else if (resultado.motivo === 'otra_pasteleria') {
      setConflicto({ producto: { ...producto, pasteleria }, pasteleriaActual: resultado.pasteleria });
    } else {
      toast.error('Este producto no tiene existencias disponibles.');
    }
  };

  const filas = useMemo(() => detalles.map(({ producto, pasteleria }) => ({
    producto,
    pasteleria,
    precio: Number(producto.precio_final ?? producto.precio),
    calificacion: Number(pasteleria.calificacion_promedio ?? 0),
  })), [detalles]);

  if (cargando) return <div className="contenedor seccion"><Spinner centro /></div>;

  return (
    <div className="contenedor seccion">
      <span className="eyebrow">Comparación de productos</span>
      <h1>Compara hasta 3 productos</h1>
      <p className="texto-suave">Los precios, fotos y calificaciones se consultan en CakeStore al abrir esta tabla.</p>

      {error ? <p className="aviso aviso--error" role="alert">{error}</p> : null}
      {!error && filas.length < 2 ? (
        <div className="estado-vacio">
          <h2>Selecciona al menos 2 productos</h2>
          <p>Busca productos y pulsa «Comparar». Puedes elegir hasta 3.</p>
          <Boton variante="primario" a="/productos">Ver productos</Boton>
        </div>
      ) : null}

      {!error && filas.length >= 2 ? (
        <div className="tabla-envoltura">
          <table className="tabla tabla-comparar tabla-comparar-productos">
            <thead>
              <tr>
                <th scope="col">Característica</th>
                {filas.map(({ producto, pasteleria }) => (
                  <th scope="col" key={producto.id}>
                    <Link to={`/productos/${producto.id}`}>{producto.nombre}</Link>
                    <button
                      type="button"
                      className="comparar-producto__quitar"
                      aria-label={`Quitar ${producto.nombre} de la comparación`}
                      onClick={() => quitar(producto.id)}
                    >
                      Quitar ×
                    </button>
                    <span className="texto-tenue comparar-producto__tienda">{pasteleria.nombre}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Foto</th>
                {filas.map(({ producto }) => (
                  <td key={producto.id}>
                    <FotoLocal src={producto.imagen_url} alt={producto.nombre} fallback="Sin foto" className="comparar-producto__foto" />
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Pastelería</th>
                {filas.map(({ producto, pasteleria }) => (
                  <td key={producto.id}>
                    <Link to={`/pastelerias/${pasteleria.slug || pasteleria.id}`}>{pasteleria.nombre}</Link>
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Precio</th>
                {filas.map(({ producto, precio: valor }) => (
                  <td key={producto.id}>
                    <strong>{precio(valor)}</strong>
                    {valor === precioMinimo ? <Insignia tono="exito">Más barato</Insignia> : null}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Descripción</th>
                {filas.map(({ producto }) => <td key={producto.id}>{producto.descripcion || 'Sin descripción'}</td>)}
              </tr>
              <tr>
                <th scope="row">Calificación</th>
                {filas.map(({ producto, calificacion }) => (
                  <td key={producto.id}>
                    {calificacion > 0 ? `${calificacion.toFixed(1)} / 5` : 'Sin calificaciones'}
                    {calificacionDisponible && calificacion === mejorCalificacion ? (
                      <Insignia tono="marca">Mejor calificada</Insignia>
                    ) : null}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Ciudad</th>
                {filas.map(({ producto, pasteleria }) => (
                  <td key={producto.id}>
                    {[pasteleria.municipio, pasteleria.estado_geo].filter(Boolean).join(', ') || 'Sin ciudad registrada'}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row">Acción</th>
                {filas.map((detalle) => (
                  <td key={detalle.producto.id}>
                    {detalle.pasteleria.tipo === 'comercial' ? (
                      <Insignia tono="info">Solo referencia</Insignia>
                    ) : (
                      <Boton
                        variante="primario"
                        tamano="sm"
                        onClick={() => agregarAlCarrito(detalle)}
                        deshabilitado={Number(detalle.producto.existencias) <= 0}
                      >
                        Agregar al carrito
                      </Boton>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      ) : null}

      {!calificacionDisponible && filas.length >= 2 ? (
        <p className="texto-tenue">Aún no hay calificaciones verificadas para estos productos; no se asignó una ganadora.</p>
      ) : null}

      <Modal
        abierto={Boolean(conflicto)}
        titulo="Tu carrito es de otra pastelería"
        onCerrar={() => setConflicto(null)}
        pie={
          <>
            <Boton variante="texto" onClick={() => setConflicto(null)}>Conservar carrito</Boton>
            <Boton
              variante="primario"
              onClick={() => {
                const resultado = reemplazarCon(conflicto.producto, 1);
                if (resultado.ok) {
                  toast.exito('Carrito reemplazado con el nuevo producto.');
                  setConflicto(null);
                } else {
                  toast.error('Este producto no tiene existencias disponibles.');
                }
              }}
            >
              Vaciar y agregar
            </Boton>
          </>
        }
      >
        <p>
          Tu carrito contiene productos de <strong>{conflicto?.pasteleriaActual}</strong>. Los pedidos se registran
          por pastelería. ¿Quieres vaciarlo y agregar «{conflicto?.producto?.nombre}»?
        </p>
      </Modal>
    </div>
  );
}

export default CompararProductos;
