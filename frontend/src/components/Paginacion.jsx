/** Paginacion numerica. `paginacion` es el objeto devuelto por la API. */
export function Paginacion({ paginacion, onCambiar }) {
  if (!paginacion) return null;
  const { pagina = 1, total_paginas: totalPaginas = 1 } = paginacion;
  if (totalPaginas <= 1) return null;

  const paginas = construirRango(pagina, totalPaginas);

  return (
    <nav className="paginacion" aria-label="Paginacion de resultados">
      <button type="button" disabled={pagina <= 1} onClick={() => onCambiar(pagina - 1)} aria-label="Pagina anterior">
        â€¹
      </button>

      {paginas.map((numero, indice) =>
        numero === 'â€¦' ? (
          <span key={`puntos-${indice}`} aria-hidden="true">
            â€¦
          </span>
        ) : (
          <button
            key={numero}
            type="button"
            aria-current={numero === pagina ? 'page' : undefined}
            onClick={() => onCambiar(numero)}
          >
            {numero}
          </button>
        )
      )}

      <button
        type="button"
        disabled={pagina >= totalPaginas}
        onClick={() => onCambiar(pagina + 1)}
        aria-label="Pagina siguiente"
      >
        â€º
      </button>
    </nav>
  );
}

function construirRango(actual, total) {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const paginas = new Set([1, total, actual, actual - 1, actual + 1]);
  const ordenadas = [...paginas].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);

  const resultado = [];
  ordenadas.forEach((numero, indice) => {
    if (indice > 0 && numero - ordenadas[indice - 1] > 1) resultado.push('â€¦');
    resultado.push(numero);
  });
  return resultado;
}

export default Paginacion;
