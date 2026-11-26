import { useNavigate } from 'react-router-dom';
import { Boton } from './Boton.jsx';
import { FotoLocal } from './FotoLocal.jsx';
import { Icono } from './Iconos.jsx';
import { useComparacionProductos } from '../context/ComparacionProductosContext.jsx';

export function BarraComparacionProductos() {
  const navegar = useNavigate();
  const { productos, quitar, limpiar } = useComparacionProductos();

  if (productos.length === 0) return null;

  return (
    <aside className="barra-comparar-productos" aria-label="Productos seleccionados para comparar">
      <div className="contenedor barra-comparar-productos__contenido">
        <strong className="barra-comparar-productos__titulo">
          Comparar ({productos.length}/3)
        </strong>
        <div className="barra-comparar-productos__seleccion" aria-live="polite">
          {productos.map((producto) => (
            <span className="barra-comparar-productos__producto" key={producto.id}>
              <FotoLocal src={producto.imagen_url} alt="" fallback="Sin foto" className="barra-comparar-productos__foto" />
              <span>{producto.nombre}</span>
              <button
                type="button"
                aria-label={`Quitar ${producto.nombre} de comparación`}
                onClick={() => quitar(producto.id)}
              >
                <Icono nombre="cerrar" tamano={15} />
              </button>
            </span>
          ))}
        </div>
        <div className="barra-comparar-productos__acciones">
          <Boton
            variante="primario"
            tamano="sm"
            deshabilitado={productos.length < 2}
            onClick={() => navegar('/comparar-productos')}
          >
            Ver comparación
          </Boton>
          <Boton variante="texto" tamano="sm" onClick={limpiar}>Limpiar</Boton>
        </div>
      </div>
    </aside>
  );
}

export default BarraComparacionProductos;
