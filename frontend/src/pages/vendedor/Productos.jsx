import { Link } from 'react-router-dom';
import { Boton } from '../../components/Boton.jsx';
import { Insignia } from '../../components/Insignia.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useToast } from '../../context/ToastContext.jsx';
import { vendedorApi } from '../../services/endpoints.js';
import { disponibilidad, precio } from '../../utils/format.js';

export default function ProductosVendedor() {
  const toast = useToast();
  const { datos, cargando, error } = useApi(() => vendedorApi.productos(), []);
  const reponer = async (producto, existencias) => {
    try { await vendedorApi.actualizarInventario(producto.id, { existencias }); toast.exito('Inventario actualizado.'); window.location.reload(); }
    catch (requestError) { toast.error(requestError.message); }
  };
  return (
    <div>
      <div className="panel-cabecera"><div><h1>Productos</h1><p>Precios en pesos mexicanos e inventario actual.</p></div><Boton variante="primario" a="/vendedor/productos/nuevo">Nuevo producto</Boton></div>
      {cargando ? <p>Cargando...</p> : error ? <p className="aviso aviso--error">{error.message}</p> : (
        <div className="tabla-envoltura"><table className="tabla">
          <thead><tr><th>Producto</th><th>Precio</th><th>Existencias</th><th>Estado</th><th>Acciones</th></tr></thead>
          <tbody>{(datos?.productos || []).map((p) => {
            const estado = disponibilidad(p);
            return <tr key={p.id}><td>{p.nombre}</td><td>{precio(p.precio_oferta ?? p.precio)}</td><td>{p.existencias}</td><td><Insignia tono={estado.tono}>{estado.texto}</Insignia></td><td>
              <Link to={`/vendedor/productos/${p.id}`}>Editar</Link>{' · '}
              <button type="button" className="btn btn--texto btn--sm" onClick={() => reponer(p, Number(p.existencias) + 1)}>+1 stock</button>{' · '}
              <button type="button" className="btn btn--texto btn--sm" onClick={() => reponer(p, 0)}>Agotar</button>
            </td></tr>;
          })}</tbody>
        </table></div>
      )}
    </div>
  );
}
