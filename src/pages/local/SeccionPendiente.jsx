// src/pages/local/SeccionPendiente.jsx
export default function SeccionPendiente({ titulo }) {
  return (
    <section>
      <div className="crumb">Local › {titulo}</div>
      <h1 className="page-title">{titulo}</h1>
      <p>Esta sección está pendiente de implementación.</p>
    </section>
  );
}
