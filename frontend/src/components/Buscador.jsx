import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icono } from './Iconos.jsx';
import { FotoLocal } from './FotoLocal.jsx';
import { useDebounce } from '../hooks/useDebounce.js';
import { productosApi, pasteleriasApi } from '../services/endpoints.js';
import { precio as fmtPrecio } from '../utils/format.js';

/**
 * Buscador principal de CakeStore.
 *
 * Optimiza las peticiones con useDebounce(300 ms): mientras el usuario
 * escribe no se consulta la API; solo cuando deja de teclear (o tras 300 ms
 * de pausa) se piden sugerencias de productos y pastelerias.
 */
export function Buscador({
  placeholder = 'Busca pasteles, panaderia o una pasteleria...',
  valorInicial = '',
  mostrarSugerencias = true,
  onEnviar,
  tamanoIcono = 20,
  className = '',
  autoFoco = false,
}) {
  const navegar = useNavigate();
  const contenedor = useRef(null);

  const [texto, setTexto] = useState(valorInicial);
  const [sugerencias, setSugerencias] = useState([]);
  const [cargando, setCargando] = useState(false);
  const [errorSugerencias, setErrorSugerencias] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(-1);

  const textoDiferido = useDebounce(texto, 300);

  useEffect(() => {
    const consulta = textoDiferido.trim();
    if (!mostrarSugerencias || consulta.length < 2) {
      setSugerencias([]);
      setErrorSugerencias('');
      setCargando(false);
      return undefined;
    }

    const controlador = new AbortController();
    let vigente = true;
    setCargando(true);
    setErrorSugerencias('');

    Promise.all([
      productosApi.listar({ busqueda: consulta, limite: 5, solo_disponibles: true }),
      pasteleriasApi.listar({ busqueda: consulta, limite: 4 }),
    ])
      .then(([productos, pastelerias]) => {
        if (!vigente) return;
        const mezcla = [
          ...(pastelerias?.pastelerias || []).map((p) => ({
            clave: `pasteleria-${p.id}`,
            tipo: 'pasteleria',
            id: p.id,
            slug: p.slug,
            nombre: p.nombre,
            detalle: p.direccion?.municipio || p.direccion?.estado_geo || 'Pasteleria',
            imagen_url: p.logo_url,
            ruta: `/pastelerias/${p.slug || p.id}`,
          })),
          ...(productos?.productos || []).map((p) => ({
            clave: `producto-${p.id}`,
            tipo: 'producto',
            id: p.id,
            nombre: p.nombre,
            detalle: p.pasteleria?.nombre || 'Producto',
            imagen_url: p.imagen_url,
            precio: p.precio_final ?? p.precio,
            ruta: `/productos/${p.id}`,
          })),
        ];
        setSugerencias(mezcla);
        setActivo(-1);
      })
      .catch((error) => {
        if (!vigente) return;
        setSugerencias([]);
        setErrorSugerencias(error.message || 'No se pudieron consultar las sugerencias.');
      })
      .finally(() => {
        if (vigente) setCargando(false);
      });

    return () => {
      vigente = false;
      controlador.abort();
    };
  }, [textoDiferido, mostrarSugerencias]);

  useEffect(() => {
    const alClicFuera = (evento) => {
      if (contenedor.current && !contenedor.current.contains(evento.target)) setAbierto(false);
    };
    document.addEventListener('mousedown', alClicFuera);
    return () => document.removeEventListener('mousedown', alClicFuera);
  }, []);

  const listaVisible = useMemo(() => (abierto ? sugerencias : []), [abierto, sugerencias]);

  const enviar = (evento) => {
    evento?.preventDefault();
    const consulta = texto.trim();
    setAbierto(false);
    if (onEnviar) {
      onEnviar(consulta);
      return;
    }
    navegar(consulta ? `/buscar?q=${encodeURIComponent(consulta)}` : '/buscar');
  };

  const seleccionar = (sugerencia) => {
    setTexto(sugerencia.nombre);
    setAbierto(false);
    navegar(sugerencia.ruta);
  };

  const alTeclear = (evento) => {
    if (evento.key === 'ArrowDown' && listaVisible.length > 0) {
      evento.preventDefault();
      setActivo((indice) => Math.min(indice + 1, listaVisible.length - 1));
      return;
    }
    if (evento.key === 'ArrowUp' && listaVisible.length > 0) {
      evento.preventDefault();
      setActivo((indice) => Math.max(indice - 1, 0));
      return;
    }
    if (evento.key === 'Enter') {
      if (listaVisible.length > 0 && activo >= 0) {
        evento.preventDefault();
        seleccionar(listaVisible[activo]);
        return;
      }
      enviar();
      return;
    }
    if (evento.key === 'Escape') setAbierto(false);
  };

  return (
    <form className={`buscador ${className}`.trim()} onSubmit={enviar} ref={contenedor} role="search">
      <span className="buscador__icono">
        <Icono nombre="buscar" tamano={tamanoIcono} />
      </span>
      <input
        type="search"
        value={texto}
        placeholder={placeholder}
        autoFocus={autoFoco}
        aria-label="Buscar pastelerias y productos"
        autoComplete="off"
        onChange={(evento) => {
          setTexto(evento.target.value);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onKeyDown={alTeclear}
      />

      {abierto && textoDiferido.trim().length >= 2 ? (
        <div className="sugerencias">
          {cargando && sugerencias.length === 0 ? (
            <div className="sugerencia" style={{ color: 'var(--texto-tenue)' }}>
              Buscando...
            </div>
          ) : null}

          {!cargando && !errorSugerencias && listaVisible.length === 0 ? (
            <div className="sugerencia" style={{ color: 'var(--texto-tenue)' }}>
              Sin coincidencias para "{textoDiferido.trim()}".
            </div>
          ) : null}
          {!cargando && errorSugerencias ? (
            <div className="sugerencia" role="alert" style={{ color: 'var(--peligro)' }}>
              No se pudieron cargar sugerencias: {errorSugerencias}
            </div>
          ) : null}

          {listaVisible.map((sugerencia, indice) => (
            <button
              key={sugerencia.clave}
              type="button"
              className={`sugerencia ${indice === activo ? 'sugerencia--activa' : ''}`}
              onMouseEnter={() => setActivo(indice)}
              onClick={() => seleccionar(sugerencia)}
            >
              <FotoLocal
                src={sugerencia.imagen_url}
                alt={sugerencia.nombre}
                fallback={sugerencia.tipo === 'pasteleria' ? 'Sin logo' : 'Sin foto'}
                className="sugerencia__foto"
              />
              <span className="sugerencia__texto">
                <strong>{sugerencia.nombre}</strong>
                <span>
                  {sugerencia.tipo === 'pasteleria' ? 'Pasteleria · ' : ''}
                  {sugerencia.detalle}
                  {sugerencia.precio !== undefined ? ` · ${fmtPrecio(sugerencia.precio)}` : ''}
                </span>
              </span>
            </button>
          ))}

          {listaVisible.length > 0 ? (
            <button
              type="button"
              className="sugerencia"
              style={{ borderTop: '1px solid var(--borde)', marginTop: 4, color: 'var(--rosa-viejo)' }}
              onClick={() => enviar()}
            >
              Ver todos los resultados para "{textoDiferido.trim()}"
            </button>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}

export default Buscador;
