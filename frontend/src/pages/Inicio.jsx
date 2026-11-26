import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Buscador } from '../components/Buscador.jsx';
import { Boton } from '../components/Boton.jsx';
import { Icono } from '../components/Iconos.jsx';
import { ProductoCard } from '../components/ProductoCard.jsx';
import { PasteleriaCard } from '../components/PasteleriaCard.jsx';
import { LocationFinder } from '../components/LocationFinder.jsx';
import { FiltroTipoPasteleria } from '../components/FiltroTipoPasteleria.jsx';
import { CatalogoComercial } from '../components/CatalogoComercial.jsx';
import { ImagenDiferida } from '../components/ImagenDiferida.jsx';
import { EsqueletoTarjetas } from '../components/Spinner.jsx';
import { Insignia } from '../components/Insignia.jsx';
import { useApi } from '../hooks/useApi.js';
import { useCakeLocation } from '../hooks/useCakeLocation.js';
import { useCakeRadius } from '../hooks/useCakeRadius.js';
import { useCatalogoComercial } from '../hooks/useCatalogoComercial.js';
import { catalogoApi, pasteleriasApi, productosApi } from '../services/endpoints.js';
import { pasteleriasEnZona } from '../services/pasteleriasZona.js';
import { RadioUbicacion } from '../components/RadioUbicacion.jsx';

const ATAJOS = [
  'Pastel de chocolate',
  'Cheesecake',
  'Cupcakes',
  'Panadería',
  'Sin gluten',
  'Bebidas',
  'Galletas',
];

/** Pagina principal de CakeStore. */
export function Inicio() {
  const navegar = useNavigate();
  const [ubicacion, guardarUbicacion] = useCakeLocation();
  const [radioKm, guardarRadioKm] = useCakeRadius();
  const [filtroTipo, setFiltroTipo] = useState('');
  const { referencias: catalogosComerciales, cargando: cargandoCatalogos, error: errorCatalogos } =
    useCatalogoComercial(ubicacion, filtroTipo !== 'independiente');

  const { datos: categorias, cargando: cargandoCategorias } = useApi(() => catalogoApi.categorias(), []);
  const { datos: destacadas, cargando: cargandoDestacadas } = useApi(() => pasteleriasApi.destacadas(), []);
  const dependenciasUbicacion = [ubicacion?.lat, ubicacion?.lng, ubicacion?.consulta, radioKm];
  const { datos: comercios, cargando: cargandoComercios } = useApi(
    () => pasteleriasEnZona(ubicacion, radioKm, 'comercial'),
    dependenciasUbicacion
  );
  const { datos: independientes, cargando: cargandoIndependientes } = useApi(
    () => pasteleriasEnZona(ubicacion, radioKm, 'independiente'),
    dependenciasUbicacion
  );
  const { datos: hoy, cargando: cargandoHoy } = useApi(() => productosApi.disponiblesHoy(8), []);
  const { datos: populares, cargando: cargandoPopulares } = useApi(() => productosApi.populares(8), []);
  const { datos: cercanas, cargando: cargandoCercanas } = useApi(
    () => pasteleriasEnZona(ubicacion, radioKm, filtroTipo),
    [ubicacion?.lat, ubicacion?.lng, ubicacion?.consulta, radioKm, filtroTipo],
    { ejecutar: Boolean(ubicacion) }
  );

  const listaDestacadas = destacadas?.pastelerias || [];
  const listaComercios = comercios?.pastelerias || [];
  const listaIndependientes = independientes?.pastelerias || [];
  const listaCercanas = cercanas?.pastelerias || [];
  const productosPorTipo = (lista = []) => lista.filter((producto) =>
    !filtroTipo || producto.pasteleria?.tipo === filtroTipo
  );

  return (
    <>
      <section className="hero">
        <div className="contenedor hero__rejilla">
          <div>
            <span className="eyebrow">Directorio y marketplace de pastelerias</span>
            <h1 className="hero__titulo">
              Encuentra tu pasteleria <em>mas cercana</em>
            </h1>
            <p className="hero__texto">
              Descubre pastelerias grandes e independientes, compara horarios y precios, revisa
              ingredientes y alergenos, y haz tu pedido o encarga un pastel personalizado.
            </p>

            <div className="hero__buscador">
              <Buscador placeholder="Busca pasteles, postres o una pasteleria..." />
            </div>

            <div className="hero__sugerencias">
              <span>Sugerencias:</span>
              {ATAJOS.map((atajo) => (
                <button key={atajo} type="button" onClick={() => navegar(`/buscar?q=${encodeURIComponent(atajo)}`)}>
                  {atajo}
                </button>
              ))}
            </div>

            <div className="espaciado-arriba">
              <LocationFinder ubicacion={ubicacion} onChange={guardarUbicacion} />
              <RadioUbicacion valor={radioKm} onChange={guardarRadioKm} />
            </div>
            <div className="fila espaciado-arriba">
              <Boton variante="texto" a={`/mapa${filtroTipo ? `?tipo=${filtroTipo}` : ''}`} iconoDerecha="flecha-derecha">
                Ver mapa de pastelerias
              </Boton>
            </div>
          </div>

          <div className="hero__collage hero__collage--principal">
            <img src="/assets/inicio-pasteleria.svg" alt="Mesa de pastelería con pastel de zanahoria, pastel de vainilla y cupcakes" />
            <div className="hero__estadistica">
              <strong>{listaDestacadas.length || 'â€”'}</strong>
              <span>pastelerias destacadas</span>
            </div>
          </div>
        </div>
      </section>

      <section className="seccion" id="pastelerias-cakestore">
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">Directorio</span>
              <h2>Pastelerías en CakeStore</h2>
              <p>La ciudad se busca en OpenStreetMap; el filtro de cercanía usa únicamente ubicaciones exactas registradas.</p>
            </div>
            <Boton variante="contorno" a={`/mapa${filtroTipo ? `?tipo=${filtroTipo}` : ''}`} icono="ubicacion">Pastelerías cercanas / Mapa</Boton>
          </div>
          <FiltroTipoPasteleria valor={filtroTipo} onChange={setFiltroTipo} />
          {filtroTipo !== 'independiente' ? (
            <div className="espaciado-arriba">
              <h3>Pastelerías comerciales / famosas <Insignia tono="info">Catálogo de referencia</Insignia></h3>
              <LocationFinder
                id="cake-store-city-directory"
                ubicacion={ubicacion}
                onChange={guardarUbicacion}
              />
              {cargandoComercios ? <EsqueletoTarjetas cantidad={3} alto={300} /> : listaComercios.length ? (
                <div className="rejilla rejilla--3">{listaComercios.map((p) => <PasteleriaCard key={p.id} pasteleria={p} />)}</div>
              ) : <p className="texto-tenue">No hay establecimientos comerciales de CakeStore aprobados para mostrar en esta zona.</p>}
              <CatalogoComercial
                referencias={catalogosComerciales}
                ubicacion={ubicacion}
                cargando={cargandoCatalogos}
                error={errorCatalogos}
              />
            </div>
          ) : null}
          {filtroTipo !== 'comercial' ? (
            <div className="espaciado-arriba">
              <h3>Pastelerías pequeñas / independientes</h3>
              {cargandoIndependientes ? <EsqueletoTarjetas cantidad={3} alto={300} /> : listaIndependientes.length ? (
                <div className="rejilla rejilla--3">{listaIndependientes.map((p) => <PasteleriaCard key={p.id} pasteleria={p} />)}</div>
              ) : <p className="texto-tenue">No hay pastelerías independientes aprobadas para mostrar en esta zona.</p>}
            </div>
          ) : null}
        </div>
      </section>

      {/* Categorias */}
      <section className="seccion">
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">Explora por antojo</span>
              <h2>Categorias de pasteles</h2>
            </div>
            <Boton variante="texto" a="/productos" iconoDerecha="flecha-derecha">
              Ver todo el catalogo
            </Boton>
          </div>

          {cargandoCategorias ? (
            <div className="categorias-circulos">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="categoria-item">
                  <span className="esqueleto" style={{ width: 66, height: 66, borderRadius: '50%' }} />
                </div>
              ))}
            </div>
          ) : (
            <div className="categorias-circulos">
              {(categorias?.categorias || []).map((categoria) => (
                <Link key={categoria.id} to={`/productos?categoria=${categoria.slug}`} className="categoria-item">
                  <span className="categoria-item__icono">
                    <ImagenDiferida src={categoria.imagen_url} alt={categoria.nombre} tipo="categoria" />
                  </span>
                  <strong>{categoria.nombre}</strong>
                  <span>{categoria.productos_disponibles} productos</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Destacadas */}
      <section className="seccion" style={{ backgroundColor: 'var(--superficie-alt)' }}>
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">Seleccion CakeStore</span>
              <h2>Pastelerias destacadas</h2>
              <p>Establecimientos mejor calificados por la comunidad.</p>
            </div>
            <Boton variante="texto" a="/pastelerias" iconoDerecha="flecha-derecha">
              Ver todas
            </Boton>
          </div>

          {cargandoDestacadas ? (
            <EsqueletoTarjetas cantidad={3} alto={300} />
          ) : (
            <div className="rejilla rejilla--3">
              {listaDestacadas.filter((p) => !filtroTipo || p.tipo === filtroTipo).map((pasteleria) => (
                <PasteleriaCard key={pasteleria.id} pasteleria={pasteleria} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Cercanas */}
      <section className="seccion">
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">A unos minutos de ti</span>
              <h2>Pastelerias cercanas</h2>
              <p>
                {ubicacion
                  ? 'Calculado con tu ubicacion autorizada y coordenadas reales del directorio.'
                  : 'Comparte tu ubicacion para ordenar los resultados por distancia.'}
              </p>
            </div>
            {ubicacion ? (
              <Boton variante="contorno" a={`/mapa?lat=${ubicacion.lat}&lng=${ubicacion.lng}${filtroTipo ? `&tipo=${filtroTipo}` : ''}`} icono="ubicacion">
                Ver en el mapa
              </Boton>
            ) : (
              <Boton variante="contorno" a="/mapa" icono="ubicacion">
                Escribir ciudad o usar ubicación
              </Boton>
            )}
          </div>

          {!ubicacion ? (
            <div className="estado-vacio">
              <Icono nombre="ubicacion-actual" tamano={40} />
              <h3>Elige tu ciudad para ver cercanía</h3>
              <p className="texto-suave">
                Escribe una ciudad arriba o comparte tu ubicación desde el navegador.
              </p>
            </div>
          ) : cargandoCercanas ? (
            <EsqueletoTarjetas cantidad={4} alto={300} />
          ) : listaCercanas.length === 0 ? (
            <div className="estado-vacio">
              <Icono nombre="buscar" tamano={40} />
              <h3>Sin pastelerias en 15 km</h3>
              <p className="texto-suave">Amplia el radio desde el mapa o explora otras localidades.</p>
            </div>
          ) : (
            <div className="rejilla rejilla--4">
              {listaCercanas.map((pasteleria) => (
                <PasteleriaCard key={pasteleria.id} pasteleria={pasteleria} compacta />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Disponibles hoy */}
      <section className="seccion" style={{ backgroundColor: 'var(--superficie-alt)' }}>
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">Recien horneado</span>
              <h2>Productos disponibles hoy</h2>
              <p>Los establecimientos marcaron estas piezas como disponibles el dia de hoy.</p>
            </div>
            <Boton variante="texto" a="/productos?disponible_hoy=1" iconoDerecha="flecha-derecha">
              Ver mas
            </Boton>
          </div>

          {cargandoHoy ? (
            <EsqueletoTarjetas cantidad={4} />
          ) : (
            <div className="rejilla rejilla--4">
              {productosPorTipo(hoy?.productos || []).map((producto) => (
                <ProductoCard key={producto.id} producto={producto} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Populares */}
      <section className="seccion">
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">Lo mas pedido</span>
              <h2>Productos mas populares</h2>
              <p>Ranking construido con las ventas registradas en la plataforma.</p>
            </div>
            <Boton variante="texto" a="/productos?orden=populares" iconoDerecha="flecha-derecha">
              Ver mas
            </Boton>
          </div>

          {cargandoPopulares ? (
            <EsqueletoTarjetas cantidad={4} />
          ) : (
            <div className="rejilla rejilla--4">
              {productosPorTipo(populares?.productos || []).map((producto) => (
                <ProductoCard key={producto.id} producto={producto} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Pasos */}
      <section className="seccion" style={{ backgroundColor: 'var(--superficie-alt)' }}>
        <div className="contenedor">
          <div className="seccion__encabezado">
            <div>
              <span className="eyebrow">Asi de simple</span>
              <h2>Como funciona CakeStore</h2>
            </div>
          </div>
          <div className="pasos">
            <div className="paso">
              <span className="paso__numero">1</span>
              <h4>Busca y compara</h4>
              <p className="texto-suave mb-0">
                Filtra por localidad, precio, horario y calificacion. Consulta ingredientes y alergenos
                antes de decidir.
              </p>
            </div>
            <div className="paso">
              <span className="paso__numero">2</span>
              <h4>Haz tu pedido</h4>
              <p className="texto-suave mb-0">
                Agrega productos al carrito, elige entrega a domicilio o recoger en tienda y confirma tu
                compra.
              </p>
            </div>
            <div className="paso">
              <span className="paso__numero">3</span>
              <h4>Sigue tu encargo</h4>
              <p className="texto-suave mb-0">
                Para pasteles personalizados registra tu encargo con fecha de entrega y recibe recordatorios
                por correo.
              </p>
            </div>
            <div className="paso">
              <span className="paso__numero">4</span>
              <h4>Califica tu experiencia</h4>
              <p className="texto-suave mb-0">
                Al completarse la compra podras dejar una resena verificada que ayuda a toda la comunidad.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* CTA vendedores */}
      <section className="seccion">
        <div className="contenedor">
          <div className="banda-cta">
            <div>
              <Insignia tono="marca">Para negocios</Insignia>
              <h2 className="espaciado-arriba">Suma tu pasteleria a CakeStore</h2>
              <p>
                Publica tu catalogo, administra inventario y pedidos, y lleva la agenda de encargos
                especiales. Las pastelerias independientes tienen el mismo espacio que las grandes.
              </p>
            </div>
            <div className="fila" style={{ gap: 12 }}>
              <Boton a="/registro?rol=vendedor" variante="suave">
                Registrar mi pasteleria
              </Boton>
              <Boton a="/comparar" variante="texto" iconoDerecha="flecha-derecha">
                Ver el directorio
              </Boton>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default Inicio;
