// src/pages/local/HorarioAtencion.jsx
import React, { useEffect, useState } from 'react';
import { useLocalActivo } from '../../data/estadoLocal';
import { obtenerLocalApi, guardarHorarioApi, mensajeApi } from '../../data/venueApi';
import { diaActualLima } from '../../data/diaLima';

const PASO = 30; // minutos entre franjas
const FORMATO = /^([01]\d|2[0-3]):[0-5]\d$/;

/* ---------- utilidades de hora ---------- */
const aMinutos = (h) => {
  const [hh, mm] = h.split(':').map(Number);
  return hh * 60 + mm;
};
const aHora = (min) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

const copiar = (lista) => lista.map((d) => ({ ...d }));

// Un día abierto es válido si ambas horas tienen formato HH:MM
// y el cierre llega al menos 30 min después de la apertura.
const horasValidas = (d) => FORMATO.test(d.apertura) && FORMATO.test(d.cierre);
const rangoValido = (d) =>
  horasValidas(d) && aMinutos(d.cierre) - aMinutos(d.apertura) >= PASO;
const filaInvalida = (d) => d.abierto && !rangoValido(d);

// Franjas de recojo: cada 30 min; la última empieza 30 min antes del cierre.
function generarFranjas(d) {
  const franjas = [];
  for (let t = aMinutos(d.apertura); t + PASO <= aMinutos(d.cierre); t += PASO) {
    franjas.push(aHora(t));
  }
  return franjas;
}

/* ---------- campo de hora (texto HH:MM) ---------- */
function CampoHora({ valor, deshabilitado, cambiado, error, onChange, onFocus }) {
  // "700" o "0700" → "07:00"
  const normalizar = (v) => {
    const solo = v.replace(/\D/g, '');
    if (/^\d{3,4}$/.test(solo)) {
      const s = solo.padStart(4, '0');
      return `${s.slice(0, 2)}:${s.slice(2)}`;
    }
    return v;
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      maxLength={5}
      placeholder="HH:MM"
      className={`hor-input ${cambiado ? 'cambiado' : ''} ${error ? 'error' : ''}`}
      value={deshabilitado ? '' : valor}
      disabled={deshabilitado}
      onChange={(e) => onChange(e.target.value.replace(/[^\d:]/g, ''))}
      onBlur={(e) => onChange(normalizar(e.target.value))}
      onFocus={onFocus}
    />
  );
}

/* ---------- pantalla ---------- */
export default function HorarioAtencion() {
  const idLocal = useLocalActivo();
  const [guardado, setGuardado] = useState([]);
  const [dias, setDias] = useState([]);
  const [diaVista, setDiaVista] = useState(() => diaActualLima() - 1);
  const [guardadoOk, setGuardadoOk] = useState(false);
  const [carga, setCarga] = useState('Cargando horario…');
  const [error, setError] = useState('');
  useEffect(() => {
    let activo = true;
    setCarga('Cargando horario…');
    obtenerLocalApi(idLocal).then(venue => {
      if (!activo) return;
      const nombres = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
      const lista = nombres.map((dia, indice) => {
        const item = venue.schedules?.find(s => Number(s.weekday) === indice + 1);
        return { dia, abierto: Boolean(item && !item.is_closed), apertura: item?.opens_at?.slice(0, 5) || '08:00', cierre: item?.closes_at?.slice(0, 5) || '17:00' };
      });
      setGuardado(lista);
      setDias(copiar(lista));
      setCarga('');
      setError('');
    }).catch(e => { if (activo) setCarga(`No se pudo cargar el horario: ${mensajeApi(e)}`); });
    return () => { activo = false; };
  }, [idLocal]);

  const hayCambios = JSON.stringify(dias) !== JSON.stringify(guardado);
  const hayErrores = dias.some(filaInvalida);

  const cambiar = (i, campo, valor) => {
    setDias((prev) => prev.map((d, idx) => (idx === i ? { ...d, [campo]: valor } : d)));
    setDiaVista(i);
    setGuardadoOk(false);
  };

  const descartar = () => {
    setDias(copiar(guardado));
    setGuardadoOk(false);
  };

  const guardar = async () => {
    setError('');
    try {
      await guardarHorarioApi(idLocal, dias.map((dia, i) => ({
        weekday: i + 1, is_closed: !dia.abierto,
        opens_at: dia.abierto ? dia.apertura : null,
        closes_at: dia.abierto ? dia.cierre : null,
      })));
      setGuardado(copiar(dias));
      setGuardadoOk(true);
    } catch (e) { setError(mensajeApi(e)); }
  };

  if (carga) return <div className="page-head" role="status">{carga}</div>;

  /* ----- vista previa del día seleccionado ----- */
  const d = dias[diaVista];
  const original = guardado[diaVista];
  const franjas = d.abierto && rangoValido(d) ? generarFranjas(d) : [];

  let chips = [];
  if (franjas.length > 0) {
    const visibles =
      franjas.length > 11
        ? [...franjas.slice(0, 8), '...', ...franjas.slice(-2)]
        : franjas;
    chips = [
      ...visibles.map((t) => ({ texto: t, tipo: t === '...' ? 'puntos' : 'normal' })),
      { texto: d.cierre, tipo: 'cerrada' }, // la hora de cierre ya no se ofrece
    ];
  }

  const cierreAdelantado =
    d.abierto &&
    original.abierto &&
    horasValidas(d) &&
    d.cierre !== original.cierre &&
    aMinutos(d.cierre) < aMinutos(original.cierre);

  return (
    <>
      <div className="page-head">
        {error && <p className="np-error" role="alert">{error}</p>}
        <div>
          <div className="crumb">Local › Horario de atención</div>
          <h1 className="page-title">Horario de atención</h1>
          <p className="page-sub">
            Las franjas de recojo se generan cada 30 minutos dentro de tu horario. La vista previa muestra el día seleccionado; el comensal ve el horario de hoy.
          </p>
        </div>

        <div className="page-actions">
          {guardadoOk && <span className="hor-ok">Horario guardado</span>}
          <button
            type="button"
            className="hor-btn ghost"
            onClick={descartar}
            disabled={!hayCambios}
          >
            Descartar
          </button>
          <button
            type="button"
            className="hor-btn primary"
            onClick={guardar}
            disabled={!hayCambios || hayErrores}
          >
            Guardar horario
          </button>
        </div>
      </div>

      <div className="hor-layout">
        {/* ---------- TABLA DE DÍAS ---------- */}
        <div className="card card-body">
          <div className="hor-row hor-head">
            <span>DÍA</span>
            <span>APERTURA</span>
            <span>CIERRE</span>
            <span>ESTADO</span>
          </div>

          {dias.map((fila, i) => {
            const aperturaMal = fila.abierto && !FORMATO.test(fila.apertura);
            const cierreMal =
              fila.abierto && (!FORMATO.test(fila.cierre) || (horasValidas(fila) && !rangoValido(fila)));

            return (
              <div className={`hor-row ${fila.abierto ? '' : 'cerrado'}`} key={fila.dia}>
                <span className="hor-dia">{fila.dia}</span>

                <CampoHora
                  valor={fila.apertura}
                  deshabilitado={!fila.abierto}
                  cambiado={fila.apertura !== guardado[i].apertura}
                  error={aperturaMal}
                  onChange={(v) => cambiar(i, 'apertura', v)}
                  onFocus={() => setDiaVista(i)}
                />

                <CampoHora
                  valor={fila.cierre}
                  deshabilitado={!fila.abierto}
                  cambiado={fila.cierre !== guardado[i].cierre}
                  error={cierreMal}
                  onChange={(v) => cambiar(i, 'cierre', v)}
                  onFocus={() => setDiaVista(i)}
                />

                <label className="hor-switch">
                  <input
                    type="checkbox"
                    role="switch"
                    checked={fila.abierto}
                    onChange={(e) => cambiar(i, 'abierto', e.target.checked)}
                  />
                  <span className="hor-slider"></span>
                  <span className={`hor-estado ${fila.abierto ? 'on' : ''}`}>
                    {fila.abierto ? 'Abierto' : 'Cerrado'}
                  </span>
                </label>
              </div>
            );
          })}
        </div>

        {/* ---------- VISTA PREVIA ---------- */}
        <aside className="card card-body hor-prev">
          <div className="hor-prev-title">
            VISTA PREVIA · FRANJAS DEL {d.dia.toUpperCase()}
          </div>

          {!d.abierto && (
            <p className="hor-nota">Este día está cerrado: no se generan franjas.</p>
          )}

          {d.abierto && franjas.length === 0 && (
            <p className="hor-nota error">
              Revisa las horas: usa el formato HH:MM y deja al menos 30 minutos entre la
              apertura y el cierre.
            </p>
          )}

          {chips.length > 0 && (
            <>
              <div className="hor-chips">
                {chips.map((c, idx) => (
                  <span key={idx} className={`hor-chip ${c.tipo}`}>
                    {c.texto}
                  </span>
                ))}
              </div>

              <p className="hor-nota">
                Se generan {franjas.length} franjas de {PASO} minutos entre {franjas[0]} y{' '}
                {franjas[franjas.length - 1]}. La última franja cierra {PASO} minutos antes
                del cierre.
              </p>
            </>
          )}

          {cierreAdelantado && (
            <div className="hor-aviso">
              Cambiaste el cierre del {d.dia.toLowerCase()} de {original.cierre} a {d.cierre}.
              Los pedidos ya aceptados para franjas posteriores se mantienen.
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
