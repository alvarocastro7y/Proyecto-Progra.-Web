// website/validaciones.js
// Reglas que se repiten en varios formularios del servidor.
// Son las mismas que valida el JavaScript de cada vista, porque el navegador no es confiable.

export const SOLO_LETRAS = /^[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]+$/;   // letras, tildes, ñ y espacios
export const CELULAR = /^9[0-9]{8}$/;                       // 9 dígitos que empiezan con 9

// Registro de comensal, registro de local, recuperar contraseña y Mi cuenta
export function validarPassword(errores, password, confirmar) {
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
    errores.password = 'No cumple: mínimo 8 caracteres, una mayúscula y un número.';
  }
  if (!confirmar) errores.confirmar = 'Repite tu contraseña.';
  else if (confirmar !== password) errores.confirmar = 'Las contraseñas no coinciden.';
}

// Registro de comensal y Mi cuenta
export function validarNombres(errores, nombres, apellidos) {
  if (!nombres) errores.nombres = 'Ingresa tus nombres.';
  else if (!SOLO_LETRAS.test(nombres)) errores.nombres = 'Usa solo letras.';

  if (!apellidos) errores.apellidos = 'Ingresa tus apellidos.';
  else if (!SOLO_LETRAS.test(apellidos)) errores.apellidos = 'Usa solo letras.';
}

export function validarCelular(errores, telefono) {
  if (!CELULAR.test(telefono)) errores.telefono = 'Ingresa un celular de 9 dígitos que empiece con 9.';
}
