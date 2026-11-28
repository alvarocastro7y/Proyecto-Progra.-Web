// Compila React y vuelve a compilar al guardar un archivo. Express se reinicia solo.
const { spawn } = require('node:child_process');

const tareas = [];
const ejecutar = (archivo, argumentos) => {
  const tarea = spawn(process.execPath, [archivo, ...argumentos], { stdio: 'inherit' });
  tareas.push(tarea);
  return tarea;
};

const vite = 'node_modules/vite/bin/vite.js';
const inicial = ejecutar(vite, ['build']);
inicial.on('exit', codigo => {
  if (codigo !== 0) {
    process.exitCode = codigo || 1;
    return;
  }
  ejecutar('node_modules/chokidar-cli/index.js', [
    'src/**/*', 'views/**/*', '--debounce', '500',
    '-c', `node ${vite} build`,
  ]);
  ejecutar('node_modules/nodemon/bin/nodemon.js', ['server.js']);
});

process.on('SIGINT', () => tareas.forEach(tarea => tarea.kill('SIGINT')));
process.on('SIGTERM', () => tareas.forEach(tarea => tarea.kill('SIGTERM')));
