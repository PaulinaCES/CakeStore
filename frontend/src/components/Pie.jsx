import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icono } from './Iconos.jsx';
import { Boton } from './Boton.jsx';
import { Campo } from './Campo.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { contactoApi } from '../services/endpoints.js';

/**
 * Pie de pagina con informacion de contacto y formulario que guarda el
 * mensaje en la base de datos (POST /api/contacto) para que el administrador
 * lo revise desde su panel.
 */
export function Pie() {
  const toast = useToast();
  const [formulario, setFormulario] = useState({ nombre: '', email: '', asunto: '', mensaje: '' });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  const cambiar = (campo) => (evento) => setFormulario((actual) => ({ ...actual, [campo]: evento.target.value }));

  const enviar = async (evento) => {
    evento.preventDefault();
    setError('');

    if (formulario.nombre.trim().length < 3) return setError('Escriba su nombre completo.');
    if (!/^\S+@\S+\.\S+$/.test(formulario.email)) return setError('Escriba un correo electronico valido.');
    if (formulario.mensaje.trim().length < 10) return setError('El mensaje debe tener al menos 10 caracteres.');

    setEnviando(true);
    try {
      const respuesta = await contactoApi.enviar({
        nombre: formulario.nombre.trim(),
        email: formulario.email.trim(),
        asunto: formulario.asunto.trim() || null,
        mensaje: formulario.mensaje.trim(),
      });
      toast.exito(respuesta?.mensaje || 'Mensaje enviado.');
      setFormulario({ nombre: '', email: '', asunto: '', mensaje: '' });
    } catch (fallo) {
      setError(fallo.message || 'No se pudo enviar el mensaje.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <footer className="pie">
      <div className="contenedor">
        <div className="pie__rejilla">
          <div>
            <div className="logo" style={{ marginBottom: 14 }}>
              <img className="logo__marca" src="/assets/cakestore-logo.svg" alt="" aria-hidden="true" />
              <span className="logo__texto">
                <strong>CakeStore</strong>
                <span>Pastelerias cercanas</span>
              </span>
            </div>
            <p>
              Directorio y marketplace de pastelerias comerciales e independientes. Descubre, compara y pide en
              establecimientos cercanos a ti.
            </p>
          </div>

          <div>
            <h4>Explorar</h4>
            <ul>
              <li>
                <Link to="/pastelerias">Pastelerias</Link>
              </li>
              <li>
                <Link to="/productos">Productos</Link>
              </li>
              <li>
                <Link to="/mapa">Mapa de pastelerias</Link>
              </li>
              <li>
                <Link to="/comparar">Comparar pastelerias</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Cuenta</h4>
            <ul>
              <li>
                <Link to="/registro">Crear cuenta</Link>
              </li>
              <li>
                <Link to="/login">Iniciar sesion</Link>
              </li>
              <li>
                <Link to="/registro?rol=vendedor">Registrar mi pasteleria</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4>Contacto</h4>
            <ul className="pie__contacto" style={{ marginBottom: 14 }}>
              <li>
                <Icono nombre="correo" tamano={16} />
                <span>contacto@cakestore.demo</span>
              </li>
              <li>
                <Icono nombre="telefono" tamano={16} />
                <span>+52 55 0000 0000</span>
              </li>
              <li>
                <Icono nombre="ubicacion" tamano={16} />
                <span>Ciudad de Mexico, Mexico</span>
              </li>
            </ul>

            <form className="pie__formulario" onSubmit={enviar} noValidate>
              <Campo htmlFor="contacto-nombre">
                <input
                  id="contacto-nombre"
                  className="input"
                  placeholder="Su nombre"
                  value={formulario.nombre}
                  onChange={cambiar('nombre')}
                  maxLength={120}
                />
              </Campo>
              <Campo htmlFor="contacto-email">
                <input
                  id="contacto-email"
                  className="input"
                  type="email"
                  placeholder="Su correo electronico"
                  value={formulario.email}
                  onChange={cambiar('email')}
                  maxLength={160}
                />
              </Campo>
              <Campo htmlFor="contacto-asunto">
                <input
                  id="contacto-asunto"
                  className="input"
                  placeholder="Asunto"
                  value={formulario.asunto}
                  onChange={cambiar('asunto')}
                  maxLength={160}
                />
              </Campo>
              <Campo htmlFor="contacto-mensaje">
                <textarea
                  id="contacto-mensaje"
                  className="textarea"
                  placeholder="Escriba su mensaje"
                  rows={3}
                  value={formulario.mensaje}
                  onChange={cambiar('mensaje')}
                  maxLength={2000}
                />
              </Campo>

              {error ? <p className="aviso aviso--error" style={{ marginBottom: 0 }}>{error}</p> : null}

              <Boton type="submit" variante="suave" tamano="sm" cargando={enviando}>
                Enviar mensaje
              </Boton>
            </form>
          </div>
        </div>

        <div className="pie__legal">
          <span>© {new Date().getFullYear()} CakeStore. Proyecto de demostracion.</span>
          <span>
            Mapas y geocodificacion: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. Las
            sucursales comerciales se buscan en OpenStreetMap; los catalogos enlazan a sitios oficiales.
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Pie;
