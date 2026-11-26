import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * useApi: ejecuta una funcion que devuelve una promesa (llamada a la API)
 * y expone { datos, cargando, error, recargar }.
 *
 * @param {Function} funcion llamada a la API
 * @param {Array} dependencias se vuelve a ejecutar cuando cambian
 * @param {object} opciones { ejecutar: boolean }
 */
export function useApi(funcion, dependencias = [], opciones = {}) {
  const { ejecutar = true, valorInicial = null } = opciones;
  const [datos, setDatos] = useState(valorInicial);
  const [cargando, setCargando] = useState(ejecutar);
  const [error, setError] = useState(null);
  const montado = useRef(true);
  const funcionRef = useRef(funcion);

  funcionRef.current = funcion;

  const cargar = useCallback(async (signal) => {
    setCargando(true);
    setError(null);
    try {
      const resultado = await funcionRef.current();
      if (!montado.current || signal?.aborted) return;
      setDatos(resultado);
      return resultado;
    } catch (fallo) {
      if (!montado.current || signal?.aborted) return;
      if (fallo.name !== 'AbortError') setError(fallo);
      throw fallo;
    } finally {
      if (montado.current && !signal?.aborted) setCargando(false);
    }
  }, []);

  useEffect(() => {
    montado.current = true;
    if (!ejecutar) {
      setCargando(false);
      return undefined;
    }
    const controlador = new AbortController();
    cargar(controlador.signal).catch(() => {});
    return () => {
      montado.current = false;
      controlador.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, ejecutar]);

  return { datos, cargando, error, recargar: () => cargar(), setDatos };
}

export default useApi;
