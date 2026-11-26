import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MapaPastelerias } from '../components/MapaPastelerias.jsx';
import { LocationFinder } from '../components/LocationFinder.jsx';
import { FiltroTipoPasteleria } from '../components/FiltroTipoPasteleria.jsx';
import { CatalogoComercial } from '../components/CatalogoComercial.jsx';
import { PasteleriaCard } from '../components/PasteleriaCard.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCakeLocation } from '../hooks/useCakeLocation.js';
import { useCakeRadius } from '../hooks/useCakeRadius.js';
import { useCatalogoComercial } from '../hooks/useCatalogoComercial.js';
import { pasteleriasEnZona } from '../services/pasteleriasZona.js';
import { RadioUbicacion } from '../components/RadioUbicacion.jsx';

function distanciaKm(origen, destino) {
  const radianes = (grados) => (grados * Math.PI) / 180;
  const diferenciaLat = radianes(Number(destino.lat) - Number(origen.lat));
  const diferenciaLng = radianes(Number(destino.lng) - Number(origen.lng));
  const latOrigen = radianes(Number(origen.lat));
  const latDestino = radianes(Number(destino.lat));
  const a = Math.sin(diferenciaLat / 2) ** 2 +
    Math.cos(latOrigen) * Math.cos(latDestino) * Math.sin(diferenciaLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function Mapa() {
  const [parametros, setParametros] = useSearchParams();
  const [ubicacion, guardarUbicacion] = useCakeLocation();
  const [radioKm, guardarRadioKm] = useCakeRadius();
  const [tipo, setTipo] = useState(parametros.get('tipo') || '');
  const coordenadasUrl = useMemo(() => {
    const lat = Number(parametros.get('lat'));
    const lng = Number(parametros.get('lng'));
    return parametros.has('lat') && parametros.has('lng') && Number.isFinite(lat) && Number.isFinite(lng)
      ? { lat, lng }
      : null;
  }, [parametros]);
  const centro = coordenadasUrl || ubicacion;
  const ubicacionMapa = coordenadasUrl
    ? {
        ...coordenadasUrl,
        consulta: ubicacion?.consulta || ubicacion?.ciudad,
      }
    : ubicacion;
  const { referencias: catalogosComerciales, cargando: cargandoCatalogos, error: errorCatalogos } =
    useCatalogoComercial(ubicacion, tipo !== 'independiente');
  const cambiarUbicacion = (valor) => {
    guardarUbicacion(valor);
    if (parametros.has('lat') || parametros.has('lng')) {
      const siguientesParametros = new URLSearchParams(parametros);
      siguientesParametros.delete('lat');
      siguientesParametros.delete('lng');
      setParametros(siguientesParametros, { replace: true });
    }
  };

  const { datos, cargando, error } = useApi(
    () => pasteleriasEnZona(ubicacionMapa, radioKm, tipo),
    [centro?.lat, centro?.lng, ubicacionMapa?.consulta, radioKm, tipo],
    { valorInicial: { pastelerias: [] } }
  );

  const pastelerias = datos?.pastelerias || [];
  const marcadores = useMemo(() => [
    ...pastelerias.filter(
      (p) => p.ubicacion_exacta && Number.isFinite(Number(p.lat)) && Number.isFinite(Number(p.lng))
    ),
    ...catalogosComerciales.flatMap((referencia) =>
      referencia.sucursales
        .filter((sucursal) =>
          radioKm === 'todas' || !centro ||
          distanciaKm(centro, sucursal) <= Number(radioKm)
        )
        .map((sucursal) => ({
          ...sucursal,
          nombre: referencia.nombre,
          catalogo_externo: true,
          osm_url: `https://www.openstreetmap.org/?mlat=${sucursal.lat}&mlon=${sucursal.lng}#map=18/${sucursal.lat}/${sucursal.lng}`,
        }))
    ),
  ], [pastelerias, catalogosComerciales, centro, radioKm]);

  return (
    <div className="contenedor seccion">
      <div className="seccion__encabezado">
        <div>
          <span className="eyebrow">Mapa</span>
          <h1 style={{ fontSize: '2rem' }}>Pastelerías cercanas / Mapa</h1>
          <p>Busca una ciudad en OpenStreetMap o usa tu ubicación. Sin una ubicación elegida, se muestran los establecimientos disponibles del directorio.</p>
        </div>
      </div>
      <LocationFinder ubicacion={ubicacion} onChange={cambiarUbicacion} />
      <RadioUbicacion valor={radioKm} onChange={guardarRadioKm} id="cake-store-map-radius" />
      {centro ? (
        <p className="texto-tenue">
          Zona: {centro.etiqueta || centro.ciudad || 'ubicación del dispositivo'} · {radioKm === 'todas' ? 'toda la localidad' : `radio ${radioKm} km`}
        </p>
      ) : null}
      <FiltroTipoPasteleria valor={tipo} onChange={setTipo} />
      {error ? (
        <p className="aviso aviso--error" role="status">
          No se pudieron cargar los datos de CakeStore: {error.message}
        </p>
      ) : null}
      {cargando && marcadores.length === 0 ? <p>Cargando mapa...</p> : marcadores.length ? (
        <MapaPastelerias
          marcadores={marcadores}
          centro={centro}
          radioKm={radioKm === 'todas' ? null : radioKm}
          altura={560}
        />
      ) : (
        <>
          <div className="estado-vacio">
            <h2>Sin ubicaciones exactas registradas o encontradas</h2>
            <p className="texto-suave">Las pastelerías sin coordenadas exactas se muestran por ciudad o colonia, no como puntos inventados.</p>
          </div>
          <MapaPastelerias
            marcadores={[]}
            centro={centro}
            radioKm={radioKm === 'todas' ? null : radioKm}
            altura={420}
            ajustarLimites={false}
          />
        </>
      )}
      {!cargando && !error && pastelerias.length > 0 ? (
        <section className="espaciado-arriba">
          <h2>Pastelerías en esta zona</h2>
          <div className="rejilla rejilla--3">
            {pastelerias.map((pasteleria) => <PasteleriaCard key={pasteleria.id} pasteleria={pasteleria} />)}
          </div>
        </section>
      ) : null}
      {tipo !== 'independiente' ? (
        <section className="espaciado-arriba">
          <h2>Pastelerías comerciales / famosas</h2>
          <p className="texto-tenue">Catálogo de referencia; las ubicaciones se muestran solo si OpenStreetMap las encuentra.</p>
          <CatalogoComercial
            referencias={catalogosComerciales}
            ubicacion={ubicacion}
            cargando={cargandoCatalogos}
            error={errorCatalogos}
          />
        </section>
      ) : null}
    </div>
  );
}

export default Mapa;
