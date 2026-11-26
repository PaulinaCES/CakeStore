import { Icono } from './Iconos.jsx';

/** Estado vacio o de error con mensaje y accion opcional. */
export function EstadoVacio({ titulo = 'Sin resultados', mensaje, icono = 'buscar', accion = null }) {
  return (
    <div className="estado-vacio">
      <Icono nombre={icono} tamano={40} />
      <h3>{titulo}</h3>
      {mensaje ? <p className="texto-suave">{mensaje}</p> : null}
      {accion ? <div className="espaciado-arriba">{accion}</div> : null}
    </div>
  );
}

export default EstadoVacio;
