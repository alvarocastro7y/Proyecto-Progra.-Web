// src/partials/FooterLocal.jsx
import { useLocalActivo } from '../data/estadoLocal';
import { usePerfilLocal } from '../data/perfilLocal';

export default function FooterLocal() {
//CAMBIOS PARA AÑADIR EL PERFIL Y EL LOCAL SELECCIONADO EN EL PIE DE PÁGINA
const idLocal = useLocalActivo();
const perfil = usePerfilLocal(idLocal);

  return (
<footer className="footer">
        <div className="footer-left">
          <span>Coffee Break · panel del local</span>
          <span>Soporte: campuspide@ulima.edu.pe</span>
          <span>Anexo 1180</span>
        </div>
        <span>Local seleccionado: {perfil.nombre}</span>
      </footer>
  );
}
