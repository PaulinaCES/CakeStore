import { useEffect, useState } from 'react';

/**
 * useDebounce: retrasa la propagacion de un valor.
 *
 * Se usa con 300 ms para optimizar las busquedas: mientras el usuario
 * escribe, la peticion a la API solo se lanza cuando deja de teclear.
 *
 * @param {*} valor valor que cambia rapidamente (texto de busqueda)
 * @param {number} retraso milisegundos de espera (300 por defecto)
 */
export function useDebounce(valor, retraso = 300) {
  const [valorDiferido, setValorDiferido] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setValorDiferido(valor), retraso);
    return () => clearTimeout(temporizador);
  }, [valor, retraso]);

  return valorDiferido;
}

export default useDebounce;
