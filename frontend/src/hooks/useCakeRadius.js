import { useState } from 'react';

const STORAGE_KEY = 'cake_store_radio_km';
const RADIOS_VALIDOS = [5, 10, 25, 50];

function leerRadio() {
  try {
    const guardado = localStorage.getItem(STORAGE_KEY);
    if (guardado === 'todas') return guardado;
    const radio = Number(guardado);
    return RADIOS_VALIDOS.includes(radio) ? radio : 25;
  } catch {
    return 25;
  }
}

export function useCakeRadius() {
  const [radio, setRadio] = useState(leerRadio);

  const guardarRadio = (valor) => {
    const siguiente = valor === 'todas' ? valor : Number(valor);
    if (siguiente !== 'todas' && !RADIOS_VALIDOS.includes(siguiente)) return;
    setRadio(siguiente);
    localStorage.setItem(STORAGE_KEY, String(siguiente));
  };

  return [radio, guardarRadio];
}

export default useCakeRadius;
