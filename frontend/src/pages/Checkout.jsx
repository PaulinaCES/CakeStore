import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boton } from '../components/Boton.jsx';
import { Campo } from '../components/Campo.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { pedidosApi } from '../services/endpoints.js';
import { precio } from '../utils/format.js';

function fechaMinimaLocal() {
  const ahora = new Date();
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
  return ahora.toISOString().slice(0, 16);
}

export function Checkout() {
  const navegar = useNavigate();
  const toast = useToast();
  const { usuario } = useAuth();
  const { items, pasteleriaId, envioBase, total, vaciar } = useCart();
  const [tipoEntrega, setTipoEntrega] = useState('recoger');
  const [direccion, setDireccion] = useState('');
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [nombre, setNombre] = useState(usuario?.nombre || '');
  const [telefono, setTelefono] = useState(usuario?.telefono || '');
  const [nota, setNota] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (!items.length) return <div className="contenedor seccion"><p className="estado-vacio">No hay productos para registrar.</p></div>;

  const enviar = async (evento) => {
    evento.preventDefault();
    setEnviando(true);
    try {
      const datos = await pedidosApi.crear({
        pasteleria_id: pasteleriaId,
        items: items.map((item) => ({ producto_id: item.producto_id, cantidad: item.cantidad })),
        tipo_entrega: tipoEntrega,
        direccion_entrega: tipoEntrega === 'domicilio' ? direccion : undefined,
        fecha_entrega: fechaEntrega,
        contacto_nombre: nombre.trim(),
        contacto_telefono: telefono.trim(),
        nota_cliente: nota || undefined,
      });
      vaciar();
      toast.exito(`Pedido ${datos.pedido.folio} registrado correctamente.`);
      navegar(`/pedidos/${datos.pedido.id}`);
    } catch (error) {
      toast.error(error.message || 'No se pudo registrar el pedido.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="contenedor seccion">
      <h1>Confirmar pedido</h1>
      <form onSubmit={enviar} className="rejilla rejilla--2">
        <div className="panel">
          <p>La confirmación y el recordatorio se asociarán al correo de tu cuenta: <strong>{usuario?.email}</strong>.</p>
          <p className="texto-tenue">CakeStore registra el pedido, pero no procesa pagos ni envía correos si no hay un proveedor configurado.</p>
          <Campo etiqueta="Fecha y hora de entrega" htmlFor="checkout-fecha-entrega" requerido>
            <input id="checkout-fecha-entrega" className="input" type="datetime-local" min={fechaMinimaLocal()} value={fechaEntrega} onChange={(e) => setFechaEntrega(e.target.value)} required />
          </Campo>
          <Campo etiqueta="Nombre de contacto" htmlFor="checkout-nombre-contacto" requerido>
            <input id="checkout-nombre-contacto" className="input" value={nombre} onChange={(e) => setNombre(e.target.value)} minLength={3} maxLength={120} required />
          </Campo>
          <Campo etiqueta="Teléfono de contacto" htmlFor="checkout-telefono-contacto" requerido>
            <input id="checkout-telefono-contacto" className="input" type="tel" value={telefono} onChange={(e) => setTelefono(e.target.value)} minLength={7} maxLength={30} pattern="[0-9+() -]{7,30}" required />
          </Campo>
          <Campo etiqueta="Tipo de entrega" htmlFor="tipo-entrega">
            <select id="tipo-entrega" className="select" value={tipoEntrega} onChange={(e) => setTipoEntrega(e.target.value)}>
              <option value="recoger">Recoger en pasteleria</option>
              <option value="domicilio">Entrega a domicilio</option>
            </select>
          </Campo>
          {tipoEntrega === 'domicilio' ? (
            <Campo etiqueta="Direccion" htmlFor="direccion">
              <input id="direccion" className="input" value={direccion} onChange={(e) => setDireccion(e.target.value)} required />
            </Campo>
          ) : null}
          <Campo etiqueta="Nota" htmlFor="nota">
            <textarea id="nota" className="textarea" value={nota} onChange={(e) => setNota(e.target.value)} maxLength={500} />
          </Campo>
        </div>
        <aside className="panel">
          <h2>Resumen</h2>
          {items.map((item) => <p key={item.producto_id}>{item.cantidad} × {item.nombre}</p>)}
          <p>Subtotal: <strong>{precio(total)}</strong></p>
          <p>Envio: <strong>{tipoEntrega === 'domicilio' ? precio(envioBase) : precio(0)}</strong></p>
          <h3>Total: {precio(total + (tipoEntrega === 'domicilio' ? envioBase : 0))}</h3>
          <Boton type="submit" variante="primario" cargando={enviando}>Registrar pedido</Boton>
        </aside>
      </form>
    </div>
  );
}

export default Checkout;
