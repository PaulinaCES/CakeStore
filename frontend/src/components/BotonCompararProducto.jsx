import { Boton } from './Boton.jsx';
import { useComparacionProductos } from '../context/ComparacionProductosContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function BotonCompararProducto({ producto }) {
  const toast = useToast();
  const { productos, agregar, quitar } = useComparacionProductos();
  const seleccionado = productos.some((item) => Number(item.id) === Number(producto.id));

  const alternar = () => {
    if (seleccionado) {
      quitar(producto.id);
      toast.info('Producto quitado de la comparación.');
      return;
    }

    const resultado = agregar(producto);
    if (resultado.ok) {
      toast.exito('Producto agregado a la comparación.');
    } else if (resultado.motivo === 'limite') {
      toast.info('Puedes comparar hasta 3 productos. Quita uno para agregar otro.');
    } else if (resultado.motivo === 'ya_agregado') {
      toast.info('Este producto ya está en la comparación.');
    } else {
      toast.error('No se pudo agregar este producto a la comparación.');
    }
  };

  return (
    <Boton
      variante={seleccionado ? 'suave' : 'contorno'}
      tamano="sm"
      onClick={alternar}
      aria-pressed={seleccionado}
      aria-label={`${seleccionado ? 'Quitar' : 'Agregar'} ${producto.nombre} ${seleccionado ? 'de' : 'a'} la comparación`}
    >
      {seleccionado ? 'En comparación' : 'Comparar'}
    </Boton>
  );
}

export default BotonCompararProducto;
