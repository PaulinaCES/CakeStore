import { useEffect, useState } from 'react';
import { geoApi } from '../services/endpoints.js';

export const CATALOGOS_COMERCIALES = [
  {
    id: 'el-globo',
    nombre: 'Pastelerías El Globo',
    consulta: 'El Globo',
    coincidencia: 'el globo',
    catalogoUrl: 'https://www.elglobo.com.mx/collections',
  },
  {
    id: 'costco',
    nombre: 'Costco',
    consulta: 'Costco',
    coincidencia: 'costco',
    catalogoUrl: 'https://www.costco.com.mx/search?searchOption=mx-search-all&text=pastel',
  },
];

function referenciasVacias() {
  return CATALOGOS_COMERCIALES.map((referencia) => ({ ...referencia, sucursales: [] }));
}

export function useCatalogoComercial(ubicacion, habilitado = true) {
  const [referencias, setReferencias] = useState(referenciasVacias);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const consulta = ubicacion?.consulta || ubicacion?.ciudad || '';

  useEffect(() => {
    let vigente = true;

    if (!habilitado || !consulta) {
      setReferencias(referenciasVacias());
      setCargando(false);
      setError('');
      return () => { vigente = false; };
    }

    setReferencias(referenciasVacias());
    setCargando(true);
    setError('');

    async function buscarSucursales() {
      try {
        for (const referencia of CATALOGOS_COMERCIALES) {
          const { resultados = [] } = await geoApi.geocodificar(
            `${referencia.consulta}, ${consulta}, México`
          );
          if (!vigente) return;

          const sucursales = resultados
            .filter((resultado) =>
              resultado.etiqueta?.toLocaleLowerCase('es-MX').includes(referencia.coincidencia) &&
              Number.isFinite(Number(resultado.lat)) &&
              Number.isFinite(Number(resultado.lng))
            )
            .map((resultado, indice) => ({
              id: `${referencia.id}-${indice}-${resultado.lat}-${resultado.lng}`,
              etiqueta: resultado.etiqueta,
              lat: Number(resultado.lat),
              lng: Number(resultado.lng),
            }));

          setReferencias((actuales) => actuales.map((actual) =>
            actual.id === referencia.id ? { ...actual, sucursales } : actual
          ));
        }
      } catch (requestError) {
        if (vigente) setError(requestError.message || 'No se pudieron consultar sucursales en OpenStreetMap.');
      } finally {
        if (vigente) setCargando(false);
      }
    }

    buscarSucursales();
    return () => { vigente = false; };
  }, [consulta, habilitado]);

  return { referencias, cargando, error };
}
