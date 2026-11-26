import { NavLink, Outlet } from 'react-router-dom';
import { Icono } from '../components/Iconos.jsx';

/** Menu lateral segun el tipo de panel. */
const MENUS = {
  vendedor: [
    { a: '/vendedor', texto: 'Resumen', icono: 'panel', exacto: true },
    { a: '/vendedor/pasteleria', texto: 'Mi pasteleria', icono: 'torta' },
    { a: '/vendedor/productos', texto: 'Productos', icono: 'pastel' },
    { a: '/vendedor/pedidos', texto: 'Pedidos', icono: 'paquete' },
    { a: '/vendedor/encargos', texto: 'Agenda de encargos', icono: 'calendario' },
    { a: '/vendedor/resenas', texto: 'Calificaciones', icono: 'estrella' },
    { a: '/vendedor/clientes', texto: 'Clientes', icono: 'usuario' },
  ],
  admin: [
    { a: '/admin', texto: 'Resumen', icono: 'panel', exacto: true },
    { a: '/admin/usuarios', texto: 'Usuarios', icono: 'usuario' },
    { a: '/admin/pastelerias', texto: 'Pastelerias', icono: 'torta' },
    { a: '/admin/resenas', texto: 'Moderar resenas', icono: 'estrella' },
    { a: '/admin/pedidos', texto: 'Pedidos', icono: 'paquete' },
    { a: '/admin/encargos', texto: 'Encargos', icono: 'calendario' },
    { a: '/admin/estadisticas', texto: 'Estadisticas', icono: 'tendencia' },
    { a: '/admin/contacto', texto: 'Mensajes', icono: 'correo' },
  ],
};

/** Estructura comun de los paneles (vendedor y administrador). */
export function PanelLayout({ tipo = 'vendedor' }) {
  const enlaces = MENUS[tipo] || MENUS.vendedor;

  return (
    <div className="contenedor">
      <div className="con-panel">
        <aside className="panel-lateral">
          <p className="panel-lateral__titulo">
            {tipo === 'admin' ? 'Administracion' : 'Mi negocio'}
          </p>
          <nav className="panel-lateral__enlaces">
            {enlaces.map((enlace) => (
              <NavLink
                key={enlace.a}
                to={enlace.a}
                end={enlace.exacto}
                className={({ isActive }) => (isActive ? 'activo' : '')}
              >
                <Icono nombre={enlace.icono} tamano={17} />
                {enlace.texto}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default PanelLayout;
