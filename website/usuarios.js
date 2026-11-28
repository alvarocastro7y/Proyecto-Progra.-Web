// website/usuarios.js
// ---------------------------------------------------------------
// Usuarios de prueba (temporal: en la entrega 2 se leen de la base
// de datos y las contraseñas se guardan cifradas).
// Lo usan website/controllers.js (login, registro, recuperar contraseña)
// y admin/controllers/comensal_controllers.js (Mi cuenta).
// ---------------------------------------------------------------
export const USUARIOS = [
  { id: 1, correo: 'admin@ulima.edu.pe',                 password: 'Coffee123', nombre: 'Administración', rol: 'administrador' },
  { id: 2, correo: 'encargado@ulima.edu.pe',             password: 'Coffee123', nombre: 'Encargado',      rol: 'local' },
  { id: 3, correo: 'fabrizio.salazar@aloe.ulima.edu.pe', password: 'Coffee123', nombre: 'Fabrizio Salazar', rol: 'comensal',
    nombres: 'Fabrizio', apellidos: 'Salazar', telefono: '987654321' },
  { id: 4, usuario: 'eduardocuba', correo: 'eduardocuba@ulima.edu.pe', password: 'coffee123', nombre: 'Eduardo Cuba', rol: 'administrador' }
];

export function buscarUsuarioPorId(id) {
  return USUARIOS.find(u => u.id === id);
}
