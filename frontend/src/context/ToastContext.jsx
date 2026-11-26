import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);

let contador = 0;

/** Avisos flotantes (toast) reutilizables en toda la aplicacion. */
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const cerrar = useCallback((id) => {
    setToasts((actuales) => actuales.filter((t) => t.id !== id));
  }, []);

  const mostrar = useCallback(
    (mensaje, tipo = 'info', duracion = 4200) => {
      contador += 1;
      const id = contador;
      setToasts((actuales) => [...actuales, { id, mensaje, tipo }]);
      if (duracion > 0) {
        setTimeout(() => cerrar(id), duracion);
      }
      return id;
    },
    [cerrar]
  );

  const valor = useMemo(
    () => ({
      mostrar,
      exito: (mensaje, duracion) => mostrar(mensaje, 'exito', duracion),
      error: (mensaje, duracion) => mostrar(mensaje, 'error', duracion),
      info: (mensaje, duracion) => mostrar(mensaje, 'info', duracion),
      cerrar,
    }),
    [mostrar, cerrar]
  );

  return (
    <ToastContext.Provider value={valor}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast toast--${toast.tipo}`}>
            <span>{toast.mensaje}</span>
            <button
              type="button"
              className="toast__cerrar"
              onClick={() => cerrar(toast.id)}
              aria-label="Cerrar aviso"
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const contexto = useContext(ToastContext);
  if (!contexto) throw new Error('useToast debe usarse dentro de <ToastProvider>.');
  return contexto;
}

export default ToastContext;
