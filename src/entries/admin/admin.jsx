// src/entries/admin/admin.jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';

import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import './admin.css';

function MiPanelAdmin() {
  return (
    <div className="container p-5">
      <div className="card shadow-sm p-4">
        <h1 className="text-primary">Panel de Administración CoffeeBreak</h1>
        <p className="lead">Esta vista está creada directamente por mí.</p>
      </div>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/admin" element={<MiPanelAdmin />} />
      </Routes>
    </BrowserRouter>
  );
}

const container = document.getElementById('root');
if (container) {
  ReactDOM.createRoot(container).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}