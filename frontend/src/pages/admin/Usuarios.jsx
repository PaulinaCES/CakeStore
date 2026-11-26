import { useState } from 'react';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { adminApi } from '../../services/endpoints.js';
export default function UsuariosAdmin() {
  const toast = useToast(); const [filtro, setFiltro] = useState('');
  const { datos, cargando, error } = useApi(() => adminApi.usuarios(filtro ? { buscar: filtro } : {}), [filtro], { valorInicial: { usuarios: [] } });
  const actualizar = async (fn) => { try { await fn(); toast.exito('Usuario actualizado.'); window.location.reload(); } catch (e) { toast.error(e.message); } };
  return <div><h1>Usuarios</h1><input className="input" placeholder="Buscar nombre o correo" value={filtro} onChange={(e) => setFiltro(e.target.value)} />
    {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : <div className="tabla-envoltura"><table className="tabla"><thead><tr><th>Usuario</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{(datos?.usuarios || []).map((u) => <tr key={u.id}><td>{u.nombre}<br />{u.email}</td><td><select className="select" value={u.rol} onChange={(e) => actualizar(() => adminApi.cambiarRolUsuario(u.id, e.target.value))}>{['cliente','vendedor','admin'].map((r) => <option key={r}>{r}</option>)}</select></td><td>{u.estado}</td><td><button className="btn btn--texto" onClick={() => actualizar(() => adminApi.cambiarEstadoUsuario(u.id, u.estado === 'activo' ? 'suspendido' : 'activo'))}>{u.estado === 'activo' ? 'Suspender' : 'Reactivar'}</button></td></tr>)}</tbody></table></div>}
  </div>;
}
