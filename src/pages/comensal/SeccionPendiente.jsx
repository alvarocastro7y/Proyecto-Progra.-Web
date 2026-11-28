// src/pages/comensal/SeccionPendiente.jsx
export default function SeccionPendiente({ titulo }) {
  return (
    <section className="container py-4">
      <div className="crumb">Comensal › {titulo}</div>
      <h1 className="page-title">{titulo}</h1>
      <p>Esta sección está pendiente de implementación.</p>
    </section>
  );
}
