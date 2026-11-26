import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Circle, MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { Estrellas } from './Estrellas.jsx';
import { Insignia } from './Insignia.jsx';
import { direccionCompleta } from '../utils/format.js';

/** Atribucion exigida por OpenStreetMap. */
const ATRIBUCION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
const URL_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Marcador propio (evita depender de las imagenes por defecto de Leaflet). */
const iconoPasteleria = L.divIcon({
  className: 'marcador-mapa',
  html: '<span class="marcador-mapa__pin"><span class="marcador-mapa__punto"></span></span>',
  iconSize: [34, 44],
  iconAnchor: [17, 42],
  popupAnchor: [0, -38],
});

const iconoUsuario = L.divIcon({
  className: 'marcador-mapa marcador-mapa--usuario',
  html: '<span class="marcador-mapa__pin marcador-mapa__pin--usuario"></span>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

/** Recentra el mapa cuando cambia el centro solicitado. */
function Centrar({ centro, zoom }) {
  const mapa = useMap();
  useEffect(() => {
    if (centro && Number.isFinite(centro.lat) && Number.isFinite(centro.lng)) {
      mapa.setView([centro.lat, centro.lng], zoom ?? mapa.getZoom());
    }
  }, [centro, zoom, mapa]);
  return null;
}

/** Ajusta el encuadre para mostrar todos los marcadores. */
function AjustarLimites({ marcadores, centro, radioKm }) {
  const mapa = useMap();
  useEffect(() => {
    const puntos = marcadores
      .filter((marcador) => Number.isFinite(Number(marcador.lat)) && Number.isFinite(Number(marcador.lng)))
      .map((marcador) => [Number(marcador.lat), Number(marcador.lng)]);
    const centroValido = centro && Number.isFinite(Number(centro.lat)) && Number.isFinite(Number(centro.lng));

    if (centroValido) puntos.push([Number(centro.lat), Number(centro.lng)]);
    if (puntos.length === 0) return;
    if (puntos.length === 1) {
      mapa.setView(puntos[0], 14);
      return;
    }

    const limites = L.latLngBounds(puntos);
    if (centroValido && Number.isFinite(Number(radioKm))) {
      limites.extend(
        L.latLng(Number(centro.lat), Number(centro.lng)).toBounds(Number(radioKm) * 1000)
      );
    }
    mapa.fitBounds(limites, { padding: [46, 46], maxZoom: 12, animate: false });
  }, [marcadores, centro, radioKm, mapa]);
  return null;
}

/**
 * Mapa interactivo de pastelerias (Leaflet + OpenStreetMap).
 * Solo muestra coordenadas reales recibidas de la API.
 */
export function MapaPastelerias({
  marcadores = [],
  centro,
  zoom = 12,
  altura = 460,
  ubicacionUsuario,
  ajustarLimites = true,
  mostrarAjuste = true,
  radioKm,
}) {
  const centroInicial = useMemo(() => {
    if (centro) return [Number(centro.lat), Number(centro.lng)];
    const primero = marcadores.find((m) => Number.isFinite(Number(m.lat)));
    if (primero) return [Number(primero.lat), Number(primero.lng)];
    return [23.6345, -102.5528];
  }, [centro, marcadores]);

  return (
    <div className="mapa-envoltura" style={{ height: altura }}>
      <MapContainer center={centroInicial} zoom={zoom} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer url={URL_TILES} attribution={ATRIBUCION} maxZoom={19} />

        {centro && (!ajustarLimites || marcadores.length === 0) ? <Centrar centro={centro} zoom={zoom} /> : null}
        {centro && radioKm ? (
          <Circle
            center={[Number(centro.lat), Number(centro.lng)]}
            radius={Number(radioKm) * 1000}
            pathOptions={{ color: '#a66d69', fillColor: '#f6dedb', fillOpacity: 0.12 }}
          />
        ) : null}

        {ajustarLimites && mostrarAjuste && marcadores.length > 0 ? (
          <AjustarLimites marcadores={marcadores} centro={centro} radioKm={radioKm} />
        ) : null}

        {ubicacionUsuario ? (
          <Marker
            position={[Number(ubicacionUsuario.lat), Number(ubicacionUsuario.lng)]}
            icon={iconoUsuario}
            zIndexOffset={500}
          >
            <Popup>Tu ubicacion aproximada</Popup>
          </Marker>
        ) : null}

        {marcadores.map((marcador) => (
          <Marker
            key={marcador.id}
            position={[Number(marcador.lat), Number(marcador.lng)]}
            icon={iconoPasteleria}
          >
            <Popup>
              <div className="popup-mapa">
                <strong>{marcador.nombre}</strong>
                <span className="popup-mapa__direccion">
                  {marcador.etiqueta || direccionCompleta(marcador.direccion)}
                </span>
                {!marcador.catalogo_externo ? (
                  <div className="fila" style={{ gap: 8, margin: '6px 0' }}>
                    <Estrellas valor={marcador.calificacion_promedio} tamano={12} />
                    <Insignia tono={marcador.abierto_ahora ? 'exito' : 'peligro'} delgada>
                      {marcador.abierto_ahora ? 'Abierto' : 'Cerrado'}
                    </Insignia>
                  </div>
                ) : null}
                {marcador.distancia_km !== undefined && marcador.distancia_km !== null ? (
                  <span className="popup-mapa__direccion">
                    A {Number(marcador.distancia_km).toFixed(1)} km{radioKm ? ` (radio ${radioKm} km)` : ''}
                  </span>
                ) : null}
                {marcador.catalogo_externo ? (
                  <a href={marcador.osm_url} target="_blank" rel="noreferrer">Ver en OpenStreetMap</a>
                ) : (
                  <Link to={`/pastelerias/${marcador.slug || marcador.id}`}>Ver pasteleria</Link>
                )}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}

/** Selector de ubicacion: clic en el mapa para fijar coordenadas. */
function CapturarClic({ onCambiar }) {
  useMapEvents({
    click(evento) {
      onCambiar({ lat: evento.latlng.lat, lng: evento.latlng.lng });
    },
  });
  return null;
}

export function MapaSelector({ valor, onCambiar, altura = 340, zoom = 12 }) {
  const centro = valor && Number.isFinite(Number(valor.lat)) ? [Number(valor.lat), Number(valor.lng)] : [23.6345, -102.5528];

  return (
    <div className="mapa-envoltura" style={{ height: altura }}>
      <MapContainer center={centro} zoom={Number(valor?.lat) ? 14 : zoom} scrollWheelZoom style={{ height: '100%' }}>
        <TileLayer url={URL_TILES} attribution={ATRIBUCION} maxZoom={19} />
        <CapturarClic onCambiar={onCambiar} />
        {valor && Number.isFinite(Number(valor.lat)) ? (
          <Marker position={[Number(valor.lat), Number(valor.lng)]} icon={iconoPasteleria} />
        ) : null}
      </MapContainer>
    </div>
  );
}

export default MapaPastelerias;
