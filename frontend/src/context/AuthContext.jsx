import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../services/endpoints.js';
import { guardarSesion, leerUsuarioGuardado, limpiarSesion, obtenerToken } from '../services/api.js';

const AuthContext = createContext(null);

/** Sesion del usuario: token JWT, datos publicos y rol. */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(() => leerUsuarioGuardado());
  const [pasteleria, setPasteleria] = useState(null);
  const [resumen, setResumen] = useState(null);
  const [cargando, setCargando] = useState(Boolean(obtenerToken()));

  const refrescarPerfil = useCallback(async () => {
    if (!obtenerToken()) {
      setUsuario(null);
      setPasteleria(null);
      setResumen(null);
      setCargando(false);
      return null;
    }
    try {
      const datos = await authApi.perfil();
      setUsuario(datos.usuario);
      setPasteleria(datos.pasteleria ?? null);
      setResumen(datos.resumen ?? null);
      guardarSesion(null, datos.usuario);
      return datos;
    } catch {
      limpiarSesion();
      setUsuario(null);
      setPasteleria(null);
      setResumen(null);
      return null;
    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    refrescarPerfil();
  }, [refrescarPerfil]);

  useEffect(() => {
    const manejarExpiracion = () => {
      setUsuario(null);
      setPasteleria(null);
      setResumen(null);
    };
    window.addEventListener('cake-store:sesion-expirada', manejarExpiracion);
    return () => window.removeEventListener('cake-store:sesion-expirada', manejarExpiracion);
  }, []);

  const iniciarSesion = useCallback(async (email, password) => {
    const datos = await authApi.login({ email, password });
    guardarSesion(datos.token, datos.usuario);
    setUsuario(datos.usuario);
    await refrescarPerfil();
    return datos.usuario;
  }, [refrescarPerfil]);

  const registrarse = useCallback(async (formulario) => {
    const datos = await authApi.registro(formulario);
    guardarSesion(datos.token, datos.usuario);
    setUsuario(datos.usuario);
    await refrescarPerfil();
    return datos.usuario;
  }, [refrescarPerfil]);

  const cerrarSesion = useCallback(async () => {
    try {
      if (obtenerToken()) await authApi.logout();
    } catch {
      // el token puede estar vencido: se ignora
    }
    limpiarSesion();
    setUsuario(null);
    setPasteleria(null);
    setResumen(null);
  }, []);

  const valor = useMemo(
    () => ({
      usuario,
      pasteleria,
      resumen,
      cargando,
      autenticado: Boolean(usuario),
      esAdmin: usuario?.rol === 'admin',
      esVendedor: usuario?.rol === 'vendedor',
      esCliente: usuario?.rol === 'cliente',
      iniciarSesion,
      registrarse,
      cerrarSesion,
      refrescarPerfil,
      setUsuario,
    }),
    [usuario, pasteleria, resumen, cargando, iniciarSesion, registrarse, cerrarSesion, refrescarPerfil]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>.');
  return contexto;
}

export default AuthContext;
