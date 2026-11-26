import { Link } from 'react-router-dom';
import { FotoLocal } from './FotoLocal.jsx';
import { Insignia } from './Insignia.jsx';
import { Estrellas } from './Estrellas.jsx';
import { Icono } from './Iconos.jsx';
import { Boton } from './Boton.jsx';
import { precio as fmtPrecio, distancia as fmtDistancia, direccionCompleta } from '../utils/format.js';

/** Tarjeta de pasteleria para listados, resultados y destacadas. */
export function PasteleriaCard({ pasteleria, compacta = false }) {
  const {
    nombre,
    slug,
    id,
    logo_url,
    tipo,
    direccion,
    calificacion_promedio,
    total_resenas,
    abierto_ahora,
    precio_minimo,
    distancia_km,
    envio_base,
    acepta_encargos,
    productos_disponibles,
    tiempo_preparacion_min,
  } = pasteleria;

  const enlace = `/pastelerias/${slug || id}`;
  const esDemostracion = String(slug || '').startsWith('demo-');
  const consultaMapa = [nombre, direccion?.colonia, direccion?.municipio, direccion?.estado_geo]
    .filter(Boolean)
    .join(', ');
  const enlaceMapa = `https://www.openstreetmap.org/search?query=${encodeURIComponent(consultaMapa)}`;

  return (
    <article className="tarjeta tarjeta--enlace">
      <Link to={enlace} className="tarjeta__media" aria-label={nombre}>
        <FotoLocal src={logo_url} alt={`Logotipo de ${nombre}`} fallback="Sin logo" className="pasteleria-card__logo" />
        {esDemostracion ? (
          <span className="etiqueta-flotante">Pastelería de demostración</span>
        ) : tipo === 'comercial' ? <span className="etiqueta-flotante">Catálogo de referencia</span> : null}
      </Link>

      <div className="tarjeta__cuerpo">
        <div className="fila" style={{ gap: 12, alignItems: 'flex-start' }}>
          <div style={{ minWidth: 0, flex: 1 }}>
            <h3 style={{ marginBottom: 2 }}>
              <Link to={enlace} style={{ color: 'inherit' }}>
                {nombre}
              </Link>
            </h3>
            <span className="texto-tenue" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <Icono nombre="ubicacion" tamano={14} />
              {direccion?.municipio || direccion?.estado_geo || 'Ubicacion no registrada'}
            </span>
          </div>
        </div>

        <div className="fila" style={{ gap: 10 }}>
          <Estrellas valor={calificacion_promedio} tamano={14} />
          <span className="texto-tenue" style={{ fontSize: '0.8rem' }}>
            {total_resenas > 0
              ? `${Number(calificacion_promedio).toFixed(1)} · ${total_resenas} ${total_resenas === 1 ? 'resena' : 'resenas'}`
              : 'Sin resenas'}
          </span>
        </div>

        {!compacta && direccion ? (
          <p className="texto-tenue" style={{ margin: 0, fontSize: '0.82rem' }}>
            {direccionCompleta(direccion)}
          </p>
        ) : null}

        <div className="fila" style={{ gap: 8, marginTop: 'auto', paddingTop: 6 }}>
          <Insignia tono={tipo === 'comercial' ? 'info' : 'marca'} delgada>
            {tipo === 'comercial' ? 'Comercial' : esDemostracion ? 'Independiente · demo' : 'Independiente'}
          </Insignia>
          {acepta_encargos ? (
            <Insignia delgada>
              <Icono nombre="calendario" tamano={13} /> Encargos
            </Insignia>
          ) : null}
          {productos_disponibles > 0 ? (
            <Insignia tono="exito" delgada>
              {productos_disponibles} disponibles
            </Insignia>
          ) : null}
        </div>

        <div className="fila" style={{ justifyContent: 'space-between', paddingTop: 4 }}>
          <span className="texto-tenue" style={{ fontSize: '0.82rem' }}>
            {precio_minimo ? `Desde ${fmtPrecio(precio_minimo)}` : 'Sin precios publicados'}
          </span>
          <span className="texto-tenue" style={{ fontSize: '0.82rem' }}>
            {distancia_km !== undefined && distancia_km !== null ? fmtDistancia(distancia_km) : null}
            {envio_base ? `${distancia_km !== undefined && distancia_km !== null ? ' · ' : ''}Envio ${fmtPrecio(envio_base)}` : null}
            {!envio_base && tiempo_preparacion_min ? `Listo en ~${tiempo_preparacion_min} min` : null}
          </span>
        </div>
        {tipo === 'comercial' ? (
          <div className="fila pasteleria-card__acciones">
            {pasteleria.ubicacion_exacta ? (
              <Boton variante="contorno" tamano="sm" icono="ubicacion" a={`/mapa?lat=${pasteleria.lat}&lng=${pasteleria.lng}`}>
                Ver ubicación
              </Boton>
            ) : (
              <Boton variante="contorno" tamano="sm" icono="ubicacion" href={enlaceMapa}>
                Ver en mapa
              </Boton>
            )}
            <Boton variante="primario" tamano="sm" a={enlace}>Ver catálogo</Boton>
          </div>
        ) : null}
      </div>
    </article>
  );
}

export default PasteleriaCard;
