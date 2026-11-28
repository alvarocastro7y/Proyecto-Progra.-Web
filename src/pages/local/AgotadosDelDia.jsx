// src/pages/local/AgotadosDelDia.jsx
import React, { useState } from 'react';
import ModalConfirmar from '../../widgets/ModalConfirmar';
import { mostrarAviso } from '../../widgets/Avisos';
import { useCartaApi, disponibilidadProductoApi, restablecerDisponibilidadApi } from '../../data/cartaApi';
import { useEnCola } from '../../data/pedidosTienda';
import { ESTADOS_LOCAL, useEstadoLocal, cambiarEstadoLocal, useLocalActivo } from '../../data/estadoLocal';


export default function AgotadosDelDia() {

  const idLocal = useLocalActivo();
  const estado = useEstadoLocal(idLocal);


  const enCurso = useEnCola();
  const { productos: todos, categorias, recargar } = useCartaApi(idLocal);
  const [confirmar, setConfirmar] = useState(false);

  const nombreCategoria = (id) => categorias.find((c) => c.id === id)?.nombre ?? id;

  // Los retirados de la carta no entran aquí: se gestionan desde Mi carta
  const productos = todos.filter((p) => !p.retirado);
  const retirados = todos.length - productos.length;
  const totalAgotados = productos.filter((p) => !p.disponible).length;

  // Marca o desmarca un producto como agotado
  const alternar = async (producto) => {
    const quedaAgotado = producto.disponible;
    try {
      await disponibilidadProductoApi(producto.id, !producto.disponible);
      await recargar();
      mostrarAviso(quedaAgotado
        ? `«${producto.nombre}» quedó marcado como agotado. Se muestra atenuado en la carta del comensal.`
        : `«${producto.nombre}» volvió a estar disponible en la carta del comensal.`);
    } catch (error) {
      mostrarAviso(error.response?.data?.message || 'No se pudo actualizar.', 'error');
    }
  };

  const restablecer = async () => {
    try {
      await restablecerDisponibilidadApi(idLocal);
      await recargar();
      mostrarAviso('Todos los productos volvieron a estar disponibles.');
    } catch (error) {
      mostrarAviso(error.response?.data?.message || 'No se pudo restablecer.', 'error');
    }
  };

  return (
    <>
      <div className="page-head">
        <div>
          <div className="crumb">Carta › Agotados del día</div>
          <h1 className="page-title">Disponibilidad y estado del local</h1>
        </div>
      </div>

      <div className="ag-layout">
        {/* ---------- ESTADO DEL LOCAL ---------- */}
        <div className="card card-body est-card">
          <h2 className="est-titulo-card">Estado del local</h2>
          <p className="est-sub">Se aplica de inmediato a lo que ve el comensal.</p>

          {ESTADOS_LOCAL.map((e) => (
            <label
              key={e.id}
              className={`est-opcion ${estado === e.id ? `activa ${e.id}` : ''}`}
            >
              <input
                type="radio"
                name="estado-local"
                checked={estado === e.id}
                 onChange={() => cambiarEstadoLocal(e.id, idLocal)}
              />
              <span className="est-radio"></span>
              <span>
                <span className="est-titulo">{e.titulo}</span>
                <span className="est-detalle">{e.detalle}</span>
              </span>
            </label>
          ))}

          <div className="hor-aviso">
            Tienes {enCurso} pedidos en curso. Suspender la recepción no cancela los
            pedidos ya aceptados.
          </div>
        </div>

        {/* ---------- AGOTADOS DEL DÍA ---------- */}
        <section>
          <div className="ag-head">
            <div>
              <h2 className="ag-titulo">Agotados del día</h2>
              <p className="ag-sub">
                {totalAgotados} de {productos.length} productos marcados como agotados
                {retirados > 0 && ` · ${retirados} retirados de la carta`}
              </p>
            </div>
            <button
              type="button"
              className="hor-btn ghost"
              onClick={() => setConfirmar(true)}
              disabled={totalAgotados === 0}
            >
              Restablecer todos
            </button>
          </div>

          <div className="ag-tabla">
            <div className="ag-fila cab">
              <span>PRODUCTO</span>
              <span>CATEGORÍA</span>
              <span>PRECIO</span>
              <span>AGOTADO HOY</span>
            </div>

            {productos.map((p) => (
              <div key={p.id} className={`ag-fila ${p.disponible ? '' : 'agotado'}`}>
                <span className="ag-nombre">{p.nombre}</span>
                <span className="ag-cat">{nombreCategoria(p.categoria)}</span>
                <span className="ag-precio">S/ {p.precio.toFixed(2)}</span>

                <label className="hor-switch ag-switch">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-label={`Marcar ${p.nombre} como agotado`}
                    checked={!p.disponible}
                    onChange={() => alternar(p)}
                  />
                  <span className="hor-slider"></span>
                  <span className={`ag-texto ${p.disponible ? '' : 'si'}`}>
                    {p.disponible ? 'No' : 'Sí'}
                  </span>
                </label>
              </div>
            ))}
          </div>

        </section>
      </div>

      {confirmar && (
        <ModalConfirmar
          titulo="Restablecer todos los productos"
          texto={`Los ${totalAgotados} productos agotados volverán a estar disponibles para el comensal.`}
          boton="Restablecer todos"
          onCancelar={() => setConfirmar(false)}
          onConfirmar={() => { restablecer(); setConfirmar(false); }}
        />
      )}
    </>
  );
}