import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Cabecera } from '../components/Cabecera.jsx';
import { Pie } from '../components/Pie.jsx';
import { BarraComparacionProductos } from '../components/BarraComparacionProductos.jsx';

/** Estructura comun: cabecera fija, contenido y pie de pagina. */
export function Layout() {
  const ubicacion = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [ubicacion.pathname]);

  return (
    <div className="app">
      <Cabecera />
      <main className="app__contenido">
        <Outlet />
      </main>
      <BarraComparacionProductos />
      <Pie />
    </div>
  );
}

export default Layout;
