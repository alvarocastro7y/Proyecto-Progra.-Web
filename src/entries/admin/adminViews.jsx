import React, { useEffect, useState } from 'react';
import { formatDate, formatMoney, formatNumber } from './adminApi';

// ---------- Marco, navegación y mensajes ----------
export const SECTIONS = ['dashboard', 'sales', 'accounts', 'requests', 'rankings', 'profile'];
const MENU = [
  { title: 'Métricas', links: [['dashboard', 'Tablero de ventas'], ['sales', 'Ventas por producto y franja']] },
  { title: 'Cuentas', links: [['accounts', 'Comensales y locales'], ['requests', 'Solicitudes de registro']] },
  { title: 'Contenido', links: [['rankings', 'Ranking de ventas']] },
  { title: 'Mi cuenta', links: [['profile', 'Perfil del administrador']] },
];

export function Layout({ section, onSection, requestCount, children }) {
  return <div className="adm-app">
    <header className="adm-topbar">
      <a className="adm-brand" href="#dashboard" onClick={() => onSection('dashboard')}>Campus Pide <small>· administración</small></a>
      <div className="adm-topbar-actions"><a href="#profile" onClick={() => onSection('profile')}>Mi perfil</a><a href="/sign-out">Cerrar sesión</a></div>
    </header>
    <div className="adm-layout">
      <aside className="adm-sidebar" aria-label="Navegación del administrador">
        {MENU.map(group => <nav className="adm-nav-group" aria-label={group.title} key={group.title}>
          <div className="adm-nav-title">{group.title}</div>
          {group.links.map(([id, label]) => <a key={id} href={`#${id}`} onClick={() => onSection(id)}
            className={`adm-nav-link ${section === id ? 'adm-nav-link--active' : ''}`}
            aria-current={section === id ? 'page' : undefined}>
            {label}{id === 'requests' && requestCount > 0 && <span className="adm-count">{requestCount}</span>}
          </a>)}
        </nav>)}
      </aside>
      <main className="adm-main" id="main-content">{children}</main>
    </div>
    <footer className="adm-footer"><span>Campus Pide · administración</span><span>Soporte: campuspide@ulima.edu.pe</span></footer>
  </div>;
}

export function Heading({ group, title, description, children }) {
  return <div className="adm-heading"><div><div className="adm-eyebrow">{group}</div><h1>{title}</h1><p>{description}</p></div>{children}</div>;
}

export function Empty({ title, detail }) {
  return <div className="adm-empty"><span aria-hidden="true">○</span><strong>{title}</strong><p>{detail}</p></div>;
}

export function ErrorMessage({ text, onRetry }) {
  return <div className="adm-error" role="alert"><span>{text}</span>{onRetry && <button type="button" onClick={onRetry}>Reintentar</button>}</div>;
}

export function Loading() { return <div className="adm-loading" role="status">Cargando datos…</div>; }

export function Status({ value }) {
  const names = { active: 'Activa', blocked: 'Bloqueada', pending: 'Pendiente', rejected: 'Rechazada' };
  return <span className={`adm-status adm-status--${value || 'unknown'}`}>{names[value] || value || 'Sin estado'}</span>;
}

export function Profile({ data, loading, error, onRetry, onSaveName, onSavePassword }) {
  const [name, setName] = useState('');
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [nameError, setNameError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => { setName(data?.name || ''); }, [data?.name]);

  const submitName = async event => {
    event.preventDefault(); setNameError(''); setSavingName(true);
    try { await onSaveName(name); }
    catch (failure) { setNameError(failure.message); }
    finally { setSavingName(false); }
  };
  const submitPassword = async event => {
    event.preventDefault(); setPasswordError(''); setSavingPassword(true);
    try {
      await onSavePassword(current, password, confirmation);
      setCurrent(''); setPassword(''); setConfirmation('');
    } catch (failure) { setPasswordError(failure.message); }
    finally { setSavingPassword(false); }
  };

  return <>
    <Heading group="Mi cuenta" title="Perfil del administrador" description="Actualiza tu nombre y contraseña; consulta la actividad de tu cuenta." />
    {loading && <Loading />}
    {error && <ErrorMessage text={error} onRetry={onRetry} />}
    {!loading && !error && data && <div className="adm-profile-grid">
      <Panel title="Datos de la cuenta">
        <dl className="adm-profile-details">
          <div><dt>Nombre</dt><dd>{data.name}</dd></div>
          <div><dt>Correo</dt><dd>{data.email}</dd></div>
          <div><dt>Rol</dt><dd>Administrador</dd></div>
          <div><dt>Estado</dt><dd>{data.is_blocked ? 'Bloqueada' : 'Activa'}</dd></div>
          <div><dt>Registro</dt><dd>{formatDate(data.created_at)}</dd></div>
        </dl>
        <form className="adm-profile-form" onSubmit={submitName}>
          <label htmlFor="admin-display-name">Nombre visible</label>
          <div className="adm-profile-form-row">
            <input id="admin-display-name" value={name} onChange={event => setName(event.target.value)} maxLength={80} required autoComplete="name" />
            <button type="submit" disabled={savingName || name.trim() === data.name}>{savingName ? 'Guardando…' : 'Guardar nombre'}</button>
          </div>
          {nameError && <p className="adm-profile-form-error" role="alert">{nameError}</p>}
        </form>
      </Panel>
      <Panel title="Actividad reciente" subtitle="Los registros de ejemplo están identificados">
        {data.recent_activity?.length ? <ul className="adm-profile-activity">
          {data.recent_activity.map(item => <li key={item.id}><span>{item.description}{item.is_demo && <small className="adm-demo-badge">Ejemplo</small>}</span><time>{formatDate(item.created_at)}</time></li>)}
        </ul> : <p className="adm-profile-empty">Todavía no hay actividad registrada para esta cuenta.</p>}
      </Panel>
      <Panel title="Cambiar contraseña" subtitle="Se cerrarán las demás sesiones al guardar" className="adm-profile-password-panel">
        <form className="adm-profile-form" onSubmit={submitPassword}>
          <div className="adm-profile-password-fields">
            <label>Contraseña actual<input type="password" value={current} onChange={event => setCurrent(event.target.value)} autoComplete="current-password" required /></label>
            <label>Nueva contraseña<input type="password" value={password} onChange={event => setPassword(event.target.value)} autoComplete="new-password" minLength={8} required /></label>
            <label>Confirmar contraseña<input type="password" value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="new-password" required /></label>
          </div>
          <p className="adm-profile-hint">Mínimo 8 caracteres, una mayúscula y un número.</p>
          {passwordError && <p className="adm-profile-form-error" role="alert">{passwordError}</p>}
          <button type="submit" disabled={savingPassword}>{savingPassword ? 'Guardando…' : 'Actualizar contraseña'}</button>
        </form>
      </Panel>
    </div>}
  </>;
}

export function Panel({ title, subtitle, children, className = '' }) {
  return <section className={`adm-panel ${className}`}><div className="adm-panel-head"><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>{children}</section>;
}

// ---------- Métricas y gráficos sin datos de ejemplo ----------
export function MetricFilters({ filters, venues, onChange }) {
  return <div className="adm-metric-filters">
    <label>Desde<input type="date" value={filters.from} max={filters.to || undefined} onChange={e => onChange({ ...filters, from: e.target.value })} /></label>
    <label>Hasta<input type="date" value={filters.to} min={filters.from || undefined} onChange={e => onChange({ ...filters, to: e.target.value })} /></label>
    <label>Local<select value={filters.venue_id} onChange={e => onChange({ ...filters, venue_id: e.target.value })}><option value="">Todos los locales</option>{venues.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}</select></label>
  </div>;
}

function VerticalBars({ rows }) {
  if (!rows.length) return <Empty title="Sin pedidos en el periodo" detail="Los pedidos aparecerán aquí cuando se registren." />;
  const max = Math.max(1, ...rows.map(row => Number(row.orders) || 0));
  return <div className="adm-chart-scroll"><div className="adm-vertical-bars" role="img" aria-label="Pedidos por día">
    {rows.map((row, index) => <div className="adm-vertical-bar" key={`${row.date}-${index}`} title={`${formatDate(row.date)}: ${formatNumber(row.orders)} pedidos`}>
      <span className="adm-vertical-bar-value">{formatNumber(row.orders)}</span>
      <span className="adm-vertical-bar-fill" style={{ height: `${Math.max(3, (Number(row.orders) || 0) / max * 100)}%` }} />
      <span className="adm-vertical-bar-label">{formatDate(row.date, true)}</span>
    </div>)}
  </div></div>;
}

function HorizontalBars({ rows, valueKey, labelKey, suffix = '' }) {
  if (!rows.length) return <Empty title="Sin datos en el periodo" detail="Prueba otro rango de fechas o local." />;
  const max = Math.max(1, ...rows.map(row => Number(row[valueKey]) || 0));
  return <div className="adm-horizontal-bars">{rows.map((row, index) => <div className="adm-horizontal-bar" key={`${row[labelKey]}-${index}`}>
    <div className="adm-horizontal-bar-label"><span>{row[labelKey] || 'Sin nombre'}{suffix}</span><strong>{valueKey === 'sales' ? formatMoney(row[valueKey]) : formatNumber(row[valueKey])}</strong></div>
    <div className="adm-horizontal-bar-track"><span style={{ width: `${(Number(row[valueKey]) || 0) / max * 100}%` }} /></div>
  </div>)}</div>;
}

export function Dashboard({ data }) {
  const summary = data.summary || {};
  const cards = [
    ['Pedidos del periodo', formatNumber(summary.orders)],
    ['Total vendido', formatMoney(summary.sales)],
    ['Ticket promedio', formatMoney(summary.average_ticket)],
    ['Tasa de cancelación', `${Number(summary.cancellation_rate || 0).toFixed(1)} %`],
  ];
  return <><div className="adm-metrics">{cards.map(([label, value]) => <div className="adm-metric" key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <div className="adm-two-columns">
      <Panel title="Pedidos por día" subtitle="Cantidad de pedidos por fecha"><VerticalBars rows={data.by_day || []} /></Panel>
      <Panel title="Ventas por local" subtitle="Total vendido por cada local"><HorizontalBars rows={data.by_venue || []} valueKey="sales" labelKey="name" /></Panel>
    </div></>;
}

export function Sales({ data }) {
  return <div className="adm-sales-grid">
    <Panel title="Pedidos por franja horaria" subtitle="Cantidad de pedidos agrupados por hora"><HorizontalBars rows={data.by_hour || []} valueKey="orders" labelKey="hour" /></Panel>
    <Panel title="Productos más vendidos" subtitle="Unidades y ventas del periodo"><div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>Producto</th><th>Unidades</th><th>Vendido</th></tr></thead><tbody>{(data.top_products || []).map(row => <tr key={row.product_id}><td>{row.name}</td><td>{formatNumber(row.quantity)}</td><td>{formatMoney(row.sales)}</td></tr>)}</tbody></table></div>{!data.top_products?.length && <Empty title="Sin ventas" detail="No se vendieron productos en el periodo." />}</Panel>
    <Panel title="Productos sin movimiento" subtitle="Productos disponibles sin ventas en el periodo" className="adm-sales-wide"><div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>Producto</th><th>Local</th><th>Última venta</th></tr></thead><tbody>{(data.inactive_products || []).map(row => <tr key={row.product_id}><td>{row.name}</td><td>{row.venue_name || '—'}</td><td>{formatDate(row.last_sold_at)}</td></tr>)}</tbody></table></div>{!data.inactive_products?.length && <Empty title="Sin productos inactivos" detail="No se encontraron productos sin movimiento." />}</Panel>
  </div>;
}

export function Rankings({ data }) {
  const lists = [
    ['Productos por ventas', (data.top_products || []).map(row => ({ id: row.product_id, name: row.name, value: `${formatNumber(row.quantity)} unidades` }))],
    ['Locales por ventas', [...(data.by_venue || [])].sort((a, b) => Number(b.sales) - Number(a.sales)).map(row => ({ id: row.venue_id, name: row.name, value: formatMoney(row.sales) }))],
  ];
  return <div className="adm-two-columns">{lists.map(([title, rows]) => <Panel key={title} title={title} subtitle="Resultados del periodo seleccionado"><ol className="adm-ranking">{rows.map(row => <li key={row.id}><span>{row.name}</span><strong>{row.value}</strong></li>)}</ol>{!rows.length && <Empty title="Sin ventas" detail="No hay resultados para los filtros elegidos." />}</Panel>)}</div>;
}

// ---------- Tablas de cuentas y solicitudes ----------
export function Accounts({ filters, onFilters, data, loading, error, onRetry, onDetail, onBlock }) {
  const items = data.items || [];
  return <>
    <div className="adm-tabs" role="tablist" aria-label="Tipo de cuenta">{[['diner', 'Comensales'], ['venue', 'Locales']].map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={filters.type === value} className={filters.type === value ? 'active' : ''} onClick={() => onFilters({ ...filters, type: value, page: 1 })}>{label}</button>)}</div>
    <div className="adm-panel">
      <div className="adm-account-filters"><label className="adm-search">Buscar por nombre o correo<input type="search" value={filters.q} onChange={e => onFilters({ ...filters, q: e.target.value, page: 1 })} placeholder="Nombre o correo…" /></label><label>Estado<select value={filters.status} onChange={e => onFilters({ ...filters, status: e.target.value, page: 1 })}><option value="">Todos</option><option value="active">Activas</option><option value="blocked">Bloqueadas</option><option value="pending">Pendientes</option><option value="rejected">Rechazadas</option></select></label></div>
      {error && <ErrorMessage text={error} onRetry={onRetry} />}{loading && <Loading />}
      {!error && !loading && <><div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>{filters.type === 'diner' ? 'Comensal' : 'Local'}</th><th>Correo</th><th>{filters.type === 'diner' ? 'Teléfono' : 'RUC'}</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><strong>{item.name || item.venue_name || 'Sin nombre'}</strong></td><td>{item.email || '—'}</td><td>{filters.type === 'diner' ? item.phone || '—' : item.ruc || '—'}</td><td><Status value={item.status} /></td><td><div className="adm-row-actions"><button type="button" onClick={() => onDetail(item)}>Ver detalle</button>{['active', 'blocked'].includes(item.status) && <button type="button" className={item.status === 'active' ? 'danger' : ''} onClick={() => onBlock(item)}>{item.status === 'active' ? 'Bloquear' : 'Reactivar'}</button>}</div></td></tr>)}</tbody></table></div>
        {!items.length && <Empty title="No se encontraron cuentas" detail="Prueba otra búsqueda o filtro." />}
        {Number(data.total) > 0 && <div className="adm-pagination"><span>{formatNumber(data.total)} registros · página {data.page || filters.page} de {data.pages || 1}</span><div><button type="button" disabled={filters.page <= 1} onClick={() => onFilters({ ...filters, page: filters.page - 1 })}>Anterior</button><button type="button" disabled={filters.page >= data.pages} onClick={() => onFilters({ ...filters, page: filters.page + 1 })}>Siguiente</button></div></div>}
      </>}
    </div>
  </>;
}

export function Requests({ data, loading, error, onRetry, onDecision }) {
  const items = data.items || [];
  return <div className="adm-panel">{error && <ErrorMessage text={error} onRetry={onRetry} />}{loading && <Loading />}{!error && !loading && <><div className="adm-table-wrap"><table className="adm-table"><thead><tr><th>Local</th><th>Correo</th><th>RUC</th><th>Solicitud</th><th>Acciones</th></tr></thead><tbody>{items.map(item => <tr key={item.id}><td><strong>{item.name || item.venue_name || 'Sin nombre'}</strong></td><td>{item.email || '—'}</td><td>{item.ruc || '—'}</td><td>{formatDate(item.created_at)}</td><td><div className="adm-row-actions"><button type="button" onClick={() => onDecision(item, 'approve')}>Aprobar</button><button type="button" className="danger" onClick={() => onDecision(item, 'reject')}>Rechazar</button></div></td></tr>)}</tbody></table></div>{!items.length && <Empty title="No hay solicitudes pendientes" detail="Las nuevas solicitudes de locales aparecerán aquí." />}</>}</div>;
}

// ---------- Diálogos de detalle y decisiones con motivo ----------
export function DetailDialog({ item, loading, error, onClose, onBlock }) {
  return <div className="adm-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}><section className="adm-dialog" role="dialog" aria-modal="true" aria-labelledby="adm-detail-title">
    <div className="adm-dialog-head"><div><div className="adm-eyebrow">Detalle de cuenta</div><h2 id="adm-detail-title">{item?.name || item?.venue_name || 'Cuenta'}</h2></div><button type="button" className="adm-close" aria-label="Cerrar" onClick={onClose}>×</button></div>
    {loading && <Loading />}{error && <ErrorMessage text={error} />}
    {!loading && !error && item && <><div className="adm-detail-grid"><div><span>Tipo</span><strong>{item.type === 'venue' ? 'Local' : 'Comensal'}</strong></div><div><span>Estado</span><Status value={item.status} /></div><div><span>Correo</span><strong>{item.email || '—'}</strong></div><div><span>Teléfono</span><strong>{item.phone || '—'}</strong></div>{item.ruc && <div><span>RUC</span><strong>{item.ruc}</strong></div>}<div><span>Registro</span><strong>{formatDate(item.created_at)}</strong></div></div>
      {item.blocks?.length > 0 && <div className="adm-history"><h3>Historial de bloqueos</h3><ul>{item.blocks.map((block, index) => <li key={block.id || index}><strong>Bloqueo · {formatDate(block.created_at)}</strong><p>{block.reason || 'Sin motivo registrado'}</p>{block.lifted_at && <><strong>Reactivación · {formatDate(block.lifted_at)}</strong><p>{block.lift_reason || 'Sin motivo registrado'}</p></>}</li>)}</ul></div>}
      {['active', 'blocked'].includes(item.status) && <div className="adm-dialog-actions"><button type="button" className={`adm-button ${item.status === 'active' ? 'adm-button--danger' : 'adm-button--primary'}`} onClick={() => onBlock(item)}>{item.status === 'active' ? 'Bloquear cuenta' : 'Reactivar cuenta'}</button></div>}</>}
  </section></div>;
}

export function DecisionDialog({ target, action, reason, onReason, busy, error, onClose, onSubmit }) {
  const labels = { block: 'Bloquear cuenta', unblock: 'Reactivar cuenta', approve: 'Aprobar solicitud', reject: 'Rechazar solicitud' };
  const required = action !== 'approve';
  const warning = action === 'block' ? 'La cuenta no podrá iniciar sesión hasta ser reactivada.' : action === 'approve' ? 'El local podrá iniciar sesión después de la aprobación.' : action === 'reject' ? 'La solicitud quedará rechazada.' : 'La cuenta podrá volver a iniciar sesión.';
  return <div className="adm-backdrop" onMouseDown={e => { if (e.target === e.currentTarget && !busy) onClose(); }}><form className="adm-dialog adm-dialog--small" role="dialog" aria-modal="true" aria-labelledby="adm-decision-title" onSubmit={e => { e.preventDefault(); onSubmit(); }}>
    <div className="adm-dialog-head"><h2 id="adm-decision-title">{labels[action]}</h2><button type="button" className="adm-close" aria-label="Cerrar" disabled={busy} onClick={onClose}>×</button></div>
    <p>{warning} <strong>{target?.name || target?.venue_name || ''}</strong></p>
    <label className="adm-reason">Motivo {required ? '(obligatorio)' : '(opcional)'}<textarea rows={4} value={reason} onChange={e => onReason(e.target.value)} maxLength={200} required={required} placeholder="Escribe un motivo claro…" /><small>{reason.length}/200 caracteres</small></label>
    {error && <ErrorMessage text={error} />}
    <div className="adm-dialog-actions"><button type="button" className="adm-button adm-button--secondary" disabled={busy} onClick={onClose}>Cancelar</button><button type="submit" disabled={busy || (required && !reason.trim())} className={`adm-button ${action === 'block' || action === 'reject' ? 'adm-button--danger' : 'adm-button--primary'}`}>{busy ? 'Guardando…' : labels[action]}</button></div>
  </form></div>;
}
