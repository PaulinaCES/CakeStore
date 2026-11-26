import { EstadoVacio } from '../components/EstadoVacio.jsx';
import { Boton } from '../components/Boton.jsx';

function Pendiente({ titulo, mensaje }) {
  return (
    <div className="contenedor seccion">
      <EstadoVacio
        titulo={titulo}
        mensaje={mensaje}
        accion={<Boton variante="contorno" a="/">Volver al inicio</Boton>}
      />
    </div>
  );
}

export function MisEncargos() { return <Pendiente titulo="Mis encargos" mensaje="Esta seccion quedara disponible en el siguiente bloque." />; }
export function EncargoDetalle() { return <Pendiente titulo="Detalle del encargo" mensaje="La agenda de encargos se habilitara en el siguiente bloque." />; }
export function MisResenas() { return <Pendiente titulo="Mis resenas" mensaje="Las calificaciones se habilitaran en el siguiente bloque." />; }

export function VendedorMiPasteleria() { return <Pendiente titulo="Mi pasteleria" mensaje="El formulario de registro se completara en el siguiente bloque." />; }
export function VendedorProductos() { return <Pendiente titulo="Productos del vendedor" mensaje="La gestion de catalogo se completara en el siguiente bloque." />; }
export function VendedorProductoForm() { return <Pendiente titulo="Producto" mensaje="El formulario de productos se completara en el siguiente bloque." />; }
export function VendedorPedidos() { return <Pendiente titulo="Pedidos del vendedor" mensaje="La gestion operativa de pedidos se completara en el siguiente bloque." />; }
export function VendedorAgenda() { return <Pendiente titulo="Agenda de encargos" mensaje="Esta agenda quedara para el siguiente bloque." />; }
export function VendedorResenas() { return <Pendiente titulo="Resenas del vendedor" mensaje="Las calificaciones se habilitaran en el siguiente bloque." />; }
export function VendedorClientes() { return <Pendiente titulo="Mis clientes" mensaje="El listado de clientes se completara en el siguiente bloque." />; }

export function AdminPanel() { return <Pendiente titulo="Panel administrativo" mensaje="El resumen administrativo se completara en el siguiente bloque." />; }
export function AdminUsuarios() { return <Pendiente titulo="Usuarios" mensaje="La administracion de usuarios se completara en el siguiente bloque." />; }
export function AdminPastelerias() { return <Pendiente titulo="Pastelerias" mensaje="La aprobacion de pastelerias se completara en el siguiente bloque." />; }
export function AdminResenas() { return <Pendiente titulo="Resenas" mensaje="La moderacion de resenas se completara en el siguiente bloque." />; }
export function AdminPedidos() { return <Pendiente titulo="Pedidos" mensaje="La administracion de pedidos se completara en el siguiente bloque." />; }
export function AdminEncargos() { return <Pendiente titulo="Encargos" mensaje="La administracion de encargos se completara en el siguiente bloque." />; }
export function AdminEstadisticas() { return <Pendiente titulo="Estadisticas" mensaje="Las metricas administrativas se completaran en el siguiente bloque." />; }
export function AdminContacto() { return <Pendiente titulo="Mensajes de contacto" mensaje="La bandeja administrativa se completara en el siguiente bloque." />; }
