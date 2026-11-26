import { pasteleriasApi } from './endpoints.js';

const LIMITE_POR_PAGINA = 48;

async function cargarTodasLasPaginas(solicitarPagina) {
  const primera = await solicitarPagina(1);
  const paginacion = primera.paginacion || {};
  const limite = Number(paginacion.limite) || LIMITE_POR_PAGINA;
  const total = Number(paginacion.total ?? primera.pastelerias?.length ?? 0);
  const totalPaginas = Math.max(1, Math.ceil(total / limite));

  if (totalPaginas === 1) return primera;

  const paginasRestantes = await Promise.all(
    Array.from({ length: totalPaginas - 1 }, (_, indice) => solicitarPagina(indice + 2))
  );

  return {
    ...primera,
    pastelerias: [primera, ...paginasRestantes].flatMap((pagina) => pagina.pastelerias || []),
    paginacion: { ...paginacion, total, limite, total_paginas: totalPaginas },
  };
}

export function pasteleriasEnZona(ubicacion, radioKm, tipo) {
  const filtros = { limite: LIMITE_POR_PAGINA, tipo: tipo || undefined };

  if (!ubicacion) {
    return cargarTodasLasPaginas((pagina) => pasteleriasApi.listar({ ...filtros, pagina }));
  }

  const consulta = ubicacion.consulta || ubicacion.ciudad;
  if (radioKm === 'todas') {
    return cargarTodasLasPaginas((pagina) => pasteleriasApi.listar({
      ...filtros,
      municipio: consulta,
      pagina,
    }));
  }

  return cargarTodasLasPaginas((pagina) => pasteleriasApi.cercanas({
    ...filtros,
    lat: ubicacion.lat,
    lng: ubicacion.lng,
    localidad_cercana: consulta,
    radio_km: radioKm,
    pagina,
  }));
}
