// src\pages\local\OpcionesAgregados.jsx
import React, { useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { useLocalActivo } from '../../data/estadoLocal';
import {
  useCartaApi,
  useGruposApi,
  crearGrupoApi,
  actualizarGrupoApi,
  eliminarGrupoApi,
} from '../../data/cartaApi';

const PRECIO_MAX = 20;

const formularioVacio = () => ({
  editandoId: null,
  nombre: '',
  seleccion: 'unica',
  obligatorio: false,
  alternativas: [
    { nombre: '', precio: '' },
    { nombre: '', precio: '' },
  ],
});

// "" → 0 ; "1,5" → 1.5 ; texto raro → NaN
const aNumero = (texto) => {
  const limpio = String(texto).trim().replace(',', '.');
  return limpio === '' ? 0 : Number(limpio);
};

const textoPrecio = (precio) =>
  precio === 0 ? 'Sin costo' : `+ S/ ${precio.toFixed(2)}`;

export default function OpcionesAgregados() {
  const { state } = useLocation();
  const nombreRef = useRef(null);

  const idLocal = useLocalActivo();
  const { productos: productosCarta, cargando } = useCartaApi(idLocal);

  // El producto elegido se calcula porque los productos llegan después del renderizado.
  const [productoElegido, setProductoElegido] = useState(
    state?.productoId ?? null
  );

  const productoId = productosCarta.some((p) => p.id === productoElegido)
    ? productoElegido
    : productosCarta[0]?.id;

  const { grupos, recargarGrupos } = useGruposApi(productoId);

  const [form, setForm] = useState(formularioVacio);
  const [intento, setIntento] = useState(false);
  const [errorServidor, setErrorServidor] = useState('');

  const producto = productosCarta.find((p) => p.id === productoId);
  const totalAlternativas = grupos.reduce(
    (suma, g) => suma + g.alternativas.length,
    0
  );

  /* ---------- manejo del formulario ---------- */

  const cambiarCampo = (campo, valor) =>
    setForm((prev) => ({ ...prev, [campo]: valor }));

  const cambiarAlternativa = (i, campo, valor) =>
    setForm((prev) => ({
      ...prev,
      alternativas: prev.alternativas.map((a, idx) =>
        idx === i ? { ...a, [campo]: valor } : a
      ),
    }));

  const agregarAlternativa = () =>
    setForm((prev) => ({
      ...prev,
      alternativas: [
        ...prev.alternativas,
        { nombre: '', precio: '' },
      ],
    }));

  const quitarAlternativa = (i) =>
    setForm((prev) => ({
      ...prev,
      alternativas: prev.alternativas.filter((_, idx) => idx !== i),
    }));

  const limpiarFormulario = () => {
    setForm(formularioVacio());
    setIntento(false);
    setErrorServidor('');
  };

  const cambiarProducto = (id) => {
    setProductoElegido(id);
    limpiarFormulario();
  };

  const nuevoGrupo = () => {
    limpiarFormulario();
    nombreRef.current?.focus();
  };

  const editarGrupo = (grupo) => {
    setForm({
      editandoId: grupo.id,
      nombre: grupo.nombre,
      seleccion: grupo.seleccion,
      obligatorio: grupo.obligatorio,
      alternativas: grupo.alternativas.map((a) => ({
        nombre: a.nombre,
        precio: a.precio === 0 ? '' : String(a.precio),
      })),
    });

    setIntento(false);
    setErrorServidor('');
    nombreRef.current?.focus();
  };

  /* ---------- validaciones ---------- */

  const nombreLimpio = form.nombre.trim();

  // Una fila cuenta si tiene nombre o precio escrito.
  const filasUsadas = form.alternativas.filter(
    (a) => a.nombre.trim() || String(a.precio).trim()
  );

  const nombresAlt = filasUsadas.map((a) =>
    a.nombre.trim().toLowerCase()
  );

  const errores = {
    nombre: !nombreLimpio
      ? 'Escribe el nombre del grupo.'
      : grupos.some(
          (g) =>
            g.id !== form.editandoId &&
            g.nombre.toLowerCase() === nombreLimpio.toLowerCase()
        )
      ? 'Ya existe un grupo con ese nombre en este producto.'
      : '',

    alternativas:
      filasUsadas.length === 0
        ? 'Agrega al menos una alternativa.'
        : filasUsadas.some((a) => !a.nombre.trim())
        ? 'Cada precio necesita el nombre de su alternativa.'
        : new Set(nombresAlt).size !== nombresAlt.length
        ? 'No repitas el nombre de una alternativa.'
        : filasUsadas.some((a) => {
            const n = aNumero(a.precio);
            return isNaN(n) || n < 0 || n > PRECIO_MAX;
          })
        ? `Los precios deben estar entre S/ 0.00 y S/ ${PRECIO_MAX.toFixed(2)}.`
        : '',
  };

  const hayErrores = Object.values(errores).some(Boolean);
  const mostrar = (campo) => (intento ? errores[campo] : '');

  /* ---------- guardar / eliminar ---------- */

  const guardar = async () => {
    setIntento(true);

    if (hayErrores) return;

    const datos = {
      nombre: nombreLimpio,
      seleccion: form.seleccion,
      obligatorio: form.obligatorio,
      alternativas: filasUsadas.map((a) => ({
        nombre: a.nombre.trim(),
        precio: aNumero(a.precio),
      })),
    };

    try {
      if (form.editandoId) {
        await actualizarGrupoApi(form.editandoId, datos);
      } else {
        await crearGrupoApi(productoId, datos);
      }

      await recargarGrupos();
      limpiarFormulario();
    } catch (error) {
      setErrorServidor(
        error.response?.data?.message ||
          'No se pudo guardar el grupo.'
      );
    }
  };

  const eliminarGrupo = async () => {
    const grupo = grupos.find((g) => g.id === form.editandoId);

    if (
      !grupo ||
      !window.confirm(`¿Eliminar el grupo "${grupo.nombre}"?`)
    ) {
      return;
    }

    try {
      await eliminarGrupoApi(grupo.id);
      await recargarGrupos();
      limpiarFormulario();
    } catch (error) {
      setErrorServidor(
        error.response?.data?.message ||
          'No se pudo eliminar el grupo.'
      );
    }
  };

  // Esperar a que carguen los productos.
  if (cargando) return <p>Cargando...</p>;

  // Si la carta quedó sin productos.
  if (!producto) {
    return (
      <div className="carta-vacio">
        <strong>No hay productos en tu carta.</strong>
        <span>
          Agrega un producto en «Mi carta» para configurar sus opciones.
        </span>
      </div>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumb">
            Carta › Opciones y agregados › {producto.nombre}
          </div>

          <h1 className="page-title">
            Opciones de «{producto.nombre}»
          </h1>

          <p className="page-sub">
            {grupos.length}{' '}
            {grupos.length === 1 ? 'grupo' : 'grupos'} ·{' '}
            {totalAlternativas}{' '}
            {totalAlternativas === 1
              ? 'alternativa'
              : 'alternativas'}
          </p>
        </div>

        <div className="page-actions">
          <button
            type="button"
            className="hor-btn primary"
            onClick={nuevoGrupo}
          >
            Nuevo grupo
          </button>
        </div>
      </div>

      {/* Selector de producto */}
      <div className="op-producto">
        <label className="np-label" htmlFor="op-producto">
          PRODUCTO
        </label>

        <select
          id="op-producto"
          className="np-input op-select"
          value={productoId}
          onChange={(e) =>
            cambiarProducto(Number(e.target.value))
          }
        >
          {productosCarta.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="op-layout">
        {/* ---------- GRUPOS ---------- */}

        <div>
          {grupos.length === 0 && (
            <div className="carta-vacio">
              <strong>
                Este producto todavía no tiene grupos de opciones.
              </strong>
              <span>
                Usa el formulario de la derecha para crear el primero.
              </span>
            </div>
          )}

          {grupos.map((g) => (
            <div
              key={g.id}
              className={`op-grupo ${
                form.editandoId === g.id ? 'editando' : ''
              }`}
            >
              <div className="op-grupo-head">
                <span className="op-grupo-nombre">
                  {g.nombre}
                </span>

                <div className="op-tags">
                  <span className="op-tag">
                    {g.seleccion === 'unica'
                      ? 'Selección única'
                      : 'Selección múltiple'}
                  </span>

                  <span
                    className={`op-tag ${
                      g.obligatorio ? '' : 'neutro'
                    }`}
                  >
                    {g.obligatorio
                      ? 'Obligatorio'
                      : 'Opcional'}
                  </span>

                  <button
                    type="button"
                    className="link-accion"
                    onClick={() => editarGrupo(g)}
                  >
                    Editar
                  </button>
                </div>
              </div>

              {g.alternativas.map((a) => (
                <div className="op-alt" key={a.nombre}>
                  <span>{a.nombre}</span>

                  <span
                    className={
                      a.precio === 0
                        ? 'op-gratis'
                        : 'op-precio'
                    }
                  >
                    {textoPrecio(a.precio)}
                  </span>
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* ---------- FORMULARIO ---------- */}

        <aside className="card card-body op-form">
          <div className="op-form-titulo">
            {form.editandoId
              ? 'EDITAR GRUPO DE OPCIONES'
              : 'NUEVO GRUPO DE OPCIONES'}
          </div>

          <label className="op-label" htmlFor="op-nombre">
            NOMBRE DEL GRUPO
          </label>

          <input
            id="op-nombre"
            ref={nombreRef}
            type="text"
            maxLength={40}
            className={`np-input ${
              mostrar('nombre') ? 'error' : ''
            }`}
            placeholder="Ej. Tamaño"
            value={form.nombre}
            onChange={(e) =>
              cambiarCampo('nombre', e.target.value)
            }
          />

          {mostrar('nombre') && (
            <p className="np-error">{errores.nombre}</p>
          )}

          <span className="op-label">
            TIPO DE SELECCIÓN
          </span>

          <label className="op-radio">
            <input
              type="radio"
              name="seleccion"
              checked={form.seleccion === 'unica'}
              onChange={() =>
                cambiarCampo('seleccion', 'unica')
              }
            />
            Única
          </label>

          <label className="op-radio">
            <input
              type="radio"
              name="seleccion"
              checked={form.seleccion === 'multiple'}
              onChange={() =>
                cambiarCampo('seleccion', 'multiple')
              }
            />
            Múltiple
          </label>

          <label className="hor-switch op-switch">
            <input
              type="checkbox"
              role="switch"
              checked={form.obligatorio}
              onChange={(e) =>
                cambiarCampo('obligatorio', e.target.checked)
              }
            />

            <span className="hor-slider"></span>

            <span className="op-switch-text">
              Obligatorio para el comensal
            </span>
          </label>

          <span className="op-label">
            ALTERNATIVAS
          </span>

          {form.alternativas.map((a, i) => (
            <div className="op-alt-form" key={i}>
              <input
                type="text"
                className="np-input"
                placeholder="Nombre"
                maxLength={40}
                value={a.nombre}
                onChange={(e) =>
                  cambiarAlternativa(
                    i,
                    'nombre',
                    e.target.value
                  )
                }
              />

              <input
                type="text"
                inputMode="decimal"
                className="np-input"
                placeholder="S/ 0.00"
                value={a.precio}
                onChange={(e) =>
                  cambiarAlternativa(
                    i,
                    'precio',
                    e.target.value.replace(/[^\d.,]/g, '')
                  )
                }
              />

              {form.alternativas.length > 1 ? (
                <button
                  type="button"
                  className="op-quitar-alt"
                  aria-label="Quitar alternativa"
                  onClick={() => quitarAlternativa(i)}
                >
                  ✕
                </button>
              ) : (
                <span></span>
              )}
            </div>
          ))}

          {mostrar('alternativas') && (
            <p className="np-error">
              {errores.alternativas}
            </p>
          )}

          <button
            type="button"
            className="link-accion op-agregar"
            onClick={agregarAlternativa}
          >
            + Agregar alternativa
          </button>

          <button
            type="button"
            className="hor-btn primary op-guardar"
            onClick={guardar}
          >
            Guardar grupo
          </button>

          {/* Error devuelto por el servidor */}
          {errorServidor && (
            <p className="np-error">{errorServidor}</p>
          )}

          {form.editandoId && (
            <div className="op-editando-acciones">
              <button
                type="button"
                className="link-accion"
                onClick={limpiarFormulario}
              >
                Cancelar edición
              </button>

              <button
                type="button"
                className="link-accion"
                onClick={eliminarGrupo}
              >
                Eliminar grupo
              </button>
            </div>
          )}
        </aside>
      </div>
    </>
  );
}
