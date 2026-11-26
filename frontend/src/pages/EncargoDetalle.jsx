import { useParams } from 'react-router-dom';
import { useApi } from '../hooks/useApi.js';
import { encargosApi } from '../services/endpoints.js';
import { etiquetaEstado, fechaHoraLocal, precio } from '../utils/format.js';

export function EncargoDetalle() {
  const { id } = useParams();
  const { datos, cargando, error } = useApi(() => encargosApi.detalle(id), [id], { valorInicial: null });
  if (cargando) return <div className="contenedor seccion">Cargando encargo...</div>;
  if (error) return <div className="contenedor seccion"><p className="aviso aviso--error">{error.message}</p></div>;
  const item = datos?.encargo;
  if (!item) return null;
  return (
    <div className="contenedor seccion">
      <h1>{item.folio}: {item.titulo}</h1>
      <div className="panel">
        <p><strong>Pasteleria:</strong> {item.pasteleria}</p>
        <p><strong>Tipo:</strong> {item.tipo_pastel || item.titulo} · <strong>Tamano:</strong> {item.tamano || 'Por definir'} · <strong>Porciones:</strong> {item.porciones || 'Por definir'}</p>
        <p><strong>Sabor y relleno:</strong> {[item.sabor, item.relleno].filter(Boolean).join(' / ') || 'Por definir'}</p>
        <p><strong>Diseno:</strong> {item.descripcion_diseno || 'Sin descripcion'}</p>
        <p><strong>Texto:</strong> {item.texto_pastel || 'Ninguno'}</p>
        <p><strong>Entrega:</strong> {fechaHoraLocal(item.fecha_entrega)}</p>
        <p><strong>Estado:</strong> {etiquetaEstado(item.estado)}</p>
        <p><strong>Total:</strong> {precio(item.total)} · <strong>Anticipo:</strong> {precio(item.anticipo)} · <strong>Saldo:</strong> {precio(item.saldo)}</p>
        <p><strong>Observaciones:</strong> {item.observaciones || '—'}</p>
      </div>
    </div>
  );
}
export default EncargoDetalle;
