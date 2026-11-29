// src/pages/local/EntregaCodigo.jsx
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  usePedidos, useEstadoPedidos, acciones, soles, totalPedido, nombreCorto,
  hoyLocal, horaActual, RUTAS,
} from '../../data/pedidosTienda';
import { useLocalActivo } from '../../data/estadoLocal';
import { mostrarAviso } from '../../widgets/Avisos';

export default function EntregaCodigo() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const idLocal = useLocalActivo();
  const pedidos = usePedidos().filter(p => p.idLocal === idLocal && p.fecha === hoyLocal());
  const { cargando, error } = useEstadoPedidos();
  const [texto, setTexto] = useState(params.get('codigo') || '');
  const [consulta, setConsulta] = useState(null); // { codigo } | { error }
  const [exito, setExito] = useState(null);

  const buscar = (valor) => {
    const digitos = valor.replace(/\D/g, '');
    setExito(null);
    if (digitos.length < 4 || digitos.length > 6) {
      setConsulta({ error: 'Ingresa entre cuatro y seis dígitos del código.' });
      return;
    }
    const codigo = `PED-${digitos}`;
    setTexto(codigo);
    setConsulta({ codigo });
  };

  // Si llegamos desde "Entregar" en la bandeja, buscamos de inmediato.
  useEffect(() => {
    const q = params.get('codigo');
    if (q) buscar(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pedido = consulta?.codigo ? pedidos.find((p) => p.codigo === consulta.codigo) : null;
  const noExiste = Boolean(consulta?.codigo) && !pedido;
  const mensajeError = consulta?.error
    || (noExiste ? `No existe un pedido con ese código en tu local para hoy. Verifica los cuatro dígitos con el comensal.` : '');

  const entregar = async () => {
    try {
      await acciones.entregar(pedido.codigo);
      setExito(`${pedido.codigo} entregado a ${nombreCorto(pedido.comensal)} a las ${horaActual()}.`);
      setConsulta(null);
      setTexto('');
    } catch (fallo) { mostrarAviso(fallo.message || 'No se pudo entregar el pedido.', 'error'); }
  };

  const verDetalle = () => navigate(`${RUTAS.bandeja}/${pedido.codigo}`);

  return (
    <section className="ec-wrap">
      <p className="crumb">Atención › Entrega contra código</p>
      <h1 className="page-title">Entrega contra código</h1>
      <p className="page-sub">Pide al comensal el código de su pedido y confirma la entrega.</p>

      {cargando && <p role="status">Cargando pedidos…</p>}
      {error && <p className="ec-msg error" role="alert">{error}</p>}

      <form className="ec-form" onSubmit={(e) => { e.preventDefault(); buscar(texto); }}>
        <label className="np-label" htmlFor="ec-codigo">CÓDIGO DE PEDIDO</label>
        <div className="ec-fila">
          <input id="ec-codigo"
            className={`ec-input ${mensajeError ? 'error' : ''} ${pedido && ['listo', 'vencido'].includes(pedido.estado) ? 'ok' : ''}`}
            value={texto} maxLength={10} placeholder="PED-0000" autoFocus autoComplete="off"
            aria-invalid={Boolean(mensajeError)}
            onChange={(e) => { setTexto(e.target.value.toUpperCase()); setConsulta(null); setExito(null); }} />
          <button type="submit" className="ped-btn primary ec-buscar">Buscar</button>
        </div>
      </form>

      {exito && <p className="ec-exito" role="status">✓ {exito}</p>}
      {mensajeError && <p className="ec-msg error" role="alert">{mensajeError}</p>}

      {pedido && ['listo', 'vencido'].includes(pedido.estado) && (
        <article className="ec-resultado">
          <header className="ec-res-head">
            <h2>{pedido.codigo} · {nombreCorto(pedido.comensal)}</h2>
            <span className="est-badge listo">Listo</span>
          </header>
          {pedido.items.map((i, idx) => (
            <div key={idx} className="ec-linea">
              <span>{i.cant} × {i.nombre}{i.opciones ? ` · ${i.opciones.toLowerCase()}` : ''}</span>
              <strong>{soles(i.importe)}</strong>
            </div>
          ))}
          <div className="ec-pie">
            <span>Cobrar en el mostrador · recojo {pedido.recojo} del {hoyLocal().split('-').reverse().join('/')}</span>
            <strong className="ec-total">{soles(totalPedido(pedido))}</strong>
          </div>
          <button type="button" className="ped-btn green block" onClick={entregar}>Marcar como entregado</button>
        </article>
      )}

      {pedido?.estado === 'entregado' && (
        <div className="ec-msg gris">
          <p>Este pedido ya fue entregado a las {pedido.historial.entregado} a {nombreCorto(pedido.comensal)}. No se puede volver a entregar.</p>
          <button type="button" className="ped-btn danger-line block" onClick={verDetalle}>Ver detalle del pedido</button>
        </div>
      )}

      {pedido && ['recibido', 'preparacion'].includes(pedido.estado) && (
        <div className="ec-msg aviso">
          <p>El pedido {pedido.codigo} aún está en estado «{pedido.estado === 'recibido' ? 'Recibido' : 'En preparación'}». Márcalo como listo antes de entregarlo.</p>
          <button type="button" className="ped-btn block" onClick={verDetalle}>Ver detalle del pedido</button>
        </div>
      )}

      {pedido && ['rechazado', 'cancelado', 'no_recogido'].includes(pedido.estado) && (
        <div className="ec-msg gris">
          <p>Este pedido fue {pedido.estado === 'rechazado' ? 'rechazado' : pedido.estado === 'cancelado' ? 'cancelado' : 'marcado como no recogido'} y no se puede entregar.</p>
          <button type="button" className="ped-btn danger-line block" onClick={verDetalle}>Ver detalle del pedido</button>
        </div>
      )}
    </section>
  );
}
