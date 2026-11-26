import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FotoLocal } from '../components/FotoLocal.jsx';
import { Estrellas } from '../components/Estrellas.jsx';
import { Insignia } from '../components/Insignia.jsx';
import { Boton } from '../components/Boton.jsx';
import { ProductoCard } from '../components/ProductoCard.jsx';
import { Modal } from '../components/Modal.jsx';
import { MapaPastelerias } from '../components/MapaPastelerias.jsx';
import { Spinner } from '../components/Spinner.jsx';
import { EstadoVacio } from '../components/EstadoVacio.jsx';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { pasteleriasApi } from '../services/endpoints.js';
import {
  precio as fmtPrecio,
  distancia as fmtDistancia,
  direccionCompleta,
  fecha,
  DIAS_SEMANA,
} from '../utils/format.js';

const CLAVE_COMPARAR = 'cake_store_comparar';

function leerComparar() {
  try {
    const crudo = localStorage.getItem(CLAVE_COMPARAR);
    const datos = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(datos) ? datos.map((valor) => Number(valor)).filter((valor) => Number.isFinite(valor)) : [];
  } catch {
    return [];
  }
}

/** Ficha completa de una pasteleria con productos, horarios, resenas y mapa. */
export function PasteleriaDetalle() {
  const { idOrSlug } = useParams();
  const toast = useToast();
  const { usuario } = useAuth();
  const { reemplazarCon } = useCart();

  const [conflicto, setConflicto] = useState(null);
  const [idsComparar, setIdsComparar] = useState(() => leerComparar());

  const coords = usuario?.lat && usuario?.lng ? { lat: Number(usuario.lat), lng: Number(usuario.lng) } : null;

  const { datos, cargando, error } = useApi(
    () => pasteleriasApi.detalle(idOrSlug, coords ? { lat: coords.lat, lng: coords.lng } : undefined),
    [idOrSlug, coords?.lat, coords?.lng],
    { valorInicial: null }
  );

  const pasteleria = datos?.pasteleria || null;
  const productos = datos?.productos || [];
  const resenas = datos?.resenas || [];
  const categorias = datos?.categorias || [];

  const horarios = useMemo(() => {
    const lista = pasteleria?.horarios || [];
    return [...lista].sort((a, b) => a.dia_semana - b.dia_semana);
  }, [pasteleria]);

  if (cargando) {
    return (
      <div className="contenedor seccion">
        <Spinner centro />
      </div>
    );
  }

  if (error || !pasteleria) {
    return (
      <div className="contenedor seccion">
        <EstadoVacio
          titulo="Pasteleria no disponible"
          mensaje="No pudimos cargar esta pasteleria. Puede que ya no exista o no este publicada."
          icono="torta"
          accion={
            <Boton variante="contorno" a="/pastelerias">
              Ver directorio
            </Boton>
          }
        />
      </div>
    );
  }

  const diaHoy = new Date().getDay();
  const enComparacion = idsComparar.includes(Number(pasteleria.id));

  const rangoPrecios = (() => {
    const min = pasteleria.precio_minimo;
    const max = pasteleria.precio_maximo;
    if (min == null && max == null) return 'Sin precios publicados';
    if (min != null && max != null && Number(min) !== Number(max)) {
      return `${fmtPrecio(min)} - ${fmtPrecio(max)}`;
    }
    return `Desde ${fmtPrecio(min ?? max)}`;
  })();

  const alternarComparar = () => {
    const id = Number(pasteleria.id);
    const actuales = leerComparar();
    if (actuales.includes(id)) {
      const siguiente = actuales.filter((valor) => valor !== id);
      localStorage.setItem(CLAVE_COMPARAR, JSON.stringify(siguiente));
      setIdsComparar(siguiente);
      toast.info('Se quito la pasteleria de la comparacion.');
      return;
    }
    if (actuales.length >= 4) {
      toast.error('Puedes comparar hasta 4 pastelerias al mismo tiempo.');
      return;
    }
    const siguiente = [...actuales, id];
    localStorage.setItem(CLAVE_COMPARAR, JSON.stringify(siguiente));
    setIdsComparar(siguiente);
    toast.exito('Se agrego la pasteleria a la comparacion.');
  };

  return (
    <div className="contenedor seccion">
      <div className="portada-detalle">
        <FotoLocal src={pasteleria.logo_url} alt={`Logotipo de ${pasteleria.nombre}`} fallback="Sin logo" className="pasteleria-detalle__logo" />
        <div className="portada-detalle__velo" />
        <div className="portada-detalle__texto">
          <div className="fila" style={{ gap: 12, alignItems: 'center' }}>
            <h1>{pasteleria.nombre}</h1>
          </div>
          <div className="fila" style={{ gap: 10, marginTop: 8 }}>
            <Estrellas valor={pasteleria.calificacion_promedio} tamano={16} />
            <span>
              {pasteleria.total_resenas > 0
                ? `${Number(pasteleria.calificacion_promedio).toFixed(1)} · ${pasteleria.total_resenas} ${
                    pasteleria.total_resenas === 1 ? 'resena' : 'resenas'
                  }`
                : 'Sin resenas todavia'}
            </span>
          </div>
        </div>
      </div>

      <div className="ficha-pasteleria">
        <div>
          {pasteleria.tipo === 'comercial' ? (
            <p className="aviso aviso--info">Catálogo de referencia: esta pastelería es solo para consultar. No se aceptan pedidos ni encargos en CakeStore.</p>
          ) : null}
          <div className="fila" style={{ gap: 8 }}>
            <Insignia tono={pasteleria.tipo === 'comercial' ? 'info' : 'marca'}>
              {pasteleria.tipo === 'comercial' ? 'Comercial' : 'Independiente'}
            </Insignia>
            {String(pasteleria.slug || '').startsWith('demo-') ? <Insignia tono="info">Negocio de demostración</Insignia> : null}
            <Insignia tono={pasteleria.abierto_ahora ? 'exito' : 'peligro'}>
              {pasteleria.abierto_ahora ? 'Abierto ahora' : 'Cerrado ahora'}
            </Insignia>
            {pasteleria.acepta_encargos ? <Insignia tono="alerta">Acepta encargos</Insignia> : null}
            {pasteleria.distancia_km != null ? (
              <Insignia delgada>{fmtDistancia(pasteleria.distancia_km)}</Insignia>
            ) : null}
          </div>

          {pasteleria.descripcion ? (
            <p style={{ marginTop: 14 }}>{pasteleria.descripcion}</p>
          ) : null}

          <div className="fila espaciado-arriba" style={{ gap: 10 }}>
            {pasteleria.ubicacion_exacta && pasteleria.lat && pasteleria.lng ? (
              <Boton
                variante="contorno"
                icono="ubicacion"
                a={`/mapa?lat=${pasteleria.lat}&lng=${pasteleria.lng}`}
              >
                Ver en el mapa
              </Boton>
            ) : null}
            {pasteleria.tipo !== 'comercial' && pasteleria.acepta_encargos ? (
              <Boton variante="primario" icono="calendario" a={`/encargos?pasteleria=${pasteleria.id}`}>
                Solicitar pastel personalizado
              </Boton>
            ) : null}
            <Boton
              variante={enComparacion ? 'suave' : 'contorno'}
              icono="comparar"
              onClick={alternarComparar}
            >
              {enComparacion ? 'Quitar de comparacion' : 'Comparar'}
            </Boton>
            {idsComparar.length > 0 ? (
              <Boton variante="texto" a="/comparar" iconoDerecha="flecha-derecha">
                Ver comparacion ({idsComparar.length})
              </Boton>
            ) : null}
          </div>

          {categorias.length > 0 ? (
            <div className="chips espaciado-arriba">
              {categorias.map((categoria) => (
                <Link key={categoria.id} className="chip" to={`/productos?categoria=${categoria.slug}`}>
                  {categoria.nombre} ({categoria.productos})
                </Link>
              ))}
            </div>
          ) : null}

          <h2 className="espaciado-arriba">Productos</h2>
          {productos.length === 0 ? (
            <EstadoVacio
              titulo="Sin productos"
              mensaje="Esta pasteleria aun no tiene productos publicados."
              icono="pastel"
            />
          ) : (
            <div className="rejilla rejilla--4">
              {productos.map((producto) => (
                <ProductoCard
                  key={producto.id}
                  producto={producto}
                  soloLectura={pasteleria.tipo === 'comercial'}
                  onConflicto={(item, nombrePasteleria) =>
                    setConflicto({ producto: item, pasteleria: nombrePasteleria })
                  }
                />
              ))}
            </div>
          )}

          <h2 className="espaciado-arriba">Resenas</h2>
          {resenas.length === 0 ? (
            <p className="texto-suave">Aun no hay resenas para esta pasteleria.</p>
          ) : (
            <div className="dato-lista">
              {resenas.map((resena) => (
                <article key={resena.id} className="panel panel--compacto">
                  <div className="fila" style={{ justifyContent: 'space-between' }}>
                    <Estrellas valor={resena.calificacion} tamano={14} />
                    <span className="texto-tenue">{fecha(resena.creado_en)}</span>
                  </div>
                  {resena.comentario ? <p style={{ margin: '10px 0 0' }}>{resena.comentario}</p> : null}
                  <span className="texto-tenue" style={{ fontSize: '0.8rem' }}>
                    {resena.autor ? `Por ${resena.autor}` : 'Cliente'}
                    {resena.verificada ? ' · Verificada' : ''}
                  </span>
                  {resena.respuesta_vendedor ? (
                    <div style={{ marginTop: 10, paddingLeft: 12, borderLeft: '3px solid var(--rosa-empolvado)' }}>
                      <strong style={{ fontSize: '0.85rem' }}>Respuesta del negocio</strong>
                      <p className="mb-0 texto-suave" style={{ fontSize: '0.9rem' }}>
                        {resena.respuesta_vendedor}
                      </p>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </div>

        <aside>
          <div className="panel">
            <h3>Contacto</h3>
            <div className="fila" style={{ gap: 8 }}>
              {pasteleria.telefono ? (
                <Boton variante="contorno" tamano="sm" icono="telefono" href={`tel:${pasteleria.telefono}`}>
                  Llamar
                </Boton>
              ) : null}
              {pasteleria.whatsapp ? (
                <Boton
                  variante="suave"
                  tamano="sm"
                  icono="whatsapp"
                  href={`https://wa.me/${String(pasteleria.whatsapp).replace(/[^0-9]/g, '')}`}
                >
                  WhatsApp
                </Boton>
              ) : null}
            </div>
            <div className="dato-lista espaciado-arriba">
              {pasteleria.email ? (
                <div className="dato">
                  <span className="dato__clave">Correo</span>
                  <span className="dato__valor">{pasteleria.email}</span>
                </div>
              ) : null}
              {pasteleria.sitio_web ? (
                <div className="dato">
                  <span className="dato__clave">Sitio web</span>
                  <span className="dato__valor">
                    <a href={pasteleria.sitio_web} target="_blank" rel="noreferrer">
                      Visitar
                    </a>
                  </span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel" style={{ marginTop: 18 }}>
            <h3>Informacion</h3>
            <div className="dato-lista">
              <div className="dato">
                <span className="dato__clave">{pasteleria.ubicacion_exacta ? 'Dirección exacta' : 'Zona'}</span>
                <span className="dato__valor">
                  {pasteleria.ubicacion_exacta
                    ? direccionCompleta(pasteleria.direccion)
                    : [pasteleria.direccion?.colonia, pasteleria.direccion?.municipio, pasteleria.direccion?.estado_geo].filter(Boolean).join(', ') || 'Ubicación no registrada'}
                </span>
              </div>
              <div className="dato">
                <span className="dato__clave">Tiempo de preparacion</span>
                <span className="dato__valor">
                  {pasteleria.tiempo_preparacion_min ? `${pasteleria.tiempo_preparacion_min} min` : 'No indicado'}
                </span>
              </div>
              <div className="dato">
                <span className="dato__clave">Envio base</span>
                <span className="dato__valor">{pasteleria.envio_base ? fmtPrecio(pasteleria.envio_base) : 'Sin costo'}</span>
              </div>
              <div className="dato">
                <span className="dato__clave">Precios</span>
                <span className="dato__valor">{rangoPrecios}</span>
              </div>
              {pasteleria.distancia_km != null ? (
                <div className="dato">
                  <span className="dato__clave">Distancia</span>
                  <span className="dato__valor">{fmtDistancia(pasteleria.distancia_km)}</span>
                </div>
              ) : null}
            </div>
          </div>

          <div className="panel" style={{ marginTop: 18 }}>
            <h3>Horario</h3>
            <div className="horario-tabla">
              {DIAS_SEMANA.map((nombre, indice) => {
                const horario = horarios.find((item) => Number(item.dia_semana) === indice);
                const cerrado = !horario || horario.cerrado;
                return (
                  <div
                    key={nombre}
                    className={`horario-fila ${indice === diaHoy ? 'horario-fila--hoy' : ''} ${
                      cerrado ? 'horario-fila--cerrado' : ''
                    }`}
                  >
                    <span>{nombre}</span>
                    <span>{cerrado || !horario?.abre ? 'Cerrado' : `${horario.abre} - ${horario.cierra}`}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {pasteleria.ubicacion_exacta && pasteleria.lat && pasteleria.lng ? (
            <div style={{ marginTop: 18 }}>
              <MapaPastelerias
                marcadores={[
                  {
                    id: pasteleria.id,
                    nombre: pasteleria.nombre,
                    lat: pasteleria.lat,
                    lng: pasteleria.lng,
                    direccion: pasteleria.direccion,
                    calificacion_promedio: pasteleria.calificacion_promedio,
                    slug: pasteleria.slug,
                    abierto_ahora: pasteleria.abierto_ahora,
                  },
                ]}
                centro={{ lat: pasteleria.lat, lng: pasteleria.lng }}
                zoom={15}
                altura={240}
                ajustarLimites={false}
              />
            </div>
          ) : null}
        </aside>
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

export default PasteleriaDetalle;
