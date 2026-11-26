import { useState } from 'react';
import { useApi } from '../hooks/useApi.js';
import { useToast } from '../context/ToastContext.jsx';
import { notificacionesApi } from '../services/endpoints.js';

export function Notificaciones() {
  const toast = useToast();
  const { datos, cargando, error, setDatos } = useApi(() => notificacionesApi.listar(), [], { valorInicial: { notificaciones: [] } });
  const [eliminando, setEliminando] = useState(false);

  const eliminar = async (id) => {
    setEliminando(true);
    try {
      await notificacionesApi.eliminar(id);
      setDatos((actual) => ({
        ...actual,
        notificaciones: (actual?.notificaciones || []).filter((notificacion) => notificacion.id !== id),
      }));
      toast.exito('Notificacion eliminada.');
    } catch (requestError) {
      toast.error(requestError.message || 'No se pudo eliminar la notificacion.');
    } finally {
      setEliminando(false);
    }
  };

  return (
    <div className="contenedor seccion">
      <h1>Notificaciones</h1>
      {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (
        (datos?.notificaciones || []).map((notificacion) => (
          <div className="panel" key={notificacion.id} style={{ marginBottom: 10 }}>
            <div className="fila" style={{ justifyContent: 'space-between' }}>
              <strong>{notificacion.titulo}</strong>
              <button
                type="button"
                className="icono-btn"
                aria-label={`Eliminar notificacion: ${notificacion.titulo}`}
                title="Eliminar notificacion"
                disabled={eliminando}
                onClick={() => eliminar(notificacion.id)}
              >
                ×
              </button>
            </div>
            <p>{notificacion.mensaje}</p>
          </div>
        ))
      )}
    </div>
  );
}
export default Notificaciones;
