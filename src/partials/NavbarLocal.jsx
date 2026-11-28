// src/partials/NavbarLocal.jsx
import React from 'react';
import { EstadoLocal, MenuUsuario, SelectorLocal } from '../widgets/MenusTopbar';

export default function NavbarLocal() {
  return (
    <header className="topbar">
      <div className="topbar-left">
        <span className="brand">
          Coffee Break <small>· panel del local</small>
        </span>
        <SelectorLocal />
      </div>
      <div className="topbar-right">
        <span className="status-label">Estado del local:</span>
        <EstadoLocal />
        <MenuUsuario />
      </div>
    </header>
  );
}