// admin/controllers/admin_controllers.js

export function home(req, res) {
  return res.render('admin/home', {
    title: 'Administración · Coffee Break',
    currentPage: 'home',
    description: 'Panel de administración de Coffee Break.'
  });
}
