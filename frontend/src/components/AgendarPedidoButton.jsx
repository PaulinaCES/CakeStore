import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Boton } from './Boton.jsx';
import { Campo } from './Campo.jsx';
import { Modal } from './Modal.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { pedidosApi } from '../services/endpoints.js';

function fechaMinimaLocal() {
  const ahora = new Date();
  ahora.setMinutes(ahora.getMinutes() - ahora.getTimezoneOffset());
  return ahora.toISOString().slice(0, 16);
}

export function AgendarPedidoButton({ producto, pasteleria }) {
  const navegar = useNavigate();
  const toast = useToast();
  const { usuario } = useAuth();
  const [abierto, setAbierto] = useState(false);
  const [fechaEntrega, setFechaEntrega] = useState('');
  const [nombre, setNombre] = useState(usuario?.nombre || '');
  const [telefono, setTelefono] = useState(usuario?.telefono || '');
  const [notas, setNotas] = useState('');
  const [folio, setFolio] = useState('');
  const [enviando, setEnviando] = useState(false);
  const formularioId = `agendar-pedido-${producto.id}`;

  if (pasteleria?.tipo === 'comercial') return null;

  const abrir = () => {
    if (!usuario) {
      toast.info('Inicia sesión con una cuenta de cliente para agendar el pedido.');
      navegar('/login');
      return;
    }
    if (usuario.rol !== 'cliente') {
      toast.error('Solo una cuenta de cliente puede agendar pedidos.');
      return;
    }
    setNombre(usuario.nombre || '');
    setTelefono(usuario.telefono || '');
    setAbierto(true);
  };

  const cerrar = () => {
    setAbierto(false);
    setFolio('');
  };

  const confirmar = async (evento) => {
    evento.preventDefault();
    const fechaProgramada = new Date(fechaEntrega);
    if (!Number.isFinite(fechaProgramada.getTime()) || fechaProgramada <= new Date()) {
      toast.error('Elige una fecha y hora futuras para la entrega.');
      return;
    }

    setEnviando(true);
    try {
      const resultado = await pedidosApi.crear({
        pasteleria_id: pasteleria.id,
        items: [{ producto_id: producto.id, cantidad: 1 }],
        tipo_entrega: 'recoger',
        fecha_entrega: fechaEntrega,
        contacto_nombre: nombre.trim(),
        contacto_telefono: telefono.trim(),
        nota_cliente: notas.trim() || undefined,
        metodo_pago: 'efectivo',
      });
      setFolio(resultado.pedido.folio);
      toast.exito(`Pedido agendado. Folio ${resultado.pedido.folio}.`);
    } catch (error) {
      toast.error(error.message || 'No se pudo agendar el pedido.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <Boton
        variante="contorno"
        tamano="sm"
        icono="calendario"
        onClick={abrir}
        deshabilitado={Number(producto.existencias) <= 0}
      >
        Agendar pedido
      </Boton>
      <Modal
        abierto={abierto}
        titulo={folio ? 'Pedido agendado' : `Agendar ${producto.nombre}`}
        onCerrar={cerrar}
        pie={folio ? null : (
          <>
            <Boton variante="texto" onClick={cerrar}>Cancelar</Boton>
            <Boton type="submit" form={formularioId} variante="primario" cargando={enviando}>
              Confirmar pedido
            </Boton>
          </>
        )}
      >
        {folio ? (
          <div>
            <p>Tu pedido para <strong>{pasteleria.nombre}</strong> quedó registrado en MySQL.</p>
            <p className="aviso aviso--exito"><strong>Folio: {folio}</strong></p>
            <p className="texto-tenue">El vendedor podrá verlo en su panel. CakeStore no procesa pagos ni envía correos.</p>
            <Boton variante="primario" onClick={cerrar}>Listo</Boton>
          </div>
        ) : (
          <form id={formularioId} onSubmit={confirmar}>
            <p>Pedido para recoger en <strong>{pasteleria.nombre}</strong>. No se realizará ningún pago en línea.</p>
            <Campo etiqueta="Fecha y hora de entrega" htmlFor={`${formularioId}-fecha`} requerido>
              <input
                id={`${formularioId}-fecha`}
                className="input"
                type="datetime-local"
                min={fechaMinimaLocal()}
                value={fechaEntrega}
                onChange={(evento) => setFechaEntrega(evento.target.value)}
                required
              />
            </Campo>
            <Campo etiqueta="Nombre de contacto" htmlFor={`${formularioId}-nombre`} requerido>
              <input
                id={`${formularioId}-nombre`}
                className="input"
                value={nombre}
                onChange={(evento) => setNombre(evento.target.value)}
                minLength={3}
                maxLength={120}
                required
              />
            </Campo>
            <Campo etiqueta="Teléfono de contacto" htmlFor={`${formularioId}-telefono`} requerido>
              <input
                id={`${formularioId}-telefono`}
                className="input"
                type="tel"
                value={telefono}
                onChange={(evento) => setTelefono(evento.target.value)}
                minLength={7}
                maxLength={30}
                pattern="[0-9+() -]{7,30}"
                required
              />
            </Campo>
            <Campo etiqueta="Notas para la pastelería" htmlFor={`${formularioId}-notas`}>
              <textarea
                id={`${formularioId}-notas`}
                className="textarea"
                value={notas}
                onChange={(evento) => setNotas(evento.target.value)}
                maxLength={280}
              />
            </Campo>
          </form>
        )}
      </Modal>
    </>
  );
}
