// src/pages/local/Bandeja.jsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ModalRechazo from '../../widgets/ModalRechazo';
import EstadoVacio from '../../widgets/EstadoVacio';
import ModalConfirmar from '../../widgets/ModalConfirmar';
import { mostrarAviso } from '../../widgets/Avisos';
import {
  usePedidos, useEstadoPedidos, acciones, soles, totalPedido, minutosHasta, nombreCorto,
  ESTADOS, hoyLocal, horaActual, RUTAS,
} from '../../data/pedidosTienda';
import { useEstadoLocal, useLocalActivo } from '../../data/estadoLocal';


const COLUMNAS = [
  { id: 'recibido', titulo: 'RECIBIDOS', tono: 'info' },
  { id: 'preparacion', titulo: 'EN PREPARACIÓN', tono: 'warn' },
  { id: 'listo', titulo: 'LISTOS', tono: 'ok' },
  { id: 'entregado', titulo: 'ENTREGADOS', tono: 'done' },
];
const ACTIVOS = ['recibido', 'preparacion', 'listo'];
const txtItems = (p) => `${p.items.length} ${p.items.length === 1 ? 'ítem' : 'ítems'}`;
const porRecojo = (a, b) => a.recojo.localeCompare(b.recojo) || a.codigo.localeCompare(b.codigo);
const normalizar = texto => texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

function PedidoCard({ p, agrupar, onVer, onRechazar, onEntregar, onPreparar, onListo }) {
  const notas = p.items.filter((i) => i.nota).length;
  let derecha = p.recojo;
  let linea1 = `${txtItems(p)} · ${soles(totalPedido(p))}`;
  let linea2 = nombreCorto(p.comensal);

  if (p.estado === 'preparacion') {
    const m = minutosHasta(p.recojo);
    derecha = m >= 0 ? `en ${m} min` : `hace ${-m} min`;
    linea1 = `${txtItems(p)} · recojo ${p.recojo}`;
    if (notas) linea2 += ` · ${notas} ${notas === 1 ? 'nota' : 'notas'}`;
  }
  if (p.estado === 'entregado') linea2 += ` · entregado ${p.historial.entregado}`;

  return (
    <article className={`bd-card ${p.estado}`}>
      <header className="bd-card-head">
        <button type="button" className="bd-codigo" onClick={() => onVer(p.codigo)}>{p.codigo}</button>
        <span className="bd-hora">{derecha}</span>
      </header>
      {agrupar === 'franja' && <span className={`est-badge ${p.estado} bd-tag`}>{ESTADOS[p.estado]}</span>}
      <p className="bd-linea">{linea1}</p>
      <p className="bd-linea">{linea2}</p>

      {p.estado === 'recibido' && (
        <div className="bd-card-acc">
          <button type="button" className="ped-btn primary" onClick={() => onPreparar(p.codigo)}>Preparar</button>
          <button type="button" className="ped-btn sm" onClick={() => onRechazar(p.codigo)}>Rechazar</button>
        </div>
      )}
      {p.estado === 'preparacion' && (
        <div className="bd-card-acc">
          <button type="button" className="ped-btn green" onClick={() => onListo(p.codigo)}>Marcar listo</button>
        </div>
      )}
      {p.estado === 'listo' && (
        <div className="bd-card-acc">
          <button type="button" className="ped-btn dark" onClick={() => onEntregar(p.codigo)}>Entregar</button>
        </div>
      )}
    </article>
  );
}

export default function BandejaDia() {
  const idLocal = useLocalActivo();
  const estadoLocal = useEstadoLocal(idLocal);
  const navigate = useNavigate();
  const todos = usePedidos();
  const { cargando, error } = useEstadoPedidos();
  const fechaHoy = hoyLocal();
  const [busqueda, setBusqueda] = useState('');
  const pedidosDia = todos.filter(p => p.idLocal === idLocal && p.fecha === fechaHoy
    && ['recibido', 'preparacion', 'listo', 'entregado', 'vencido'].includes(p.estado));
  const textoBuscado = normalizar(busqueda.trim());
  const pedidos = textoBuscado
    ? pedidosDia.filter(p => normalizar(`${p.codigo} ${p.comensal}`).includes(textoBuscado))
    : pedidosDia;
  const [agrupar, setAgrupar] = useState('estado');
  const [aRechazar, setARechazar] = useState(null);
  const [confirmar, setConfirmar] = useState(null); // { titulo, texto, boton, peligro, onSi }

  const vencidos = pedidos.filter((p) => p.estado === 'vencido');
  const proximos = pedidosDia.filter(p => ACTIVOS.includes(p.estado)
    && minutosHasta(p.recojo) >= 0 && minutosHasta(p.recojo) <= 15);
  const enCola = pedidos.filter((p) => ACTIVOS.includes(p.estado)).length;
  const sinActivos = enCola === 0 && vencidos.length === 0; // nada que atender ahora
  const entregados = pedidos.filter((p) => p.estado === 'entregado').sort(porRecojo);

  const columnas = useMemo(() => {
    if (agrupar === 'estado') {
      return COLUMNAS.map((c) => ({ ...c, items: pedidos.filter((p) => p.estado === c.id).sort(porRecojo) }));
    }
    const activos = pedidos.filter((p) => ACTIVOS.includes(p.estado));
    return [...new Set(activos.map((p) => p.recojo))].sort().map((f) => ({
      id: f, titulo: `FRANJA ${f}`, tono: 'neutral', items: activos.filter((p) => p.recojo === f).sort(porRecojo),
    }));
  }, [pedidos, agrupar]);

  const ver = (codigo) => navigate(`${RUTAS.bandeja}/${codigo}`);
  const entregar = (codigo) => navigate(`${RUTAS.entrega}?codigo=${codigo}`);

  const ejecutar = async (accion, mensaje) => {
    try { await accion(); mostrarAviso(mensaje); }
    catch (fallo) { mostrarAviso(fallo.message || 'No se pudo actualizar el pedido.', 'error'); }
  };

  /* ---------- acciones con aviso ---------- */
  const preparar = (codigo) => {
    ejecutar(() => acciones.preparar(codigo), `${codigo} pasó a «En preparación».`);
  };
  const marcarListo = (codigo) => {
    ejecutar(() => acciones.marcarListo(codigo), `${codigo} está listo para recoger.`);
  };
  const rechazar = (codigo, motivo, detalle) => {
    ejecutar(() => acciones.rechazar(codigo, motivo, detalle), `${codigo} fue rechazado. El comensal verá el motivo.`);
  };
  // Acciones que cierran el pedido: piden confirmación antes de ejecutarse
  const entregarIgual = (p) => setConfirmar({
    titulo: `Entregar ${p.codigo} igual`,
    texto: `El recojo era a las ${p.recojo}. Confirma que el comensal está en el mostrador: el pedido quedará como entregado.`,
    boton: 'Entregar igual',
    onSi: () => {
      ejecutar(() => acciones.entregar(p.codigo), `${p.codigo} entregado a ${nombreCorto(p.comensal)}.`);
    },
  });
  const noRecogido = (p) => setConfirmar({
    titulo: `Marcar ${p.codigo} como no recogido`,
    texto: 'El pedido se cerrará y quedará registrado como no recogido. Esta acción no se puede deshacer.',
    boton: 'No recogido',
    peligro: true,
    onSi: () => {
      ejecutar(() => acciones.noRecogido(p.codigo), `${p.codigo} quedó como no recogido.`);
    },
  });

  // props comunes de las tarjetas
  const handlers = { onVer: ver, onRechazar: setARechazar, onEntregar: entregar, onPreparar: preparar, onListo: marcarListo };

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="crumb">Atención › Bandeja del día</p>
          <h1 className="page-title">Bandeja del día</h1>
          <p className="page-sub">
            {fechaHoy.split('-').reverse().join('/')} · {pedidosDia.length} pedidos de la jornada · {pedidosDia.filter(p => ACTIVOS.includes(p.estado)).length} en cola · hora actual {horaActual()}
          </p>
        </div>
        {estadoLocal !== 'abierto' && (
       <p className="bd-alerta" role="status">
          <strong>!</strong>
          {estadoLocal === 'suspendido'
            ? 'La recepción está suspendida: no entrarán pedidos nuevos, pero los ya aceptados siguen aquí.'
            : 'El local figura como cerrado: no entrarán pedidos nuevos.'}
        </p>
)}
        <div className="page-actions">
          <label className="sr-only" htmlFor="bd-buscar">Buscar pedido</label>
          <input id="bd-buscar" className="bd-select" type="search" value={busqueda}
            placeholder="Código o comensal" onChange={e => setBusqueda(e.target.value)} />
          <label className="sr-only" htmlFor="bd-agrupar">Agrupar por</label>
          <select id="bd-agrupar" className="bd-select" value={agrupar} onChange={(e) => setAgrupar(e.target.value)}>
            <option value="estado">Agrupar por: estado</option>
            <option value="franja">Agrupar por: franja de recojo</option>
          </select>
          <button type="button" className="ped-btn primary pill" onClick={() => navigate(RUTAS.entrega)}>
            Entregar contra código
          </button>
        </div>
      </header>

      {cargando && <p className="bd-alerta" role="status">Cargando pedidos del local…</p>}
      {error && <p className="bd-alerta" role="alert">No se pudieron cargar los pedidos: {error}</p>}

      {proximos.length > 0 && <p className="bd-alerta" role="status">
        <strong>!</strong> {proximos.length} {proximos.length === 1 ? 'pedido tiene' : 'pedidos tienen'} su hora de recojo en los próximos 15 minutos.
      </p>}

      {vencidos.length > 0 && (
        <div className="bd-vencidos">
          <p className="bd-alerta" role="alert">
            <strong>!</strong>
            {vencidos.length} {vencidos.length === 1 ? 'pedido pasó' : 'pedidos pasaron'} su franja de recojo hace más de 15 minutos. Revisa si el comensal ya no vendrá.
          </p>
          <div className="bd-vencidos-grid">
            {vencidos.map((p) => (
              <article key={p.codigo} className="bd-venc">
                <header className="bd-card-head">
                  <button type="button" className="bd-codigo" onClick={() => ver(p.codigo)}>{p.codigo}</button>
                  <span className="est-badge vencido">Vencido {p.vencidoMin} min</span>
                </header>
                <p className="bd-linea">Recojo {p.recojo} · {txtItems(p)} · {soles(totalPedido(p))}</p>
                <div className="bd-card-acc">
                  <button type="button" className="ped-btn dark" onClick={() => entregarIgual(p)}>Entregar igual</button>
                  <button type="button" className="ped-btn danger sm" onClick={() => noRecogido(p)}>No recogido</button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {sinActivos ? (
        <>
          <EstadoVacio
            titulo={busqueda && !pedidos.length ? 'Sin resultados' : 'Sin pedidos por atender'}
            texto={busqueda && !pedidos.length ? 'Prueba otro código o nombre de comensal.' : 'Cuando llegue un pedido aparecerá aquí ordenado por su hora de recojo.'}
            accion={(
              <button type="button" className="ped-btn pill" onClick={() => busqueda ? setBusqueda('') : navigate(RUTAS.carta)}>
                {busqueda ? 'Limpiar búsqueda' : 'Revisar mi carta'}
              </button>
            )}
          />
          {entregados.length > 0 && (
            <div className="bd-board" style={{ gridTemplateColumns: 'minmax(0, 420px)' }}>
              <div className="bd-col">
                <div className="bd-col-head done">
                  <span>ENTREGADOS</span><span>{entregados.length}</span>
                </div>
                {entregados.map((p) => (
                  <PedidoCard key={p.codigo} p={p} agrupar="estado" {...handlers} />
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="bd-board" style={{ gridTemplateColumns: `repeat(${Math.max(columnas.length, 1)}, minmax(0, 1fr))` }}>
          {columnas.map((col) => (
            <div key={col.id} className="bd-col">
              <div className={`bd-col-head ${col.tono}`}>
                <span>{col.titulo}</span><span>{col.items.length}</span>
              </div>
              {col.items.length === 0 && <p className="bd-col-vacia">Sin pedidos</p>}
              {col.items.map((p) => (
                <PedidoCard key={p.codigo} p={p} agrupar={agrupar} {...handlers} />
              ))}
            </div>
          ))}
        </div>
      )}

      {aRechazar && (
        <ModalRechazo
          codigo={aRechazar}
          onCancelar={() => setARechazar(null)}
          onConfirmar={(motivo, detalle) => { rechazar(aRechazar, motivo, detalle); setARechazar(null); }}
        />
      )}

      {confirmar && (
        <ModalConfirmar
          titulo={confirmar.titulo}
          texto={confirmar.texto}
          boton={confirmar.boton}
          peligro={confirmar.peligro}
          onCancelar={() => setConfirmar(null)}
          onConfirmar={() => { confirmar.onSi(); setConfirmar(null); }}
        />
      )}
    </section>
  );
}
