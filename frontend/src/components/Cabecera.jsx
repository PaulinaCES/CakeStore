import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Icono } from './Iconos.jsx';
import { Buscador } from './Buscador.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { notificacionesApi } from '../services/endpoints.js';
import { iniciales } from '../utils/format.js';

const ENLACES = [
  { a: '/', texto: 'Inicio', exacto: true },
  { a: '/pastelerias', texto: 'Pastelerias' },
  { a: '/productos', texto: 'Productos' },
  { a: '/mapa', texto: 'Mapa' },
  { a: '/contacto', texto: 'Contacto' },
];

export function Cabecera() {
  const { usuario, autenticado, esAdmin, esVendedor, cerrarSesion, resumen } = useAuth();
  const { cantidadTotal } = useCart();
  const navegar = useNavigate();
  const ubicacion = useLocation();

  const [menuAbierto, setMenuAbierto] = useState(false);
  const [cajonAbierto, setCajonAbierto] = useState(false);
  const [noLeidas, setNoLeidas] = useState(resumen?.notificaciones_no_leidas ?? 0);
  const menuRef = useRef(null);

  useEffect(() => {
    setMenuAbierto(false);
    setCajonAbierto(false);
  }, [ubicacion.pathname]);

  useEffect(() => {
    if (resumen?.notificaciones_no_leidas !== undefined) {
      setNoLeidas(resumen.notificaciones_no_leidas);
    }
  }, [resumen]);

  useEffect(() => {
    if (!autenticado) {
      setNoLeidas(0);
      return undefined;
    }
    let vigente = true;
    notificacionesApi
      .noLeidas()
      .then((datos) => {
        if (vigente) setNoLeidas(datos?.no_leidas ?? 0);
      })
      .catch(() => {});
    return () => {
      vigente = false;
    };
  }, [autenticado, ubicacion.pathname]);

  useEffect(() => {
    const fuera = (evento) => {
      if (menuRef.current && !menuRef.current.contains(evento.target)) setMenuAbierto(false);
    };
    document.addEventListener('mousedown', fuera);
    return () => document.removeEventListener('mousedown', fuera);
  }, []);

  const salir = async () => {
    await cerrarSesion();
    navegar('/');
  };

  const enlacesPanel = esAdmin
    ? [{ a: '/admin', texto: 'Panel de administracion' }]
    : esVendedor
      ? [{ a: '/vendedor', texto: 'Panel de mi pasteleria' }]
      : [];

  return (
    <>
      <header className="cabecera">
        <div className="contenedor cabecera__barra">
          <Link to="/" className="logo" aria-label="CakeStore, inicio">
            <img className="logo__marca" src="/assets/cakestore-logo.svg" alt="" aria-hidden="true" />
            <span className="logo__texto">
              <strong>CakeStore</strong>
              <span>Pastelerias cercanas</span>
            </span>
          </Link>

          <nav className="cabecera__nav" aria-label="Navegacion principal">
            {ENLACES.map((enlace) => (
              <NavLink
                key={enlace.a}
                to={enlace.a}
                end={enlace.exacto}
                className={({ isActive }) => (isActive ? 'activo' : '')}
              >
                {enlace.texto}
              </NavLink>
            ))}
          </nav>

          <div className="cabecera__buscador">
            <Buscador placeholder="Buscar pasteles o pastelerias..." />
          </div>

          <div className="cabecera__acciones">
            {autenticado ? (
              <Link to="/notificaciones" className="icono-btn" aria-label="Notificaciones" title="Notificaciones">
                <Icono nombre="campana" tamano={19} />
                {noLeidas > 0 ? <span className="icono-btn__contador">{noLeidas > 9 ? '9+' : noLeidas}</span> : null}
              </Link>
            ) : null}

            <Link to="/carrito" className="icono-btn" aria-label="Carrito de compras" title="Carrito">
              <Icono nombre="carrito" tamano={19} />
              {cantidadTotal > 0 ? <span className="icono-btn__contador">{cantidadTotal}</span> : null}
            </Link>

            {autenticado ? (
              <div className="menu-usuario" ref={menuRef}>
                <button
                  type="button"
                  className="menu-usuario__boton"
                  onClick={() => setMenuAbierto((valor) => !valor)}
                  aria-haspopup="true"
                  aria-expanded={menuAbierto}
                >
                  <span className="avatar">{iniciales(usuario.nombre)}</span>
                  <span className="menu-usuario__nombre">{usuario.nombre.split(' ')[0]}</span>
                  <Icono nombre="chevron-abajo" tamano={14} />
                </button>

                {menuAbierto ? (
                  <div className="menu-usuario__lista" role="menu">
                    <div className="menu-usuario__cabecera">
                      <strong>{usuario.nombre}</strong>
                      <span>{usuario.rol}</span>
                    </div>
                    <div className="menu-usuario__separador" />

                    <Link to="/perfil" role="menuitem">
                      Mi perfil
                    </Link>
                    <Link to="/notificaciones" role="menuitem">
                      Notificaciones {noLeidas > 0 ? `(${noLeidas})` : ''}
                    </Link>

                    {!esAdmin && !esVendedor ? (
                      <>
                        <Link to="/pedidos" role="menuitem">
                          Mis pedidos
                        </Link>
                        <Link to="/encargos" role="menuitem">
                          Mis encargos
                        </Link>
                      </>
                    ) : null}

                    {enlacesPanel.map((enlace) => (
                      <Link key={enlace.a} to={enlace.a} role="menuitem">
                        {enlace.texto}
                      </Link>
                    ))}

                    <div className="menu-usuario__separador" />
                    <button type="button" onClick={salir} role="menuitem">
                      Cerrar sesion
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="fila" style={{ gap: 8 }}>
                <Link to="/login" className="btn btn--texto btn--sm">
                  Iniciar sesion
                </Link>
                <Link to="/registro" className="btn btn--primario btn--sm">
                  Registrarse
                </Link>
              </div>
            )}

            <button
              type="button"
              className="icono-btn cabecera__movil"
              aria-label="Abrir menu"
              onClick={() => setCajonAbierto(true)}
            >
              <Icono nombre="menu" tamano={20} />
            </button>
          </div>
        </div>
      </header>

      {cajonAbierto ? (
        <>
          <div className="cajon-fondo" onClick={() => setCajonAbierto(false)} />
          <aside className="cajon" role="dialog" aria-label="Menu de navegacion">
            <div className="cajon__cabecera">
              <span className="logo__texto">
                <strong>CakeStore</strong>
              </span>
              <button
                type="button"
                className="icono-btn"
                aria-label="Cerrar menu"
                onClick={() => setCajonAbierto(false)}
              >
                <Icono nombre="cerrar" tamano={18} />
              </button>
            </div>

            <div className="cajon__buscador" style={{ marginBottom: 16 }}>
              <Buscador placeholder="Buscar..." />
            </div>

            <nav className="cajon__enlaces">
              {ENLACES.map((enlace) => (
                <Link key={enlace.a} to={enlace.a}>
                  {enlace.texto}
                </Link>
              ))}
            </nav>

            <div className="menu-usuario__separador" />

            <nav className="cajon__enlaces">
              {autenticado ? (
                <>
                  <Link to="/perfil">Mi perfil</Link>
                  <Link to="/notificaciones">Notificaciones</Link>
                  {!esAdmin && !esVendedor ? (
                    <>
                      <Link to="/pedidos">Mis pedidos</Link>
                      <Link to="/encargos">Mis encargos</Link>
                    </>
                  ) : null}
                  {enlacesPanel.map((enlace) => (
                    <Link key={enlace.a} to={enlace.a}>
                      {enlace.texto}
                    </Link>
                  ))}
                  <button type="button" onClick={salir}>
                    Cerrar sesion
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login">Iniciar sesion</Link>
                  <Link to="/registro">Crear cuenta</Link>
                </>
              )}
            </nav>
          </aside>
        </>
      ) : null}
    </>
  );
}

export default Cabecera;
