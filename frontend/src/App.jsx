import { Routes, Route } from 'react-router-dom';
import { Layout } from './layouts/Layout.jsx';
import { PanelLayout } from './layouts/PanelLayout.jsx';
import { RutaProtegida } from './components/RutaProtegida.jsx';

/* Paginas publicas y de cliente */
import Inicio from './pages/Inicio.jsx';
import Buscar from './pages/Buscar.jsx';
import Pastelerias from './pages/Pastelerias.jsx';
import PasteleriaDetalle from './pages/PasteleriaDetalle.jsx';
import Productos from './pages/Productos.jsx';
import ProductoDetalle from './pages/ProductoDetalle.jsx';
import Mapa from './pages/Mapa.jsx';
import Comparar from './pages/Comparar.jsx';
import CompararProductos from './pages/CompararProductos.jsx';
import Contacto from './pages/Contacto.jsx';
import Login from './pages/Login.jsx';
import Registro from './pages/Registro.jsx';
import SinAcceso from './pages/SinAcceso.jsx';
import NoEncontrado from './pages/NoEncontrado.jsx';
import Carrito from './pages/Carrito.jsx';
import Checkout from './pages/Checkout.jsx';
import MisPedidos from './pages/MisPedidos.jsx';
import PedidoDetalle from './pages/PedidoDetalle.jsx';
import Perfil from './pages/Perfil.jsx';
import Notificaciones from './pages/Notificaciones.jsx';
import MisEncargos from './pages/MisEncargos.jsx';
import EncargoDetalle from './pages/EncargoDetalle.jsx';

/* Panel del vendedor */
import VendedorPanel from './pages/vendedor/Panel.jsx';
import VendedorMiPasteleria from './pages/vendedor/MiPasteleria.jsx';
import VendedorProductos from './pages/vendedor/Productos.jsx';
import VendedorProductoForm from './pages/vendedor/ProductoForm.jsx';
import VendedorPedidos from './pages/vendedor/Pedidos.jsx';
import VendedorAgenda from './pages/vendedor/Agenda.jsx';
import VendedorResenas from './pages/vendedor/Resenas.jsx';
import VendedorClientes from './pages/vendedor/Clientes.jsx';

/* Panel del administrador */
import AdminPanel from './pages/admin/Panel.jsx';
import AdminUsuarios from './pages/admin/Usuarios.jsx';
import AdminPastelerias from './pages/admin/Pastelerias.jsx';
import AdminResenas from './pages/admin/Resenas.jsx';
import AdminPedidos from './pages/admin/Pedidos.jsx';
import AdminEncargos from './pages/admin/Encargos.jsx';
import AdminEstadisticas from './pages/admin/Estadisticas.jsx';
import AdminContacto from './pages/admin/Contacto.jsx';

/**
 * Mapa de rutas de CakeStore.
 *
 * - Todo cuelga del <Layout> (cabecera + contenido + pie).
 * - Las rutas de vendedor y administrador estan protegidas por rol.
 */
export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Publicas */}
        <Route index element={<Inicio />} />
        <Route path="buscar" element={<Buscar />} />
        <Route path="pastelerias" element={<Pastelerias />} />
        <Route path="pastelerias/:idOrSlug" element={<PasteleriaDetalle />} />
        <Route path="productos" element={<Productos />} />
        <Route path="productos/:id" element={<ProductoDetalle />} />
        <Route path="mapa" element={<Mapa />} />
        <Route path="comparar" element={<Comparar />} />
        <Route path="comparar-productos" element={<CompararProductos />} />
        <Route path="contacto" element={<Contacto />} />
        <Route path="login" element={<Login />} />
        <Route path="registro" element={<Registro />} />
        <Route path="sin-acceso" element={<SinAcceso />} />
        <Route path="carrito" element={<Carrito />} />

        {/* Cliente */}
        <Route
          path="checkout"
          element={
            <RutaProtegida roles={['cliente']}>
              <Checkout />
            </RutaProtegida>
          }
        />
        <Route
          path="pedidos"
          element={
            <RutaProtegida roles={['cliente']}>
              <MisPedidos />
            </RutaProtegida>
          }
        />
        <Route
          path="pedidos/:id"
          element={
            <RutaProtegida>
              <PedidoDetalle />
            </RutaProtegida>
          }
        />
        <Route
          path="encargos"
          element={
            <RutaProtegida roles={['cliente']}>
              <MisEncargos />
            </RutaProtegida>
          }
        />
        <Route
          path="encargos/:id"
          element={
            <RutaProtegida>
              <EncargoDetalle />
            </RutaProtegida>
          }
        />
        {/* Cualquier usuario con sesion */}
        <Route
          path="perfil"
          element={
            <RutaProtegida>
              <Perfil />
            </RutaProtegida>
          }
        />
        <Route
          path="notificaciones"
          element={
            <RutaProtegida>
              <Notificaciones />
            </RutaProtegida>
          }
        />

        {/* Panel del vendedor */}
        <Route
          path="vendedor"
          element={
            <RutaProtegida roles={['vendedor']}>
              <PanelLayout tipo="vendedor" />
            </RutaProtegida>
          }
        >
          <Route index element={<VendedorPanel />} />
          <Route path="pasteleria" element={<VendedorMiPasteleria />} />
          <Route path="productos" element={<VendedorProductos />} />
          <Route path="productos/nuevo" element={<VendedorProductoForm />} />
          <Route path="productos/:id" element={<VendedorProductoForm />} />
          <Route path="pedidos" element={<VendedorPedidos />} />
          <Route path="encargos" element={<VendedorAgenda />} />
          <Route path="resenas" element={<VendedorResenas />} />
          <Route path="clientes" element={<VendedorClientes />} />
        </Route>

        {/* Panel del administrador */}
        <Route
          path="admin"
          element={
            <RutaProtegida roles={['admin']}>
              <PanelLayout tipo="admin" />
            </RutaProtegida>
          }
        >
          <Route index element={<AdminPanel />} />
          <Route path="usuarios" element={<AdminUsuarios />} />
          <Route path="pastelerias" element={<AdminPastelerias />} />
          <Route path="resenas" element={<AdminResenas />} />
          <Route path="pedidos" element={<AdminPedidos />} />
          <Route path="encargos" element={<AdminEncargos />} />
          <Route path="estadisticas" element={<AdminEstadisticas />} />
          <Route path="contacto" element={<AdminContacto />} />
        </Route>

        <Route path="*" element={<NoEncontrado />} />
      </Route>
    </Routes>
  );
}

export default App;
