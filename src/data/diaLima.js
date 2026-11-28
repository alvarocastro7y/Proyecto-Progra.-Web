// Los horarios de los locales usan la hora del campus (Lima), incluso si el navegador está en otra zona.
const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const INDICE_DIA = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

export function diaActualLima(fecha = new Date()) {
  const abreviatura = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima', weekday: 'short',
  }).format(fecha);
  return INDICE_DIA[abreviatura];
}

export function nombreDiaLima(indice) {
  return DIAS[indice - 1];
}
