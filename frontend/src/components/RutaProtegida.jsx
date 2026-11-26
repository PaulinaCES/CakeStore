import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { Spinner } from './Spinner.jsx';

/**
 * Protege rutas privadas.
 * - Sin sesion: redirige a /login recordando el destino.
 * - Con sesion pero rol no autorizado: redirige a /sin-acceso.
 */
export function RutaProtegida({ children, roles }) {
  const { autenticado, cargando, usuario } = useAuth();
  const ubicacion = useLocation();

  if (cargando) {
    return <Spinner centro />;
  }

  if (!autenticado) {
    return <Navigate to="/login" replace state={{ desde: ubicacion.pathname + ubicacion.search }} />;
  }

  if (roles && roles.length > 0 && !roles.includes(usuario?.rol)) {
    return <Navigate to="/sin-acceso" replace />;
  }

  return children;
}

export default RutaProtegida;
