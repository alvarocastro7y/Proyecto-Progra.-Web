// Entrada React del administrador. Usa la API real; no mantiene datos de ejemplo.
import React, { useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import 'bootstrap/dist/css/bootstrap.min.css';
import {
  decideRequest, defaultDates, getAccount, getAccounts, getMetrics, getProfile, getRequests,
  setAccountBlocked, saveProfileName, saveProfilePassword,
} from './adminApi';
import {
  Accounts, Dashboard, DecisionDialog, DetailDialog, ErrorMessage, Heading,
  Layout, Loading, MetricFilters, Profile, Rankings, Requests, Sales, SECTIONS,
} from './adminViews';
import './admin.css';

const PAGE_SIZE = 10;

function useDebounced(value) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 300);
    return () => clearTimeout(timer);
  }, [value]);
  return debounced;
}

// ---------- Estado de navegación y filtros ----------
function AdminApp() {
  const [section, setSection] = useState(() => {
    const hash = window.location.hash.slice(1);
    return SECTIONS.includes(hash) ? hash : 'dashboard';
  });
  const [metricFilters, setMetricFilters] = useState(defaultDates);
  const [accountFilters, setAccountFilters] = useState({ type: 'diner', q: '', status: '', page: 1 });
  const search = useDebounced(accountFilters.q);
  const [metrics, setMetrics] = useState(null);
  const [metricLoading, setMetricLoading] = useState(true);
  const [metricError, setMetricError] = useState('');
  const [metricRefresh, setMetricRefresh] = useState(0);
  const [profile, setProfile] = useState(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileRefresh, setProfileRefresh] = useState(0);
  const [accounts, setAccounts] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [accountLoading, setAccountLoading] = useState(false);
  const [accountError, setAccountError] = useState('');
  const [accountRefresh, setAccountRefresh] = useState(0);
  const [requests, setRequests] = useState({ items: [], total: 0 });
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState('');
  const [requestRefresh, setRequestRefresh] = useState(0);
  const [detail, setDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState('');
  const [decision, setDecision] = useState(null);
  const [reason, setReason] = useState('');
  const [decisionBusy, setDecisionBusy] = useState(false);
  const [decisionError, setDecisionError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    const sync = () => {
      const hash = window.location.hash.slice(1);
      if (SECTIONS.includes(hash)) setSection(hash);
    };
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);

  // ---------- Lecturas: métricas, cuentas y solicitudes ----------
  useEffect(() => {
    if (section !== 'profile') return undefined;
    const controller = new AbortController();
    setProfileLoading(true); setProfileError('');
    getProfile(controller.signal)
      .then(data => setProfile(data))
      .catch(error => { if (error.name !== 'AbortError') setProfileError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setProfileLoading(false); });
    return () => controller.abort();
  }, [section, profileRefresh]);

  useEffect(() => {
    if (metricFilters.from > metricFilters.to) {
      setMetricError('La fecha inicial debe ser anterior a la fecha final.');
      setMetricLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setMetricLoading(true); setMetricError('');
    getMetrics(metricFilters, controller.signal)
      .then(data => setMetrics(data || {}))
      .catch(error => { if (error.name !== 'AbortError') setMetricError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setMetricLoading(false); });
    return () => controller.abort();
  }, [metricFilters, metricRefresh]);

  useEffect(() => {
    if (section !== 'accounts') return undefined;
    const controller = new AbortController();
    setAccountLoading(true); setAccountError('');
    getAccounts({ ...accountFilters, q: search, limit: PAGE_SIZE }, controller.signal)
      .then(data => setAccounts(data || { items: [], total: 0, page: 1, pages: 1 }))
      .catch(error => { if (error.name !== 'AbortError') setAccountError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setAccountLoading(false); });
    return () => controller.abort();
  // accountFilters.q is debounced via `search` to avoid a request on each keystroke.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section, accountFilters.type, accountFilters.status, accountFilters.page, search, accountRefresh]);

  useEffect(() => {
    const controller = new AbortController();
    setRequestLoading(true); setRequestError('');
    getRequests(controller.signal)
      .then(data => setRequests(data || { items: [], total: 0 }))
      .catch(error => { if (error.name !== 'AbortError') setRequestError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setRequestLoading(false); });
    return () => controller.abort();
  }, [requestRefresh]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = setTimeout(() => setNotice(''), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!detail && !decision) return undefined;
    const close = event => {
      if (event.key === 'Escape' && !decisionBusy) {
        if (decision) setDecision(null);
        else setDetail(null);
      }
    };
    document.addEventListener('keydown', close);
    return () => document.removeEventListener('keydown', close);
  }, [detail, decision, decisionBusy]);

  // ---------- Escrituras: bloqueo y aprobación con motivo ----------
  const openDetail = async item => {
    setDetail(item); setDetailLoading(true); setDetailError('');
    try { setDetail(await getAccount(item.id)); }
    catch (error) { setDetailError(error.message); }
    finally { setDetailLoading(false); }
  };

  const openDecision = (target, action) => {
    setDecision({ target, action }); setReason(''); setDecisionError('');
  };

  const submitDecision = async () => {
    if (!decision || decisionBusy) return;
    const { target, action } = decision;
    if (action !== 'approve' && (!reason.trim() || reason.trim().length > 200)) {
      setDecisionError('Escribe un motivo de 1 a 200 caracteres.');
      return;
    }
    setDecisionBusy(true); setDecisionError('');
    try {
      if (action === 'approve' || action === 'reject') {
        await decideRequest(target.id, action === 'approve', reason.trim());
        setRequestRefresh(value => value + 1);
      } else {
        const updated = await setAccountBlocked(target.id, action === 'block', reason.trim());
        if (detail?.id === target.id) setDetail(updated || await getAccount(target.id));
        setAccountRefresh(value => value + 1);
      }
      setDecision(null);
      setNotice({ approve: 'Solicitud aprobada.', reject: 'Solicitud rechazada.', block: 'Cuenta bloqueada.', unblock: 'Cuenta reactivada.' }[action]);
    } catch (error) { setDecisionError(error.message); }
    finally { setDecisionBusy(false); }
  };

  // ---------- Pantallas ----------
  const metricSection = ['dashboard', 'sales', 'rankings'].includes(section);
  const titles = {
    dashboard: ['Métricas', 'Tablero de ventas', 'Resumen del periodo seleccionado.'],
    sales: ['Métricas', 'Ventas por producto y franja', 'Distribución de pedidos y productos.'],
    rankings: ['Contenido', 'Ranking de ventas', 'Productos y locales ordenados por ventas.'],
  };
  const metricsView = section === 'dashboard' ? <Dashboard data={metrics || {}} />
    : section === 'sales' ? <Sales data={metrics || {}} /> : <Rankings data={metrics || {}} />;

  return <Layout section={section} onSection={setSection} requestCount={Number(requests.total) || 0}>
    {notice && <div className="adm-notice" role="status">{notice}<button type="button" aria-label="Cerrar aviso" onClick={() => setNotice('')}>×</button></div>}
    {metricSection ? <>
      <Heading group={titles[section][0]} title={titles[section][1]} description={titles[section][2]}>
        <MetricFilters filters={metricFilters} venues={metrics?.venues || []} onChange={setMetricFilters} />
      </Heading>
      {metricError && <ErrorMessage text={metricError} onRetry={() => setMetricRefresh(value => value + 1)} />}
      {metricLoading && <Loading />}
      {!metricLoading && !metricError && metricsView}
    </> : section === 'profile' ? <Profile data={profile} loading={profileLoading} error={profileError}
      onRetry={() => setProfileRefresh(value => value + 1)}
      onSaveName={async name => { const updated = await saveProfileName(name); setProfile(updated); setNotice('Nombre actualizado.'); }}
      onSavePassword={async (current, password, confirmation) => {
        const updated = await saveProfilePassword(current, password, confirmation);
        setProfile(updated); setNotice('Contraseña actualizada. Se cerraron las demás sesiones.');
      }} /> : section === 'accounts' ? <>
      <Heading group="Cuentas" title="Comensales y locales" description="Busca, consulta y administra las cuentas del sistema." />
      <Accounts filters={accountFilters} onFilters={setAccountFilters} data={accounts} loading={accountLoading} error={accountError}
        onRetry={() => setAccountRefresh(value => value + 1)} onDetail={openDetail}
        onBlock={item => openDecision(item, item.status === 'blocked' ? 'unblock' : 'block')} />
    </> : <>
      <Heading group="Cuentas" title="Solicitudes de registro" description="Revisa los locales que esperan aprobación para acceder al sistema." />
      <Requests data={requests} loading={requestLoading} error={requestError}
        onRetry={() => setRequestRefresh(value => value + 1)} onDecision={openDecision} />
    </>}
    {detail && <DetailDialog item={detail} loading={detailLoading} error={detailError} onClose={() => setDetail(null)}
      onBlock={item => openDecision(item, item.status === 'blocked' ? 'unblock' : 'block')} />}
    {decision && <DecisionDialog target={decision.target} action={decision.action} reason={reason} onReason={setReason}
      busy={decisionBusy} error={decisionError} onClose={() => setDecision(null)} onSubmit={submitDecision} />}
  </Layout>;
}

const container = document.getElementById('root');
if (container) ReactDOM.createRoot(container).render(<React.StrictMode><AdminApp /></React.StrictMode>);
