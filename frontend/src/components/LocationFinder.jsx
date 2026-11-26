import { useEffect, useRef, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce.js';
import { geoApi } from '../services/endpoints.js';
import { Boton } from './Boton.jsx';

function crearUbicacion(resultado, consulta) {
  const nombre = resultado.ciudad || resultado.etiqueta?.split(',')[0] || consulta;
  const consultaNormalizada = normalizarTexto(consulta) === 'cdmx'
    ? 'Ciudad de México'
    : consulta;
  return {
    ciudad: nombre,
    consulta: consultaNormalizada || nombre,
    etiqueta: resultado.etiqueta || nombre,
    lat: Number(resultado.lat),
    lng: Number(resultado.lng),
  };
}

function normalizarTexto(texto = '') {
  return String(texto).normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
}

function consultaOpenStreetMap(consulta) {
  return normalizarTexto(consulta) === 'cdmx' ? 'Ciudad de México, México' : consulta;
}

function claveDeUbicacion(ubicacion) {
  if (!ubicacion) return '';
  return `${ubicacion.lat ?? ''}|${ubicacion.lng ?? ''}|${ubicacion.ciudad || ''}|${ubicacion.consulta || ''}`;
}

export function LocationFinder({ ubicacion, onChange, id = 'cake-store-city' }) {
  const [texto, setTexto] = useState(ubicacion?.ciudad || '');
  const [resultados, setResultados] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [pidiendoGps, setPidiendoGps] = useState(false);
  const [error, setError] = useState('');
  const omitirConsulta = useRef('');
  const cambioLocal = useRef(false);
  const ubicacionAnterior = useRef(claveDeUbicacion(ubicacion));
  const consulta = useDebounce(texto.trim(), 500);

  useEffect(() => {
    const clave = claveDeUbicacion(ubicacion);
    if (ubicacionAnterior.current === clave) return;
    ubicacionAnterior.current = clave;
    if (cambioLocal.current) {
      cambioLocal.current = false;
      return;
    }
    const ciudad = ubicacion?.ciudad || '';
    omitirConsulta.current = ciudad;
    setTexto(ciudad);
    setResultados([]);
    setError('');
  }, [ubicacion?.ciudad, ubicacion?.consulta, ubicacion?.lat, ubicacion?.lng]);

  useEffect(() => {
    if (omitirConsulta.current && normalizarTexto(consulta) === normalizarTexto(omitirConsulta.current)) {
      omitirConsulta.current = '';
      setCargando(false);
      return undefined;
    }
    if (consulta.length < 3) {
      setResultados([]);
      setError('');
      setCargando(false);
      return undefined;
    }

    let vigente = true;
    setCargando(true);
    setError('');
    geoApi.geocodificar(consultaOpenStreetMap(consulta))
      .then(({ resultados: encontrados = [] }) => {
        if (!vigente) return;
        const validos = encontrados.filter((item) => Number.isFinite(Number(item.lat)) && Number.isFinite(Number(item.lng)));
        setResultados(validos);
        if (validos.length === 0) setError('OpenStreetMap no encontró esa localidad. Prueba con ciudad, colonia o municipio.');
        else {
          cambioLocal.current = true;
          onChange(crearUbicacion(validos[0], consulta));
        }
      })
      .catch((requestError) => {
        if (vigente) setError(requestError.message || 'No se pudo buscar en OpenStreetMap.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => { vigente = false; };
  }, [consulta]);

  const cambiarTexto = (event) => {
    const nuevoTexto = event.target.value;
    setTexto(nuevoTexto);
    setResultados([]);
    setError('');
    if (ubicacion && normalizarTexto(nuevoTexto) !== normalizarTexto(ubicacion.ciudad)) {
      cambioLocal.current = true;
      onChange(null);
    }
  };

  const elegirResultado = (resultado) => {
    const siguiente = crearUbicacion(resultado, texto.trim());
    cambioLocal.current = true;
    omitirConsulta.current = siguiente.ciudad;
    setTexto(siguiente.ciudad);
    setResultados([]);
    setError('');
    onChange(siguiente);
  };

  const usarGps = () => {
    if (!navigator.geolocation) {
      setError('Este navegador no permite compartir ubicación. Puedes escribir una ciudad.');
      return;
    }
    setPidiendoGps(true);
    setError('');
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        let ciudad = ubicacion?.ciudad || 'Mi ubicación';
        let etiqueta = 'Ubicación actual del dispositivo';
        try {
          const { resultado } = await geoApi.reversa(coords.latitude, coords.longitude);
          if (resultado?.ciudad) ciudad = resultado.ciudad;
          if (resultado?.etiqueta) etiqueta = resultado.etiqueta;
        } catch {
          setError('Se obtuvo tu ubicación, pero OpenStreetMap no pudo resolver el nombre de la localidad.');
        }
        const siguiente = { ciudad, consulta: ciudad, etiqueta, lat: coords.latitude, lng: coords.longitude };
        omitirConsulta.current = ciudad;
        cambioLocal.current = false;
        setTexto(ciudad);
        onChange(siguiente);
        setPidiendoGps(false);
      },
      () => {
        setPidiendoGps(false);
        setError('No se obtuvo permiso o no fue posible leer tu ubicación. Puedes continuar escribiendo tu ciudad.');
      },
      { timeout: 10000 }
    );
  };

  return (
    <div className="location-finder">
      <label className="campo__etiqueta" htmlFor={id}>¿En qué ciudad estás?</label>
      <div className="location-finder__fila">
        <input
          id={id}
          className="input"
          type="search"
          value={texto}
          onChange={cambiarTexto}
          placeholder="Ecatepec, Ciudad de México, Toluca..."
          autoComplete="address-level2"
        />
        <Boton type="button" variante="contorno" onClick={usarGps} cargando={pidiendoGps}>
          Usar mi ubicación
        </Boton>
      </div>
      {cargando ? <span className="texto-tenue">Buscando en OpenStreetMap…</span> : null}
      {ubicacion ? <span className="texto-tenue">Zona seleccionada: {ubicacion.etiqueta}</span> : null}
      {error ? <span className="location-finder__error" role="status">{error}</span> : null}
      {resultados.length > 0 ? (
        <div className="location-finder__resultados" role="listbox" aria-label="Localidades encontradas">
          {resultados.map((resultado) => (
            <button
              key={`${resultado.lat},${resultado.lng},${resultado.etiqueta}`}
              type="button"
              role="option"
              onClick={() => elegirResultado(resultado)}
            >
              {resultado.etiqueta}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
