import { useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { Campo } from '../components/Campo.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function Registro() {
  const navegar = useNavigate();
  const toast = useToast();
  const [parametros] = useSearchParams();
  const { autenticado, registrarse } = useAuth();
  const rolInicial = parametros.get('rol') === 'vendedor' ? 'vendedor' : 'cliente';
  const [formulario, setFormulario] = useState({ nombre: '', email: '', password: '', telefono: '', rol: rolInicial });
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
      const usuario = await registrarse(formulario);
      toast.exito('Cuenta creada correctamente.');
      navegar(usuario.rol === 'vendedor' ? '/vendedor' : '/');
    } catch (error) {
      toast.error(error.message || 'No se pudo crear la cuenta.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="contenedor seccion" style={{ maxWidth: 560 }}>
      <div className="panel">
        <span className="eyebrow">Crear cuenta</span>
        <h1>Registro en CakeStore</h1>
        <form onSubmit={enviar}>
          <Campo etiqueta="Nombre" htmlFor="registro-nombre">
            <input id="registro-nombre" className="input" name="nombre" value={formulario.nombre} onChange={cambiar} minLength={3} maxLength={120} required />
          </Campo>
          <Campo etiqueta="Correo electronico" htmlFor="registro-email">
            <input id="registro-email" className="input" type="email" name="email" value={formulario.email} onChange={cambiar} required />
          </Campo>
          <Campo etiqueta="Contrasena" htmlFor="registro-password">
            <input id="registro-password" className="input" type="password" name="password" value={formulario.password} onChange={cambiar} minLength={8} maxLength={72} required />
          </Campo>
          <Campo etiqueta="Telefono" htmlFor="registro-telefono">
            <input id="registro-telefono" className="input" name="telefono" value={formulario.telefono} onChange={cambiar} maxLength={30} />
          </Campo>
          <Campo etiqueta="Tipo de cuenta" htmlFor="registro-rol">
            <select id="registro-rol" className="select" name="rol" value={formulario.rol} onChange={cambiar}>
              <option value="cliente">Cliente</option>
              <option value="vendedor">Vendedor</option>
            </select>
          </Campo>
          <Boton type="submit" variante="primario" cargando={enviando}>Crear cuenta</Boton>
        </form>
        <p className="texto-suave" style={{ marginTop: 16 }}>
          ¿Ya tienes cuenta? <Link to="/login">Inicia sesion</Link>
        </p>
      </div>
    </div>
  );
}

export default Registro;
