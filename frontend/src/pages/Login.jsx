import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { Campo } from '../components/Campo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function Login() {
  const navegar = useNavigate();
  const ubicacion = useLocation();
  const toast = useToast();
  const { autenticado, iniciarSesion } = useAuth();
  const [formulario, setFormulario] = useState({ email: '', password: '' });
  const [enviando, setEnviando] = useState(false);

  if (autenticado) return <Navigate to="/" replace />;

  const cambiar = (evento) => {
    const { name, value } = evento.target;
    setFormulario((actual) => ({ ...actual, [name]: value }));
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setEnviando(true);
    try {
      const usuario = await iniciarSesion(formulario.email, formulario.password);
      toast.exito('Sesion iniciada.');
      if (usuario.rol === 'admin') navegar('/admin');
      else if (usuario.rol === 'vendedor') navegar('/vendedor');
      else navegar(ubicacion.state?.desde || '/');
    } catch (error) {
      toast.error(error.message || 'No se pudo iniciar sesion.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="contenedor seccion" style={{ maxWidth: 520 }}>
      <div className="panel">
        <span className="eyebrow">Mi cuenta</span>
        <h1>Iniciar sesion</h1>
        <form onSubmit={enviar}>
          <Campo etiqueta="Correo electronico" htmlFor="login-email">
            <input id="login-email" className="input" type="email" name="email" value={formulario.email} onChange={cambiar} required />
          </Campo>
          <Campo etiqueta="Contrasena" htmlFor="login-password">
            <input id="login-password" className="input" type="password" name="password" value={formulario.password} onChange={cambiar} required />
          </Campo>
          <Boton type="submit" variante="primario" cargando={enviando}>Entrar</Boton>
        </form>
        <p className="texto-suave" style={{ marginTop: 16 }}>
          ¿No tienes cuenta? <Link to="/registro">Registrate</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
