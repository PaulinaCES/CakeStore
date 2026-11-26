import { useState } from 'react';

const STORAGE_KEY = 'cake_store_ciudad';

function leerUbicacion() {
  try {
    const guardada = localStorage.getItem(STORAGE_KEY);
    return guardada ? JSON.parse(guardada) : null;
  } catch {
    return null;
  }
}

export function useCakeLocation() {
  const [ubicacion, setUbicacion] = useState(leerUbicacion);

  const guardarUbicacion = (valor) => {
    setUbicacion(valor);
    if (valor) localStorage.setItem(STORAGE_KEY, JSON.stringify(valor));
    else localStorage.removeItem(STORAGE_KEY);
  };

  return [ubicacion, guardarUbicacion];
}
