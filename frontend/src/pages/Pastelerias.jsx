import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Buscador } from '../components/Buscador.jsx';
import { Campo } from '../components/Campo.jsx';
import { Boton } from '../components/Boton.jsx';
import { Paginacion } from '../components/Paginacion.jsx';
import { PasteleriaCard } from '../components/PasteleriaCard.jsx';
import { LocationFinder } from '../components/LocationFinder.jsx';
import { FiltroTipoPasteleria } from '../components/FiltroTipoPasteleria.jsx';
import { EsqueletoTarjetas } from '../components/Spinner.jsx';
import { EstadoVacio } from '../components/EstadoVacio.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCakeLocation } from '../hooks/useCakeLocation.js';
import { catalogoApi, geoApi, pasteleriasApi } from '../services/endpoints.js';

const CANTIDAD = 12;

/** Directorio de pastelerias con filtros. */
export function Pastelerias() {
  const [parametros, setParametros] = useSearchParams();
  const [pagina, setPagina] = useState(1);
  const [ubicacion, guardarUbicacion] = useCakeLocation();

  const [filtros, setFiltros] = useState({
    busqueda: parametros.get('q') || '',
    categoria: parametros.get('categoria') || '',
    municipio: parametros.get('municipio') || '',
    tipo: parametros.get('tipo') || '',
    orden: parametros.get('orden') || 'relevancia',
    calificacion_min: parametros.get('calificacion_min') || '',
    acepta_encargos: parametros.get('acepta_encargos') || '',
  });

  const { datos: categorias } = useApi(() => catalogoApi.categorias(), []);
  const { datos: localidades } = useApi(() => geoApi.localidades(), []);

  const consulta = useMemo(() => {
    const base = {
      busqueda: filtros.busqueda || undefined,
      categoria: filtros.categoria || undefined,
      municipio: filtros.municipio || undefined,
      tipo: filtros.tipo || undefined,
      calificacion_min: filtros.calificacion_min || undefined,
      acepta_encargos: filtros.acepta_encargos || undefined,
      orden: filtros.orden,
      pagina,
      limite: CANTIDAD,
    };
    return base;
  }, [filtros, pagina, ubicacion]);

  const { datos, cargando } = useApi(
    () => ubicacion
      ? pasteleriasApi.cercanas({
          ...consulta,
          lat: ubicacion.lat,
          lng: ubicacion.lng,
          localidad_cercana: ubicacion.consulta,
          radio_km: 25,
        })
      : pasteleriasApi.listar(consulta),
    [JSON.stringify(consulta), ubicacion?.lat, ubicacion?.lng],
    {
    valorInicial: { pastelerias: [], paginacion: null },
    }
  );

  const actualizar = (clave, valor) => {
    setFiltros((actual) => ({ ...actual, [clave]: valor }));
    setPagina(1);
  };

  const limpiar = () => {
    setFiltros({ busqueda: '', categoria: '', municipio: '', tipo: '', orden: 'relevancia', calificacion_min: '', acepta_encargos: '' });
    setParametros({});
    setPagina(1);
  };

  const pastelerias = datos?.pastelerias || [];
  const hayFiltros = Object.entries(filtros).some(([clave, valor]) => !['orden', 'busqueda'].includes(clave) && valor);

  return (
    <div className="contenedor seccion">
      <div className="seccion__encabezado">
        <div>
          <span className="eyebrow">Directorio</span>
          <h1 style={{ fontSize: '2rem' }}>Pastelerias en CakeStore</h1>
          <p>Pastelerías comerciales de referencia y negocios independientes con datos publicados por sus responsables.</p>
        </div>
        <div className="fila" style={{ gap: 10 }}>
          <Boton variante="contorno" a="/mapa" icono="ubicacion">
            Ver mapa
          </Boton>
        </div>
      </div>

      <LocationFinder ubicacion={ubicacion} onChange={(valor) => { guardarUbicacion(valor); setPagina(1); }} />
      <div className="espaciado-abajo" style={{ maxWidth: 620 }}>
        <Buscador
          valorInicial={filtros.busqueda}
          onEnviar={(texto) => actualizar('busqueda', texto)}
          placeholder="Busca por nombre, colonia o municipio..."
        />
      </div>

      <div className="barra-filtros">
        <Campo etiqueta="Categoria">
          <select className="select" value={filtros.categoria} onChange={(e) => actualizar('categoria', e.target.value)}>
            <option value="">Todas</option>
            {(categorias?.categorias || []).map((categoria) => (
              <option key={categoria.id} value={categoria.slug}>
                {categoria.nombre}
              </option>
            ))}
          </select>
        </Campo>

        <Campo etiqueta="Localidad">
          <select className="select" value={filtros.municipio} onChange={(e) => actualizar('municipio', e.target.value)}>
            <option value="">Todas</option>
            {(localidades?.localidades || []).map((localidad) => (
              <option key={`${localidad.municipio}-${localidad.estado_geo}`} value={localidad.municipio}>
                {localidad.municipio}
              </option>
            ))}
          </select>
        </Campo>

        <Campo etiqueta="Encargos">
          <select className="select" value={filtros.acepta_encargos} onChange={(e) => actualizar('acepta_encargos', e.target.value)}>
            <option value="">Cualquiera</option>
            <option value="1">Acepta encargos</option>
          </select>
        </Campo>

        <Campo etiqueta="Calificacion">
          <select className="select" value={filtros.calificacion_min} onChange={(e) => actualizar('calificacion_min', e.target.value)}>
            <option value="">Cualquiera</option>
            <option value="3">3+ estrellas</option>
            <option value="4">4+ estrellas</option>
            <option value="4.5">4.5+ estrellas</option>
          </select>
        </Campo>

        <Campo etiqueta="Ordenar">
          <select className="select" value={filtros.orden} onChange={(e) => actualizar('orden', e.target.value)}>
            <option value="relevancia">Relevancia</option>
            <option value="calificacion">Mejor calificadas</option>
            <option value="nombre">Nombre (A-Z)</option>
            <option value="precio_asc">Precio: menor</option>
            <option value="precio_desc">Precio: mayor</option>
            <option value="recientes">Recien agregadas</option>
            <option value="cercania">Mas cercanas</option>
          </select>
        </Campo>

        {hayFiltros ? (
          <Boton variante="texto" onClick={limpiar} icono="cerrar">
            Limpiar
          </Boton>
        ) : null}
      </div>

      <FiltroTipoPasteleria valor={filtros.tipo} onChange={(valor) => actualizar('tipo', valor)} />

      <div className="resultado-barra">
        <span className="texto-tenue">
          {cargando ? 'Buscando...' : `${datos?.paginacion?.total ?? pastelerias.length} pastelerias encontradas`}
        </span>
        {ubicacion ? (
          <span className="texto-tenue">Hasta 25 km de {ubicacion.ciudad}; solo con ubicación exacta.</span>
        ) : null}
      </div>

      {cargando ? (
        <EsqueletoTarjetas cantidad={6} alto={300} />
      ) : pastelerias.length === 0 ? (
        <EstadoVacio
          titulo="Sin pastelerias"
          mensaje="No encontramos establecimientos con estos filtros. Intenta con otros criterios."
          accion={
            <Boton variante="contorno" onClick={limpiar}>
              Limpiar filtros
            </Boton>
          }
        />
      ) : (
        <>
          <div className="rejilla rejilla--3">
            {pastelerias.map((pasteleria) => (
              <PasteleriaCard key={pasteleria.id} pasteleria={pasteleria} />
            ))}
          </div>
          <Paginacion paginacion={datos?.paginacion} onCambiar={setPagina} />
        </>
      )}
    </div>
  );
}

export default Pastelerias;
