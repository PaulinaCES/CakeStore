export async function comprimirImagen(archivo, maxDimension = 1280) {
  if (!archivo || !archivo.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido.');
  }
  if (!('createImageBitmap' in window)) {
    throw new Error('Este navegador no permite optimizar la imagen. Prueba con una versión reciente.');
  }

  const bitmap = await createImageBitmap(archivo);
  try {
    const escala = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    const ancho = Math.max(1, Math.round(bitmap.width * escala));
    const alto = Math.max(1, Math.round(bitmap.height * escala));
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const contexto = canvas.getContext('2d');
    if (!contexto) throw new Error('No se pudo preparar la imagen.');
    contexto.drawImage(bitmap, 0, 0, ancho, alto);

    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob((resultado) => {
        if (resultado) resolve(resultado);
        else reject(new Error('No se pudo optimizar la imagen.'));
      }, 'image/webp', 0.8);
    });

    const nombre = archivo.name.replace(/\.[^.]+$/, '') || 'imagen';
    return new File([blob], `${nombre}.webp`, { type: 'image/webp' });
  } finally {
    bitmap.close();
  }
}
