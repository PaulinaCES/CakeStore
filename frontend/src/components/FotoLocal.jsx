import { useState } from 'react';
import { API_BASE_URL } from '../services/api.js';

export function FotoLocal({ src, alt = '', fallback = 'Sin foto', className = '' }) {
  const [fallo, setFallo] = useState(false);
  const esSubidaLocal = typeof src === 'string' && src.startsWith('/uploads/');
  const url = esSubidaLocal ? `${API_BASE_URL}${src}` : '';

  if (!esSubidaLocal || fallo) {
    return (
      <div className={`foto-local__sin-imagen ${className}`.trim()} role="img" aria-label={fallback}>
        {fallback}
      </div>
    );
  }

  return <img className={className} src={url} alt={alt} loading="lazy" decoding="async" onError={() => setFallo(true)} />;
}
