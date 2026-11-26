import { Boton } from '../../components/Boton.jsx';
import { Insignia } from '../../components/Insignia.jsx';
import { Icono } from '../../components/Iconos.jsx';
import { Spinner } from '../../components/Spinner.jsx';
import { useApi } from '../../hooks/useApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { vendedorApi } from '../../services/endpoints.js';
import { precio, numero, fechaHoraLocal, etiquetaEstado, tonoEstado } from '../../utils/format.js';

/** Resumen del panel del vendedor. */
export function Panel() {
  const { usuario } = useAuth();
  const { datos, cargando, error } = useApi(() => vendedorApi.resumen(), []);

  const sinPasteleria = error?.codigo === 'SIN_PASTELERIA' || (!cargando && !error && !datos?.pasteleria);

  if (cargando) {
    return (
      <div className="panel">
        <Spinner centro />
      </div>
    );
  }

  if (sinPasteleria) {
    return (
      <>
        <div className="panel-cabecera">
          <div>
            <h1>Resumen</h1>
            <p className="texto-suave mb-0">Hola, {usuario?.nombre || 'vendedor'}.</p>
          </div>
        </div>

        <div className="aviso-pendiente">
          <Icono nombre="alerta" tamano={24} />
          <div>
            <strong>Todavia no registras tu pasteleria</strong>
            <p className="mb-16">
              Registra tu negocio para publicar productos, recibir pedidos y aparecer en el directorio.
            </p>
            <Boton a="/vendedor/pasteleria" icono="mas">
              Registrar mi pasteleria
            </Boton>
          </div>
        </div>
      </>
    );
  }

  if (error) {
    return (
      <div className="panel">
        <div className="aviso aviso--error">{error.message || 'No se pudo cargar el resumen.'}</div>
      </div>
    );
  }

  const pasteleria = datos.pasteleria;
  const productos = datos.productos || {};
  const pedidosPorEstado = datos.pedidos_por_estado || [];
  const encargos = datos.encargos_proximos || [];
  const ultimosPedidos = datos.ultimos_pedidos || [];
  const maxPedidos = Math.max(1, ...pedidosPorEstado.map((fila) => fila.total));

  return (
    <>
      <div className="panel-cabecera">
        <div>
          <span className="eyebrow">Mi negocio</span>
          <h1>{pasteleria.nombre}</h1>
          <p className="texto-suave mb-0">
            Estado:{' '}
            <Insignia tono={tonoEstado(pasteleria.estado)} delgada>
              {etiquetaEstado(pasteleria.estado)}
            </Insignia>
          </p>
        </div>
        <div className="fila" style={{ gap: 10 }}>
          <Boton variante="contorno" a="/vendedor/productos" icono="pastel">
            Productos
          </Boton>
          <Boton variante="primario" a="/vendedor/pedidos" icono="paquete">
            Pedidos
          </Boton>
        </div>
      </div>

      {pasteleria.estado !== 'aprobada' ? (
        <div className="aviso-pendiente">
          <Icono nombre="info" tamano={22} />
          <div>
            {pasteleria.estado === 'rechazada' ? (
              <p className="mb-0">
                Tu registro fue <strong>rechazado</strong>. Revisa tus datos y guarda de nuevo para solicitar
                otra revision.
              </p>
            ) : pasteleria.estado === 'suspendida' ? (
              <p className="mb-0">
                Tu pasteleria esta <strong>suspendida</strong>. Contacta al equipo de CakeStore para mas
                informacion.
              </p>
            ) : (
              <p className="mb-0">
                Tu pasteleria esta <strong>pendiente de aprobacion</strong>. Podras publicar productos cuando
                el administrador la apruebe.
              </p>
            )}
          </div>
        </div>
      ) : null}

      <div className="kpis">
        <div className="kpi">
          <div className="kpi__valor">{precio(datos.ventas_mes)}</div>
          <div className="kpi__etiqueta">Ventas del mes</div>
        </div>
        <div className="kpi">
          <div className="kpi__valor">{precio(datos.ventas_totales)}</div>
          <div className="kpi__etiqueta">Ventas totales</div>
        </div>
        <div className="kpi">
          <div className="kpi__valor">{numero(productos.disponibles)}</div>
          <div className="kpi__etiqueta">Productos disponibles</div>
          <div className="kpi__pie">de {numero(productos.total)} en catalogo</div>
        </div>
        <div className="kpi">
          <div className="kpi__valor">{numero(productos.ultimas_piezas)}</div>
          <div className="kpi__etiqueta">Ultimas piezas</div>
        </div>
        <div className="kpi">
          <div className="kpi__valor">{numero(productos.agotados)}</div>
          <div className="kpi__etiqueta">Agotados</div>
        </div>
        <div className="kpi">
          <div className="kpi__valor">{numero(productos.destacados)}</div>
          <div className="kpi__etiqueta">Destacados</div>
        </div>
        <div className="kpi">
          <div className="kpi__valor">{numero(datos.resenas_pendientes)}</div>
          <div className="kpi__etiqueta">Resenas por moderar</div>
          <div className="kpi__pie">
            <Insignia tono={tonoEstado('aprobada')} delgada>
              {numero(pasteleria.total_resenas)} resenas
            </Insignia>
          </div>
        </div>
      </div>

      <div className="rejilla-panel">
        <section className="panel">
          <h2 style={{ fontSize: '1.2rem' }}>Pedidos por estado</h2>
          {pedidosPorEstado.length === 0 ? (
            <p className="texto-tenue">Todavia no hay pedidos registrados.</p>
          ) : (
            <div className="grafica-barras">
              {pedidosPorEstado.map((fila) => (
                <div className="grafica-barras__item" key={fila.estado}>
                  <span className="grafica-barras__valor">{numero(fila.total)}</span>
                  <div
                    className="grafica-barras__barra"
                    style={{ height: `${Math.round((fila.total / maxPedidos) * 70) + 6}%` }}
                    title={`${fila.etiqueta}: ${fila.total}`}
                  />
                  <span>{fila.etiqueta}</span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel">
          <h2 style={{ fontSize: '1.2rem' }}>Encargos proximos</h2>
          {encargos.length === 0 ? (
            <p className="texto-tenue">No hay encargos programados.</p>
          ) : (
            <div className="dato-lista">
              {encargos.map((encargo) => (
                <div className="dato" key={encargo.id}>
                  <span className="dato__clave">
                    <strong>{encargo.titulo}</strong>
                    <br />
                    {encargo.cliente_nombre}
                    <br />
                    {fechaHoraLocal(encargo.fecha_entrega)}
                  </span>
                  <span className="dato__valor">
                    <Insignia tono={tonoEstado(encargo.estado)} delgada>
                      {etiquetaEstado(encargo.estado)}
                    </Insignia>
                    <br />
                    {precio(encargo.total)}
                  </span>
                </div>
              ))}
              <Boton variante="texto" a="/vendedor/encargos" iconoDerecha="chevron-derecha">
                Ver agenda completa
              </Boton>
            </div>
          )}
        </section>
      </div>

      <section className="panel" style={{ marginTop: 20 }}>
        <div className="panel-titulo">
          <h2 style={{ fontSize: '1.2rem' }}>Ultimos pedidos</h2>
          <Boton variante="texto" a="/vendedor/pedidos" iconoDerecha="chevron-derecha">
            Ver todos
          </Boton>
        </div>
        {ultimosPedidos.length === 0 ? (
          <p className="texto-tenue">Aun no recibes pedidos.</p>
        ) : (
          <div className="tabla-envoltura">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Folio</th>
                  <th>Cliente</th>
                  <th>Total</th>
                  <th>Estado</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {ultimosPedidos.map((pedido) => (
                  <tr key={pedido.id}>
                    <td>{pedido.folio}</td>
                    <td>{pedido.cliente}</td>
                    <td>{precio(pedido.total)}</td>
                    <td>
                      <Insignia tono={tonoEstado(pedido.estado)} delgada>
                        {etiquetaEstado(pedido.estado)}
                      </Insignia>
                    </td>
                    <td>{fechaHoraLocal(pedido.creado_en)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="fila" style={{ gap: 10, marginTop: 20, flexWrap: 'wrap' }}>
        <Boton variante="contorno" a="/vendedor/pasteleria" icono="torta">
          Editar mi pasteleria
        </Boton>
        <Boton variante="contorno" a="/vendedor/productos" icono="pastel">
          Administrar productos
        </Boton>
        <Boton variante="contorno" a="/vendedor/resenas" icono="estrella">
          Calificaciones
        </Boton>
      </div>
    </>
  );
}

export default Panel;
