// admin/controllers/local_controllers.js

export function perfilLocal(req, res) {
  return res.render('local/home', {
    title: 'Panel del Local'
  });
}