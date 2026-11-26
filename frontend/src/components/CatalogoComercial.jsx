import { Boton } from './Boton.jsx';
import { FotoLocal } from './FotoLocal.jsx';
import { Insignia } from './Insignia.jsx';

function urlBusquedaOpenStreetMap(referencia, ubicacion) {
  const consulta = `${referencia.consulta}, ${ubicacion?.consulta || ubicacion?.ciudad || 'México'}`;
  return `https://www.openstreetmap.org/search?query=${encodeURIComponent(consulta)}`;
}

export function CatalogoComercial({ referencias, ubicacion, cargando, error }) {
  return (
    <>
      {error ? <p className="aviso aviso--error" role="status">{error}</p> : null}
      <div className="rejilla rejilla--3">
        {referencias.map((referencia) => (
          <article className="tarjeta" key={referencia.id}>
            <div className="tarjeta__media">
              <FotoLocal fallback="Sin logo" className="pasteleria-card__logo" />
              <span className="etiqueta-flotante">Catálogo de referencia</span>
            </div>
            <div className="tarjeta__cuerpo">
              <h3>{referencia.nombre}</h3>
              {referencia.sucursales.length ? (
                <ul className="catalogo-comercial__sucursales">
                  {referencia.sucursales.map((sucursal) => (
                    <li key={sucursal.id}>{sucursal.etiqueta}</li>
                  ))}
                </ul>
              ) : (
                <p className="texto-tenue">
                  {cargando
                    ? 'Consultando ubicaciones en OpenStreetMap…'
                    : ubicacion
                      ? `OpenStreetMap no encontró coincidencias para ${ubicacion.ciudad}.`
                      : 'Escribe tu ciudad para buscar sucursales en OpenStreetMap.'}
                </p>
              )}
              <Insignia tono="info" delgada>Solo para ver</Insignia>
              <div className="fila pasteleria-card__acciones">
                {referencia.sucursales.length ? (
                  referencia.sucursales.map((sucursal) => (
                    <Boton
                      key={sucursal.id}
                      variante="contorno"
                      tamano="sm"
                      icono="ubicacion"
                      a={`/mapa?tipo=comercial&lat=${sucursal.lat}&lng=${sucursal.lng}`}
                    >
                      Ver ubicación
                    </Boton>
                  ))
                ) : (
                  <Boton
                    variante="contorno"
                    tamano="sm"
                    icono="ubicacion"
                    href={urlBusquedaOpenStreetMap(referencia, ubicacion)}
                  >
                    Ver en mapa
                  </Boton>
                )}
                <Boton variante="primario" tamano="sm" href={referencia.catalogoUrl}>
                  Ver catálogo
                </Boton>
              </div>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
