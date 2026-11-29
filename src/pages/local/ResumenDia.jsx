// src/pages/local/ResumenDia.jsx
import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { usePedidos, useEstadoPedidos, soles, totalPedido, ESTADOS, hoyLocal, RUTAS } from '../../data/pedidosTienda';
import { useLocalActivo } from '../../data/estadoLocal';
import { usePerfilesLocales } from '../../data/perfilLocal';
import { mostrarAviso } from '../../widgets/Avisos';

const POR_PAGINA = 7;
const fechaLarga = (iso) => iso.split('-').reverse().join('/');

export default function ResumenDia() {
  const navigate = useNavigate();
  const idLocal = useLocalActivo();
  const perfiles = usePerfilesLocales();
  const todos = usePedidos();
  const { cargando, error } = useEstadoPedidos();
  const [fecha, setFecha] = useState(hoyLocal);
  const [pagina, setPagina] = useState(1);

  const pedidos = useMemo(
    () => todos.filter(p => p.idLocal === idLocal && p.fecha === fecha)
      .sort((a, b) => a.codigo.localeCompare(b.codigo)),
    [todos, fecha, idLocal],
  );

  const k = useMemo(() => {
    const entregados = pedidos.filter((p) => p.estado === 'entregado');
    const rechazados = pedidos.filter((p) => p.estado === 'rechazado').length;
    const cancelados = pedidos.filter((p) => p.estado === 'cancelado').length;
    const noRec = pedidos.filter((p) => p.estado === 'no_recogido').length;
    const total = entregados.reduce((s, p) => s + totalPedido(p), 0);
    const franjas = {};
    pedidos.forEach((p) => { franjas[p.recojo] = (franjas[p.recojo] || 0) + 1; });
    const top = Object.entries(franjas).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0];
    return {
      recibidos: pedidos.length, atendidos: entregados.length, rechazados, cancelados, noRec, total,
      ticket: entregados.length ? total / entregados.length : 0, franja: top ? top[0] : '—',
    };
  }, [pedidos]);

  const paginas = Math.max(1, Math.ceil(pedidos.length / POR_PAGINA));
  const pag = Math.min(pagina, paginas);
  const desde = (pag - 1) * POR_PAGINA;
  const visibles = pedidos.slice(desde, desde + POR_PAGINA);

  const exportar = () => {
    const filas = pedidos.map((p) =>
      [p.codigo, `"${p.comensal}"`, p.recojo, totalPedido(p).toFixed(2), ESTADOS[p.estado]].join(','));
    const csv = ['Código,Comensal,Recojo,Total,Estado', ...filas].join('\n');
    const url = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url; a.download = `resumen-${fecha}.csv`; a.click();
    URL.revokeObjectURL(url);
    mostrarAviso(`Se descargó resumen-${fecha}.csv.`);
  };

  return (
    <section>
      <header className="page-head">
        <div>
          <p className="crumb">Atención › Resumen del día</p>
          <h1 className="page-title">Resumen del día</h1>
          <p className="page-sub">{perfiles[idLocal]?.nombre || 'Local'} · {fechaLarga(fecha)}</p>
        </div>
        <div className="page-actions">
          <label className="rd-fecha">
            <span>Fecha:</span>
            <input type="date" value={fecha} onChange={(e) => { setFecha(e.target.value || hoyLocal()); setPagina(1); }} />
          </label>
          <button type="button" className="ped-btn danger-line pill" onClick={exportar} disabled={!pedidos.length}>Exportar listado</button>
        </div>
      </header>

      {cargando && <p role="status">Cargando resumen…</p>}
      {error && <p className="bd-alerta" role="alert">No se pudieron cargar los pedidos: {error}</p>}

      <div className="rd-kpis">
        <div className="card rd-kpi"><p className="rd-kpi-label">PEDIDOS ATENDIDOS</p><p className="rd-kpi-valor">{k.atendidos}</p><p className="rd-kpi-sub">de {k.recibidos} recibidos</p></div>
        <div className="card rd-kpi"><p className="rd-kpi-label">CANCELADOS O RECHAZADOS</p><p className="rd-kpi-valor rojo">{k.cancelados + k.rechazados}</p><p className="rd-kpi-sub">{k.cancelados} cancelados · {k.rechazados} rechazados · {k.noRec} no recogidos</p></div>
        <div className="card rd-kpi"><p className="rd-kpi-label">TOTAL VENDIDO</p><p className="rd-kpi-valor verde">{soles(k.total)}</p><p className="rd-kpi-sub">cobrado en el mostrador</p></div>
        <div className="card rd-kpi"><p className="rd-kpi-label">TICKET PROMEDIO</p><p className="rd-kpi-valor">{soles(k.ticket)}</p><p className="rd-kpi-sub">franja más activa: {k.franja}</p></div>
      </div>

      {pedidos.length === 0 ? (
        <div className="bd-vacio card">
          <h2>Sin pedidos en esta fecha</h2>
          <p>Elige otra fecha o vuelve a la bandeja del día.</p>
          <button type="button" className="ped-btn pill" onClick={() => navigate(RUTAS.bandeja)}>Ir a la bandeja</button>
        </div>
      ) : (
        <>
          <div className="card rd-tabla-wrap">
            <table className="rd-table">
              <thead>
                <tr><th>CÓDIGO</th><th>COMENSAL</th><th>RECOJO</th><th className="num">TOTAL</th><th>ESTADO</th></tr>
              </thead>
              <tbody>
                {visibles.map((p) => (
                  <tr key={p.codigo}>
                    <td><button type="button" className="bd-codigo" onClick={() => navigate(`${RUTAS.bandeja}/${p.codigo}`)}>{p.codigo}</button></td>
                    <td>{p.comensal}</td>
                    <td className="muted">{p.recojo}</td>
                    <td className="num"><strong>{soles(totalPedido(p))}</strong></td>
                    <td><span className={`est-badge ${p.estado}`}>{ESTADOS[p.estado]}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="carta-pie">
            <span>Mostrando {desde + 1} a {desde + visibles.length} de {pedidos.length} pedidos de la jornada</span>
            <div className="paginacion">
              <button type="button" className="pag-btn" disabled={pag === 1} onClick={() => setPagina(pag - 1)} aria-label="Página anterior">‹</button>
              {Array.from({ length: paginas }, (_, i) => (
                <button key={i} type="button" className={`pag-btn ${pag === i + 1 ? 'active' : ''}`} onClick={() => setPagina(i + 1)}>{i + 1}</button>
              ))}
              <button type="button" className="pag-btn" disabled={pag === paginas} onClick={() => setPagina(pag + 1)} aria-label="Página siguiente">›</button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
