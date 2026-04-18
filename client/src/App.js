import React, { useState, useEffect, createContext, useContext, useCallback } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useNavigate, useLocation, useParams } from 'react-router-dom';
import {
  LayoutDashboard, Banknote, FolderKanban, Building2, TrendingUp,
  CreditCard, Database, Users, ShieldCheck, LogOut, BarChart2,
  Pencil, Trash2, X, Plus, ChevronRight, AlertCircle, CheckCircle2,
  Clock, XCircle, ArrowUpCircle, ArrowDownCircle, Wallet, Network,
  Table2, Eye, Settings2, ChevronDown, Upload, FileUp
} from 'lucide-react';
import './App.css';

const API = '';
const AuthCtx = createContext();
const useAuth = () => useContext(AuthCtx);

async function api(url, opts = {}) {
  const res = await fetch(API + url, { ...opts, credentials: 'include', headers: { 'Content-Type': 'application/json', ...opts.headers } });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Помилка');
  return data;
}

// ════════ AUTH PROVIDER ════════
function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => { api('/api/auth/me').then(d => setUser(d.user)).catch(() => {}).finally(() => setLoading(false)); }, []);
  const login = async (email, password) => { const d = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }); setUser(d.user); };
  const register = async (data) => { const d = await api('/api/auth/register', { method: 'POST', body: JSON.stringify(data) }); setUser(d.user); };
  const logout = async () => { await api('/api/auth/logout', { method: 'POST' }); setUser(null); };
  const switchCompany = async (id) => { await api('/api/auth/switch-company', { method: 'POST', body: JSON.stringify({ companyId: id }) }); const d = await api('/api/auth/me'); setUser(d.user); };
  if (loading) return <div className="loading">Завантаження...</div>;
  return <AuthCtx.Provider value={{ user, login, register, logout, switchCompany }}>{children}</AuthCtx.Provider>;
}

// ════════ LOGIN ════════
function LoginPage() {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [error, setError] = useState('');
  const nav = useNavigate();
  const handleSubmit = async (e) => { e.preventDefault(); try { await login(email, password); nav('/'); } catch (err) { setError(err.message); } };
  return (
    <div className="login-page">
      <div className="login-box">
        <div className="logo"><BarChart2 size={48} strokeWidth={1.5} /></div>
        <h1><span className="blue">Fin</span>sight</h1>
        <p className="sub">Система обліку доходів та витрат</p>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="fg"><label>Email</label><input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="olena@techsolutions.com" required/></div>
          <div className="fg"><label>Пароль</label><input type="password" value={password} onChange={e=>setPassword(e.target.value)} required/></div>
          <button className="btn primary full" type="submit">Увійти</button>
        </form>
        <p className="hint">Демо: будь-який email з БД + пароль: password123</p>
        <p className="hint" style={{marginTop:12}}>Немає акаунту? <Link to="/register" style={{color:'var(--primary)'}}>Зареєструватись</Link></p>
      </div>
    </div>
  );
}

// ════════ REGISTER ════════
function RegisterPage() {
  const { register } = useAuth();
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', password: '', confirmPassword: '', companyName: '' });
  const [error, setError] = useState('');
  const nav = useNavigate();
  const set = (k) => (e) => setF(prev => ({ ...prev, [k]: e.target.value }));
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (f.password !== f.confirmPassword) return setError('Паролі не співпадають');
    if (f.password.length < 6) return setError('Пароль — мінімум 6 символів');
    try { await register({ firstName: f.firstName, lastName: f.lastName, email: f.email, password: f.password, companyName: f.companyName }); nav('/'); }
    catch (err) { setError(err.message); }
  };
  return (
    <div className="login-page">
      <div className="login-box" style={{width:460}}>
        <div className="logo"><BarChart2 size={40} strokeWidth={1.5} /></div>
        <h1><span className="blue">Fin</span>sight</h1>
        <p className="sub">Створіть акаунт</p>
        {error && <div className="alert error">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 16px'}}>
            <div className="fg"><label>Ім'я</label><input value={f.firstName} onChange={set('firstName')} placeholder="Олена" required/></div>
            <div className="fg"><label>Прізвище</label><input value={f.lastName} onChange={set('lastName')} placeholder="Коваль" required/></div>
          </div>
          <div className="fg"><label>Email</label><input type="email" value={f.email} onChange={set('email')} placeholder="olena@company.com" required/></div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'0 16px'}}>
            <div className="fg"><label>Пароль</label><input type="password" value={f.password} onChange={set('password')} placeholder="мін. 6 символів" required/></div>
            <div className="fg"><label>Повторіть пароль</label><input type="password" value={f.confirmPassword} onChange={set('confirmPassword')} required/></div>
          </div>
          <div className="fg"><label>Назва компанії <span style={{color:'var(--text2)',fontSize:'12px'}}>(необов'язково)</span></label><input value={f.companyName} onChange={set('companyName')} placeholder="Моя компанія"/></div>
          <button className="btn primary full" type="submit">Зареєструватись</button>
        </form>
        <p className="hint" style={{marginTop:12}}>Вже є акаунт? <Link to="/login" style={{color:'var(--primary)'}}>Увійти</Link></p>
      </div>
    </div>
  );
}

// ════════ SIDEBAR ════════
function Sidebar() {
  const { user, logout, switchCompany } = useAuth();
  const loc = useLocation();
  if (!user) return null;
  const isAdmin = ['Owner', 'Admin'].includes(user.role);
  const isOperator = ['Owner', 'Admin', 'Operator'].includes(user.role);
  const isGuest = user.role === 'Guest';
  const links = [
    { to: '/', icon: <LayoutDashboard size={18} />, label: 'Дашборд' },
    { to: '/transactions', icon: <Banknote size={18} />, label: 'Транзакції' },
    { to: '/projects', icon: <FolderKanban size={18} />, label: 'Проєкти' },
    ...(!isGuest ? [{ to: '/vendors', icon: <Building2 size={18} />, label: 'Постачальники' }] : []),
    { to: '/reports', icon: <TrendingUp size={18} />, label: 'Звіти' },
    ...(isOperator ? [
      { to: '/subscriptions', icon: <CreditCard size={18} />, label: 'Підписка' },
    ] : []),
    ...(isAdmin ? [
      { to: '/tables', icon: <Database size={18} />, label: 'Таблиці БД' },
      { to: '/schema', icon: <Network size={18} />, label: 'Схема БД' },
      { to: '/users', icon: <Users size={18} />, label: 'Користувачі' },
      { to: '/audit', icon: <ShieldCheck size={18} />, label: 'Аудит' },
    ] : []),
  ];
  return (
    <div className="sidebar">
      <div className="brand"><BarChart2 size={22} strokeWidth={2} /> <span><span className="blue">Fin</span>sight</span></div>
      <nav>{links.map(l => <Link key={l.to} to={l.to} className={loc.pathname === l.to || (l.to !== '/' && loc.pathname.startsWith(l.to)) ? 'active' : ''}>{l.icon} {l.label}</Link>)}</nav>
      <div className="user-info">
        {user.companies?.length > 0 && <select value={user.currentCompanyId||''} onChange={e=>switchCompany(e.target.value)}>
          {user.companies.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>}
        <div className="name">{user.firstName} {user.lastName}</div>
        <div className="role">{user.role}</div>
        <button onClick={logout} className="logout-btn"><LogOut size={14} /> Вийти</button>
      </div>
    </div>
  );
}

// ════════ DASHBOARD ════════
function DashboardPage() {
  const [data, setData] = useState(null);
  useEffect(() => { api('/api/dashboard').then(setData).catch(console.error); }, []);
  if (!data?.stats) return <div className="main"><p>Завантаження...</p></div>;
  const s = data.stats;
  const fmt = n => Number(n||0).toLocaleString('uk-UA', { minimumFractionDigits: 2 });
  return (
    <div className="main">
      <h1 className="page-title">Дашборд</h1>
      <div className="stats">
        <div className="stat-card"><div className="label">Доходи</div><div className="value green">₴{fmt(s.totalIncome)}</div></div>
        <div className="stat-card"><div className="label">Витрати</div><div className="value red">₴{fmt(s.totalExpenses)}</div></div>
        <div className="stat-card"><div className="label">Баланс</div><div className="value blue">₴{fmt(s.balance)}</div></div>
        <div className="stat-card"><div className="label">Транзакцій</div><div className="value">{s.completedCount} / {s.totalCount}</div></div>
      </div>
      {data.subscription && <div className="card">
        <h2>Підписка: {data.subscription.plan_name}</h2>
        <div className="progress-wrap"><div className="progress-label">Токени: {Number(data.subscription.usedTokens).toLocaleString()} / {Number(data.subscription.token_limit).toLocaleString()}</div>
        <div className="progress"><div className="progress-bar" style={{width: Math.min(100, (data.subscription.usedTokens/data.subscription.token_limit*100))+'%', background: data.subscription.usedTokens/data.subscription.token_limit > 0.8 ? '#ef4444' : '#3b82f6'}}></div></div></div>
      </div>}
      <div className="grid-2">
        <div className="card"><h2>Динаміка по місяцях</h2><table><thead><tr><th>Місяць</th><th>Доходи</th><th>Витрати</th></tr></thead>
          <tbody>{data.monthly.map(m=><tr key={m.month}><td>{m.month}</td><td className="green">₴{fmt(m.income)}</td><td className="red">₴{fmt(m.expenses)}</td></tr>)}</tbody></table></div>
        <div className="card"><h2>ТОП категорії</h2><table><thead><tr><th>Категорія</th><th>Сума</th><th>Кіл-ть</th></tr></thead>
          <tbody>{data.topCategories.map(c=><tr key={c.category}><td>{c.category}</td><td>₴{fmt(c.total)}</td><td>{c.cnt}</td></tr>)}</tbody></table></div>
      </div>
      <div className="card"><h2>Останні транзакції</h2><table><thead><tr><th>Дата</th><th>Тип</th><th>Категорія</th><th>Сума</th><th>Статус</th></tr></thead>
        <tbody>{data.recent.map(t=><tr key={t.id}><td>{t.date?.substring(0,10)}</td><td><span className={`badge ${t.type==='Income'?'badge-green':'badge-red'}`}>{t.type}</span></td>
          <td>{t.category}</td><td>₴{fmt(t.amount)}</td><td><span className={`badge badge-${t.status==='Completed'?'green':t.status==='Pending'?'yellow':'red'}`}>{t.status}</span></td></tr>)}</tbody></table></div>
    </div>
  );
}

const PAGE_SIZE = 15;

// ════════ TRANSACTIONS ════════
function TransactionsPage() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [projects, setProjects] = useState([]);
  const [vendors, setVendors] = useState([]);
  const { user } = useAuth();
  const canEdit = ['Owner', 'Admin', 'Operator'].includes(user?.role);
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const load = useCallback(async () => {
    const params = new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([,v])=>v)));
    params.set('limit', PAGE_SIZE);
    params.set('offset', (page - 1) * PAGE_SIZE);
    const data = await api('/api/transactions?' + params);
    // handle both new {rows, total} format and old array format
    if (Array.isArray(data)) {
      setRows(data);
      setTotal(data.length);
    } else {
      setRows(data.rows || []);
      setTotal(data.total || 0);
    }
  }, [filters, page]);

  useEffect(() => { setPage(1); }, [filters]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api('/api/projects').then(setProjects); api('/api/vendors').then(setVendors); }, []);

  const fmt = n => Number(n||0).toLocaleString('uk-UA', { minimumFractionDigits: 2 });
  const handleSave = async (formData) => {
    if (editItem) await api(`/api/transactions/${editItem.id}`, { method: 'PUT', body: JSON.stringify(formData) });
    else await api('/api/transactions', { method: 'POST', body: JSON.stringify(formData) });
    setShowForm(false); setEditItem(null); load();
  };
  const handleDelete = async (id) => { if (window.confirm('Видалити?')) { await api(`/api/transactions/${id}`, { method: 'DELETE' }); load(); } };

  return (
    <div className="main">
      <div className="page-header"><h1>Транзакції</h1>{canEdit && <div style={{display:'flex',gap:8}}><button className="btn primary" onClick={()=>{setEditItem(null);setShowForm(true)}}><Plus size={16}/> Додати</button><button className="btn" onClick={()=>navigate('/import')}><FileUp size={16}/> Імпорт CSV</button></div>}</div>
      <div className="filters">
        <select value={filters.type||''} onChange={e=>setFilters({...filters,type:e.target.value})}><option value="">Всі типи</option><option value="Income">Income</option><option value="Expense">Expense</option></select>
        <select value={filters.status||''} onChange={e=>setFilters({...filters,status:e.target.value})}><option value="">Всі статуси</option><option value="Completed">Completed</option><option value="Pending">Pending</option><option value="Cancelled">Cancelled</option></select>
        <input type="date" value={filters.dateFrom||''} onChange={e=>setFilters({...filters,dateFrom:e.target.value})} placeholder="Від"/>
        <input type="date" value={filters.dateTo||''} onChange={e=>setFilters({...filters,dateTo:e.target.value})} placeholder="До"/>
        <input placeholder="Пошук..." value={filters.search||''} onChange={e=>setFilters({...filters,search:e.target.value})}/>
      </div>
      {showForm && <TxForm item={editItem} projects={projects} vendors={vendors} onSave={handleSave} onCancel={()=>{setShowForm(false);setEditItem(null)}}/>}
      <div className="card">
        <table><thead><tr><th>Дата</th><th>Тип</th><th>Категорія</th><th>Сума</th><th>Проєкт</th><th>Вендор</th><th>Статус</th>{canEdit&&<th>Дії</th>}</tr></thead>
          <tbody>{rows.map(t=><tr key={t.id}><td>{t.date?.substring(0,10)}</td><td><span className={`badge ${t.type==='Income'?'badge-green':'badge-red'}`}>{t.type}</span></td>
            <td>{t.category}</td><td>₴{fmt(t.amount)}</td><td>{t.project_name||'—'}</td><td>{t.vendor_name||'—'}</td>
            <td><span className={`badge badge-${t.status==='Completed'?'green':t.status==='Pending'?'yellow':'red'}`}>{t.status}</span></td>
            {canEdit&&<td className="actions"><button className="btn-sm" onClick={()=>{setEditItem(t);setShowForm(true)}}><Pencil size={13}/></button><button className="btn-sm danger" onClick={()=>handleDelete(t.id)}><Trash2 size={13}/></button></td>}</tr>)}
          </tbody>
        </table>
        {rows.length===0&&<p className="empty">Немає транзакцій</p>}
        {totalPages > 1 && (
          <div className="pagination">
            <button className="btn-sm" onClick={()=>setPage(1)} disabled={page===1}>«</button>
            <button className="btn-sm" onClick={()=>setPage(p=>Math.max(1,p-1))} disabled={page===1}>‹</button>
            {Array.from({length:totalPages},(_, i)=>i+1).filter(p=>p===1||p===totalPages||Math.abs(p-page)<=1).reduce((acc,p,i,arr)=>{
              if(i>0&&p-arr[i-1]>1) acc.push(<span key={`e${p}`} className="pag-ellipsis">…</span>);
              acc.push(<button key={p} className={`btn-sm${page===p?' pag-active':''}`} onClick={()=>setPage(p)}>{p}</button>);
              return acc;
            },[])}
            <button className="btn-sm" onClick={()=>setPage(p=>Math.min(totalPages,p+1))} disabled={page===totalPages}>›</button>
            <button className="btn-sm" onClick={()=>setPage(totalPages)} disabled={page===totalPages}>»</button>
            <span className="pag-info">{(page-1)*PAGE_SIZE+1}–{Math.min(page*PAGE_SIZE,total)} з {total}</span>
          </div>
        )}
      </div>
    </div>
  );
}

function TxForm({ item, projects, vendors, onSave, onCancel }) {
  const [f, setF] = useState(item || { type:'Expense', date:new Date().toISOString().substring(0,10), category:'', amount:'', status:'Completed', source:'Manual', description:'', project_id:'', vendor_id:'' });
  return (
    <div className="card form-card">
      <h2>{item ? 'Редагувати' : 'Нова транзакція'}</h2>
      <div className="form-grid">
        <div className="fg"><label>Тип</label><select value={f.type} onChange={e=>setF({...f,type:e.target.value})}><option value="Income">Income (Дохід)</option><option value="Expense">Expense (Витрата)</option></select></div>
        <div className="fg"><label>Дата</label><input type="date" value={f.date?.substring(0,10)||''} onChange={e=>setF({...f,date:e.target.value})}/></div>
        <div className="fg"><label>Категорія</label><input value={f.category} onChange={e=>setF({...f,category:e.target.value})} placeholder="Software Development"/></div>
        <div className="fg"><label>Сума (₴)</label><input type="number" step="0.01" value={f.amount} onChange={e=>setF({...f,amount:e.target.value})} placeholder="0.00"/></div>
        <div className="fg"><label>Статус</label><select value={f.status} onChange={e=>setF({...f,status:e.target.value})}><option value="Completed">Completed</option><option value="Pending">Pending</option><option value="Cancelled">Cancelled</option></select></div>
        <div className="fg"><label>Джерело</label><select value={f.source||'Manual'} onChange={e=>setF({...f,source:e.target.value})}><option value="Manual">Manual</option><option value="QuickBooks">QuickBooks</option><option value="CSV_Import">CSV Import</option></select></div>
        <div className="fg"><label>Проєкт</label><select value={f.project_id||''} onChange={e=>setF({...f,project_id:e.target.value})}><option value="">— Без проєкту —</option>{projects.map(p=><option key={p.id} value={p.id}>{p.project_name}</option>)}</select></div>
        <div className="fg"><label>Постачальник</label><select value={f.vendor_id||''} onChange={e=>setF({...f,vendor_id:e.target.value})}><option value="">— Без постачальника —</option>{vendors.map(v=><option key={v.id} value={v.id}>{v.vendor_name}</option>)}</select></div>
        <div className="fg full"><label>Опис</label><textarea value={f.description||''} onChange={e=>setF({...f,description:e.target.value})}/></div>
      </div>
      <div className="form-actions"><button className="btn primary" onClick={()=>onSave(f)}>Зберегти</button><button className="btn" onClick={onCancel}>Скасувати</button></div>
    </div>
  );
}

// ════════ PROJECTS ════════
function ProjectsPage() {
  const [rows, setRows] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [edit, setEdit] = useState(null);
  const { user } = useAuth();
  const canEdit = ['Owner', 'Admin', 'Operator'].includes(user?.role);
  const load = async () => { setRows(await api('/api/projects')); };
  useEffect(() => { load(); }, []);
  const fmt = n => Number(n||0).toLocaleString('uk-UA', { minimumFractionDigits: 2 });
  const handleSave = async (d) => { if (edit) await api(`/api/projects/${edit.id}`, { method:'PUT', body:JSON.stringify(d) }); else await api('/api/projects', { method:'POST', body:JSON.stringify(d) }); setShowForm(false); setEdit(null); load(); };
  const handleDelete = async (id) => { if (window.confirm('Видалити проєкт?')) { await api(`/api/projects/${id}`, { method:'DELETE' }); load(); } };
  return (
    <div className="main">
      <div className="page-header"><h1>Проєкти</h1>{canEdit && <button className="btn primary" onClick={()=>{setEdit(null);setShowForm(true)}}><Plus size={16}/> Додати</button>}</div>
      {showForm && <div className="card form-card"><h2>{edit?'Редагувати':'Новий проєкт'}</h2><ProjectForm item={edit} onSave={handleSave} onCancel={()=>{setShowForm(false);setEdit(null)}}/></div>}
      <div className="card"><table><thead><tr><th>Назва</th><th>Код</th><th>Бюджет</th><th>Витрачено</th><th>Зароблено</th><th>Статус</th>{canEdit&&<th>Дії</th>}</tr></thead>
        <tbody>{rows.map(p=><tr key={p.id}><td><strong>{p.project_name}</strong></td><td>{p.project_code||'—'}</td><td>₴{fmt(p.budget)}</td>
          <td className="red">₴{fmt(p.spent)}</td><td className="green">₴{fmt(p.earned)}</td>
          <td><span className={`badge badge-${p.status==='Active'?'green':p.status==='Completed'?'blue':'red'}`}>{p.status}</span></td>
          {canEdit&&<td className="actions"><button className="btn-sm" onClick={()=>{setEdit(p);setShowForm(true)}}><Pencil size={13}/></button><button className="btn-sm danger" onClick={()=>handleDelete(p.id)}><Trash2 size={13}/></button></td>}</tr>)}</tbody></table></div>
    </div>
  );
}
function ProjectForm({ item, onSave, onCancel }) {
  const [f, setF] = useState(item || { project_name:'', project_code:'', budget:'', status:'Active', start_date:'', end_date:'' });
  return (<><div className="form-grid">
    <div className="fg"><label>Назва</label><input value={f.project_name} onChange={e=>setF({...f,project_name:e.target.value})}/></div>
    <div className="fg"><label>Код</label><input value={f.project_code||''} onChange={e=>setF({...f,project_code:e.target.value})}/></div>
    <div className="fg"><label>Бюджет</label><input type="number" value={f.budget} onChange={e=>setF({...f,budget:e.target.value})}/></div>
    <div className="fg"><label>Статус</label><select value={f.status} onChange={e=>setF({...f,status:e.target.value})}><option>Active</option><option>Completed</option><option>Cancelled</option></select></div>
    <div className="fg"><label>Початок</label><input type="date" value={f.start_date?.substring(0,10)||''} onChange={e=>setF({...f,start_date:e.target.value})}/></div>
    <div className="fg"><label>Кінець</label><input type="date" value={f.end_date?.substring(0,10)||''} onChange={e=>setF({...f,end_date:e.target.value})}/></div>
  </div><div className="form-actions"><button className="btn primary" onClick={()=>onSave(f)}>Зберегти</button><button className="btn" onClick={onCancel}>Скасувати</button></div></>);
}

// ════════ VENDORS ════════
function VendorsPage() {
  const [rows, setRows] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [edit, setEdit] = useState(null);
  const { user } = useAuth();
  const canEdit = ['Owner', 'Admin', 'Operator'].includes(user?.role);
  const load = async () => { setRows(await api('/api/vendors')); };
  useEffect(() => { load(); }, []);
  const fmt = n => Number(n||0).toLocaleString('uk-UA', { minimumFractionDigits: 2 });
  const handleSave = async (d) => { if (edit) await api(`/api/vendors/${edit.id}`, { method:'PUT', body:JSON.stringify(d) }); else await api('/api/vendors', { method:'POST', body:JSON.stringify(d) }); setShowForm(false); setEdit(null); load(); };
  const handleDelete = async (id) => { if (window.confirm('Видалити?')) { await api(`/api/vendors/${id}`, { method:'DELETE' }); load(); } };
  return (
    <div className="main">
      <div className="page-header"><h1>Постачальники</h1>{canEdit && <button className="btn primary" onClick={()=>{setEdit(null);setShowForm(true)}}><Plus size={16}/> Додати</button>}</div>
      {showForm && <div className="card form-card"><h2>{edit?'Редагувати':'Новий постачальник'}</h2><div className="form-grid">
        <div className="fg"><label>Назва</label><input value={edit?.vendor_name||''} id="vn"/></div>
        <div className="fg"><label>Код</label><input value={edit?.vendor_code||''} id="vc"/></div>
        <div className="fg"><label>Email</label><input value={edit?.email||''} id="ve"/></div>
        <div className="fg"><label>Телефон</label><input value={edit?.phone||''} id="vp"/></div>
      </div><div className="form-actions"><button className="btn primary" onClick={()=>{const get=id=>document.getElementById(id).value;handleSave({vendor_name:get('vn'),vendor_code:get('vc'),email:get('ve'),phone:get('vp'),is_active:true})}}>Зберегти</button><button className="btn" onClick={()=>{setShowForm(false);setEdit(null)}}>Скасувати</button></div></div>}
      <div className="card"><table><thead><tr><th>Назва</th><th>Код</th><th>Email</th><th>Телефон</th><th>Витрати</th>{canEdit&&<th>Дії</th>}</tr></thead>
        <tbody>{rows.map(v=><tr key={v.id}><td><strong>{v.vendor_name}</strong></td><td>{v.vendor_code||'—'}</td><td>{v.email||'—'}</td><td>{v.phone||'—'}</td>
          <td>₴{fmt(v.totalSpent)}</td>{canEdit&&<td className="actions"><button className="btn-sm" onClick={()=>{setEdit(v);setShowForm(true)}}><Pencil size={13}/></button><button className="btn-sm danger" onClick={()=>handleDelete(v.id)}><Trash2 size={13}/></button></td>}</tr>)}</tbody></table></div>
    </div>
  );
}

// ════════ REPORTS ════════
function ReportsPage() {
  const [tab, setTab] = useState('pl');
  const [data, setData] = useState([]);
  const [cfDates, setCfDates] = useState({ startDate: new Date().getFullYear() + '-01-01', endDate: new Date().toISOString().substring(0,10) });
  const fmt = n => Number(n||0).toLocaleString('uk-UA', { minimumFractionDigits: 2 });

  useEffect(() => {
    if (tab === 'cashflow') {
      const p = new URLSearchParams(cfDates);
      api(`/api/reports/cashflow?${p}`).then(setData).catch(console.error);
    } else {
      api(`/api/reports/${tab}`).then(setData).catch(console.error);
    }
  }, [tab, cfDates]);

  const cfData = tab === 'cashflow' ? data : null;
  const tableData = tab === 'cashflow' ? (data?.monthly || []) : (Array.isArray(data) ? data : []);

  return (
    <div className="main">
      <h1 className="page-title">Звіти</h1>
      <div className="tabs">
        {[['pl','P&L по проєктах'],['monthly','По місяцях'],['cashflow','Cash Flow'],['categories','По категоріях'],['vendors','По постачальниках']].map(([k,l])=>
          <button key={k} className={`tab ${tab===k?'active':''}`} onClick={()=>setTab(k)}>{l}</button>)}
      </div>

      {tab === 'cashflow' && (
        <>
          <div className="filters" style={{marginBottom:16}}>
            <label style={{color:'var(--text2)',fontSize:13}}>Від:</label>
            <input type="date" value={cfDates.startDate} onChange={e=>setCfDates(d=>({...d,startDate:e.target.value}))} style={{width:160}}/>
            <label style={{color:'var(--text2)',fontSize:13}}>До:</label>
            <input type="date" value={cfDates.endDate} onChange={e=>setCfDates(d=>({...d,endDate:e.target.value}))} style={{width:160}}/>
          </div>
          {cfData?.totals && (
            <div className="stats" style={{marginBottom:16}}>
              <div className="stat-card"><div className="label">Надходження</div><div className="value green">₴{fmt(cfData.totals.totalInflow)}</div></div>
              <div className="stat-card"><div className="label">Видатки</div><div className="value red">₴{fmt(cfData.totals.totalOutflow)}</div></div>
              <div className="stat-card"><div className="label">Чистий Cash Flow</div><div className={`value ${Number(cfData.totals.netCashFlow)>=0?'green':'red'}`}>₴{fmt(cfData.totals.netCashFlow)}</div></div>
            </div>
          )}
        </>
      )}

      <div className="card"><table><thead><tr>
        {tab==='pl'&&<><th>Проєкт</th><th>Бюджет</th><th>Доходи</th><th>Витрати</th><th>Прибуток</th></>}
        {tab==='monthly'&&<><th>Місяць</th><th>Доходи</th><th>Витрати</th><th>Нетто</th></>}
        {tab==='cashflow'&&<><th>Місяць</th><th>Надходження</th><th>Видатки</th><th>Нетто</th><th>Баланс (наростаючий)</th></>}
        {tab==='categories'&&<><th>Категорія</th><th>Тип</th><th>Кількість</th><th>Сума</th></>}
        {tab==='vendors'&&<><th>Постачальник</th><th>Кількість</th><th>Сума</th></>}
      </tr></thead><tbody>
        {tableData.map((r,i)=><tr key={i}>
          {tab==='pl'&&<><td>{r.project_name}</td><td>₴{fmt(r.budget)}</td><td className="green">₴{fmt(r.revenue)}</td><td className="red">₴{fmt(r.expenses)}</td><td className={Number(r.profit)>=0?'green':'red'}>₴{fmt(r.profit)}</td></>}
          {tab==='monthly'&&<><td>{r.month}</td><td className="green">₴{fmt(r.income)}</td><td className="red">₴{fmt(r.expenses)}</td><td className={Number(r.net)>=0?'green':'red'}>₴{fmt(r.net)}</td></>}
          {tab==='cashflow'&&<><td>{r.month}</td><td className="green">₴{fmt(r.inflow)}</td><td className="red">₴{fmt(r.outflow)}</td><td className={Number(r.net)>=0?'green':'red'}>₴{fmt(r.net)}</td><td className={Number(r.balance)>=0?'blue':'red'} style={{fontWeight:600}}>₴{fmt(r.balance)}</td></>}
          {tab==='categories'&&<><td>{r.category}</td><td><span className={`badge ${r.type==='Income'?'badge-green':'badge-red'}`}>{r.type}</span></td><td>{r.cnt}</td><td>₴{fmt(r.total)}</td></>}
          {tab==='vendors'&&<><td>{r.vendor_name}</td><td>{r.cnt}</td><td>₴{fmt(r.total)}</td></>}
        </tr>)}
      </tbody></table>
      {tableData.length===0&&<p className="empty">Немає даних за обраний період</p>}
      </div>
    </div>
  );
}

// ════════ TABLES (DB MANAGEMENT) ════════
function TablesPage() {
  const [tables, setTables] = useState([]);
  const [selected, setSelected] = useState(null);
  const [structure, setStructure] = useState(null);
  const [tableData, setTableData] = useState(null);
  const [view, setView] = useState('list');
  const [showCreate, setShowCreate] = useState(false);
  const [newTable, setNewTable] = useState({ name: '', columns: [{ name: 'id', type: 'CHAR(36)', primaryKey: true, nullable: false, defaultVal: '' }], foreignKeys: [] });
  const [showInsert, setShowInsert] = useState(false);
  const [insertData, setInsertData] = useState({});
  const [showAddCol, setShowAddCol] = useState(false);
  const [addColData, setAddColData] = useState({ name: '', type: 'VARCHAR(255)', nullable: true, defaultVal: '' });
  const { user } = useAuth();

  const loadTables = async () => { setTables(await api('/api/tables')); };
  useEffect(() => { loadTables(); }, []);

  const selectTable = async (name) => {
    setSelected(name); setView('structure');
    const s = await api(`/api/tables/${name}/structure`);
    setStructure(s);
    const d = await api(`/api/tables/${name}/data`);
    setTableData(d);
  };

  const dropTable = async (name) => {
    if (!window.confirm(`Видалити таблицю "${name}"? Ця дія незворотна!`)) return;
    await api(`/api/tables/${name}`, { method: 'DELETE' });
    setSelected(null); setStructure(null); setTableData(null); loadTables();
  };

  const createTable = async () => {
    try {
      await api('/api/tables', { method: 'POST', body: JSON.stringify({ tableName: newTable.name, columns: newTable.columns, foreignKeys: newTable.foreignKeys }) });
      setShowCreate(false); setNewTable({ name: '', columns: [{ name: 'id', type: 'CHAR(36)', primaryKey: true, nullable: false, defaultVal: '' }], foreignKeys: [] }); loadTables();
    } catch (e) { alert(e.message); }
  };

  const addColumn = () => { setNewTable({ ...newTable, columns: [...newTable.columns, { name: '', type: 'VARCHAR(255)', primaryKey: false, nullable: true, defaultVal: '' }] }); };
  const removeColumn = (i) => { setNewTable({ ...newTable, columns: newTable.columns.filter((_, idx) => idx !== i) }); };
  const updateColumn = (i, field, val) => { const cols = [...newTable.columns]; cols[i] = { ...cols[i], [field]: val }; setNewTable({ ...newTable, columns: cols }); };

  const addFK = () => { setNewTable({ ...newTable, foreignKeys: [...newTable.foreignKeys, { column: '', refTable: '', refColumn: 'id', constraintName: '' }] }); };
  const removeFK = (i) => { setNewTable({ ...newTable, foreignKeys: newTable.foreignKeys.filter((_, idx) => idx !== i) }); };
  const updateFK = (i, field, val) => { const fks = [...newTable.foreignKeys]; fks[i] = { ...fks[i], [field]: val }; setNewTable({ ...newTable, foreignKeys: fks }); };

  const addColumnToTable = async () => {
    try {
      await api(`/api/tables/${selected}/columns`, { method: 'POST', body: JSON.stringify(addColData) });
      setShowAddCol(false); setAddColData({ name: '', type: 'VARCHAR(255)', nullable: true, defaultVal: '' });
      const s = await api(`/api/tables/${selected}/structure`); setStructure(s);
    } catch (e) { alert(e.message); }
  };

  const insertRow = async () => {
    try {
      await api(`/api/tables/${selected}/rows`, { method: 'POST', body: JSON.stringify(insertData) });
      setShowInsert(false); setInsertData({}); const d = await api(`/api/tables/${selected}/data`); setTableData(d);
    } catch (e) { alert(e.message); }
  };

  const deleteRow = async (id) => {
    if (!window.confirm('Видалити рядок?')) return;
    await api(`/api/tables/${selected}/rows/${id}`, { method: 'DELETE' });
    const d = await api(`/api/tables/${selected}/data`); setTableData(d);
  };

  return (
    <div className="main">
      <div className="page-header"><h1><Database size={22} style={{verticalAlign:'middle',marginRight:8}}/>Управління таблицями БД</h1>
        <button className="btn primary" onClick={() => setShowCreate(!showCreate)}><Plus size={16}/> Створити таблицю</button></div>

      {showCreate && <div className="card form-card">
        <h2>Створити нову таблицю</h2>
        <div className="fg"><label>Назва таблиці</label><input value={newTable.name} onChange={e => setNewTable({ ...newTable, name: e.target.value })} placeholder="my_table" /></div>
        <h3 style={{margin:'12px 0 8px'}}>Колонки:</h3>
        {newTable.columns.map((col, i) => (
          <div key={i} className="column-row">
            <input placeholder="Назва" value={col.name} onChange={e => updateColumn(i, 'name', e.target.value)} />
            <select value={col.type} onChange={e => updateColumn(i, 'type', e.target.value)}>
              {['CHAR(36)', 'VARCHAR(50)', 'VARCHAR(100)', 'VARCHAR(200)', 'VARCHAR(255)', 'TEXT', 'INT', 'SMALLINT', 'DECIMAL(18,2)', 'DECIMAL(10,2)', 'BOOLEAN', 'DATE', 'TIMESTAMP', 'JSON'].map(t => <option key={t}>{t}</option>)}
            </select>
            <label className="check-label"><input type="checkbox" checked={col.primaryKey} onChange={e => updateColumn(i, 'primaryKey', e.target.checked)} /> PK</label>
            <label className="check-label"><input type="checkbox" checked={col.nullable} onChange={e => updateColumn(i, 'nullable', e.target.checked)} /> NULL</label>
            <input placeholder="Default" value={col.defaultVal} onChange={e => updateColumn(i, 'defaultVal', e.target.value)} style={{width:'120px'}} />
            <button className="btn-sm danger" onClick={() => removeColumn(i)}><X size={13}/></button>
          </div>
        ))}
        <div className="form-actions"><button className="btn" onClick={addColumn}>+ Колонка</button></div>
        <h3 style={{margin:'16px 0 8px'}}>Зовнішні ключі (FK):</h3>
        {newTable.foreignKeys.map((fk, i) => (
          <div key={i} className="column-row">
            <input placeholder="Колонка" value={fk.column} onChange={e => updateFK(i, 'column', e.target.value)} style={{width:'130px'}} />
            <span style={{color:'#94a3b8',padding:'0 4px'}}>→</span>
            <select value={fk.refTable} onChange={e => updateFK(i, 'refTable', e.target.value)} style={{width:'150px'}}>
              <option value="">Таблиця...</option>
              {tables.map(t => <option key={t.name} value={t.name}>{t.name}</option>)}
            </select>
            <input placeholder="Поле (id)" value={fk.refColumn} onChange={e => updateFK(i, 'refColumn', e.target.value)} style={{width:'100px'}} />
            <input placeholder="Назва constraint" value={fk.constraintName} onChange={e => updateFK(i, 'constraintName', e.target.value)} style={{width:'160px'}} />
            <button className="btn-sm danger" onClick={() => removeFK(i)}><X size={13}/></button>
          </div>
        ))}
        <div className="form-actions" style={{marginTop:'8px'}}><button className="btn" onClick={addFK}>+ Зовнішній ключ</button><button className="btn primary" onClick={createTable}>Створити</button><button className="btn" onClick={() => setShowCreate(false)}>Скасувати</button></div>
      </div>}

      <div className="grid-2">
        <div className="card">
          <h2>Таблиці ({tables.length})</h2>
          <table><thead><tr><th>Назва</th><th>Рядків</th><th>Розмір</th><th>Дії</th></tr></thead>
            <tbody>{tables.map(t => <tr key={t.name} className={selected === t.name ? 'selected-row' : ''} onClick={() => selectTable(t.name)} style={{cursor:'pointer'}}>
              <td><strong>{t.name}</strong></td><td>{t.rowCount}</td><td>{t.sizeKB} KB</td>
              <td><button className="btn-sm danger" onClick={e => { e.stopPropagation(); dropTable(t.name); }}><Trash2 size={13}/></button></td>
            </tr>)}</tbody></table>
        </div>

        {selected && structure && <div className="card">
          <div className="page-header" style={{marginBottom:'12px'}}><h2><Table2 size={16} style={{verticalAlign:'middle',marginRight:6}}/>{selected}</h2>
            <div><button className={`tab ${view==='structure'?'active':''}`} onClick={()=>setView('structure')}>Структура</button>
            <button className={`tab ${view==='data'?'active':''}`} onClick={()=>setView('data')}>Дані</button></div></div>

          {view === 'structure' && <>
            <table><thead><tr><th>Поле</th><th>Тип</th><th>NULL</th><th>Ключ</th><th>Default</th></tr></thead>
              <tbody>{structure.columns.map(c => <tr key={c.name}><td><strong>{c.name}</strong></td><td>{c.type}</td><td>{c.nullable}</td>
                <td>{c.key2 && <span className={`badge badge-${c.key2==='PRI'?'blue':c.key2==='MUL'?'purple':'green'}`}>{c.key2}</span>}</td>
                <td>{c.defaultVal || '—'}</td></tr>)}</tbody></table>
            {structure.foreignKeys.length > 0 && <><h3 style={{margin:'12px 0 8px'}}>Зовнішні ключі:</h3>
              <table><thead><tr><th>Поле</th><th>→ Таблиця</th><th>→ Поле</th></tr></thead>
                <tbody>{structure.foreignKeys.map((fk,i)=><tr key={i}><td>{fk.col}</td><td>{fk.refTable}</td><td>{fk.refCol}</td></tr>)}</tbody></table></>}
            <div style={{marginTop:'12px'}}>
              <button className="btn" onClick={() => { setShowAddCol(!showAddCol); setAddColData({ name: '', type: 'VARCHAR(255)', nullable: true, defaultVal: '' }); }}>+ Додати колонку</button>
            </div>
            {showAddCol && <div className="insert-form" style={{marginTop:'10px'}}>
              <div className="column-row">
                <input placeholder="Назва колонки" value={addColData.name} onChange={e => setAddColData({...addColData, name: e.target.value})} />
                <select value={addColData.type} onChange={e => setAddColData({...addColData, type: e.target.value})}>
                  {['CHAR(36)', 'VARCHAR(50)', 'VARCHAR(100)', 'VARCHAR(200)', 'VARCHAR(255)', 'TEXT', 'INT', 'SMALLINT', 'DECIMAL(18,2)', 'DECIMAL(10,2)', 'BOOLEAN', 'DATE', 'TIMESTAMP', 'JSON'].map(t => <option key={t}>{t}</option>)}
                </select>
                <label className="check-label"><input type="checkbox" checked={addColData.nullable} onChange={e => setAddColData({...addColData, nullable: e.target.checked})} /> NULL</label>
                <input placeholder="Default" value={addColData.defaultVal} onChange={e => setAddColData({...addColData, defaultVal: e.target.value})} style={{width:'120px'}} />
              </div>
              <div className="form-actions"><button className="btn primary" onClick={addColumnToTable}>Додати</button><button className="btn" onClick={() => setShowAddCol(false)}>Скасувати</button></div>
            </div>}
          </>}

          {view === 'data' && <>
            <div style={{marginBottom:'12px'}}><button className="btn primary" onClick={()=>{setShowInsert(!showInsert);const d={};structure.columns.forEach(c=>{d[c.name]=''});setInsertData(d)}}>+ Додати рядок</button>
              <span style={{marginLeft:'12px',color:'#94a3b8',fontSize:'13px'}}>Всього: {tableData?.total} записів</span></div>
            {showInsert && <div className="insert-form">
              {structure.columns.map(c=><div key={c.name} className="insert-field">
                <label>{c.name} <span style={{color:'#64748b',fontSize:'11px'}}>({c.type})</span></label>
                <input value={insertData[c.name]||''} onChange={e=>setInsertData({...insertData,[c.name]:e.target.value})} placeholder={c.defaultVal||''}/>
              </div>)}
              <div className="form-actions"><button className="btn primary" onClick={insertRow}>Вставити</button><button className="btn" onClick={()=>setShowInsert(false)}>Скасувати</button></div>
            </div>}
            <div style={{overflowX:'auto'}}>
            <table><thead><tr>{structure.columns.map(c=><th key={c.name}>{c.name}</th>)}<th>Дії</th></tr></thead>
              <tbody>{tableData?.rows.map((r,i)=><tr key={i}>{structure.columns.map(c=><td key={c.name} style={{maxWidth:'200px',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{r[c.name]!=null?String(r[c.name]):'NULL'}</td>)}
                <td><button className="btn-sm danger" onClick={()=>deleteRow(r[structure.columns[0].name])}><Trash2 size={13}/></button></td></tr>)}</tbody></table>
            </div>
          </>}
        </div>}
      </div>
    </div>
  );
}

// ════════ SCHEMA (ERD) ════════
function SchemaPage() {
  const [tables, setTables] = useState([]);
  const [structures, setStructures] = useState({});
  const [positions, setPositions] = useState({});
  const [dragging, setDragging] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [selected, setSelected] = useState(null);
  const [showAddTable, setShowAddTable] = useState(false);
  const [newTable, setNewTable] = useState({ name: '', columns: [{ name: 'id', type: 'CHAR(36)', primaryKey: true, nullable: false }] });
  const canvasRef = React.useRef(null);

  const loadTables = async () => {
    try {
      const tbls = await api('/api/tables');
      setTables(tbls);
      const structs = {};
      const pos = {};
      let col = 0, row = 0;
      for (const t of tbls) {
        try { structs[t.name] = await api(`/api/tables/${t.name}/structure`); } catch {}
        pos[t.name] = { x: 40 + col * 300, y: 40 + row * 320 };
        col++; if (col >= 4) { col = 0; row++; }
      }
      setStructures(structs);
      setPositions(prev => {
        const merged = { ...pos };
        for (const k of Object.keys(prev)) if (merged[k]) merged[k] = prev[k];
        return merged;
      });
    } catch {}
  };

  useEffect(() => { loadTables(); }, []);

  const onMouseDown = (e, name) => {
    e.preventDefault();
    const pos = positions[name] || { x: 0, y: 0 };
    setDragging(name);
    setDragOffset({ x: e.clientX - pos.x, y: e.clientY - pos.y });
  };

  useEffect(() => {
    const onMove = (e) => {
      if (!dragging) return;
      setPositions(p => ({ ...p, [dragging]: { x: Math.max(0, e.clientX - dragOffset.x), y: Math.max(0, e.clientY - dragOffset.y) } }));
    };
    const onUp = () => setDragging(null);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => { window.removeEventListener('mousemove', onMove); window.removeEventListener('mouseup', onUp); };
  }, [dragging, dragOffset]);

  const getFKLines = () => {
    const lines = [];
    for (const [tname, struct] of Object.entries(structures)) {
      if (!struct?.foreignKeys) continue;
      for (const fk of struct.foreignKeys) {
        const from = positions[tname];
        const to = positions[fk.refTable];
        if (!from || !to) continue;
        const fromCols = structures[tname]?.columns || [];
        const fkIdx = fromCols.findIndex(c => c.name === fk.col);
        const rowH = 32;
        const headerH = 44;
        const x1 = from.x + 220;
        const y1 = from.y + headerH + fkIdx * rowH + rowH / 2;
        const x2 = to.x;
        const y2 = to.y + 60;
        const mx = (x1 + x2) / 2;
        lines.push({ x1, y1, x2, y2, mx, key: `${tname}-${fk.col}-${fk.refTable}` });
      }
    }
    return lines;
  };

  const dropTable = async (name) => {
    if (!window.confirm(`Видалити таблицю "${name}"?`)) return;
    await api(`/api/tables/${name}`, { method: 'DELETE' });
    setSelected(null);
    loadTables();
  };

  const createTable = async () => {
    try {
      await api('/api/tables', { method: 'POST', body: JSON.stringify({ tableName: newTable.name, columns: newTable.columns }) });
      setShowAddTable(false);
      setNewTable({ name: '', columns: [{ name: 'id', type: 'CHAR(36)', primaryKey: true, nullable: false }] });
      loadTables();
    } catch (e) { alert(e.message); }
  };

  const addCol = () => setNewTable(t => ({ ...t, columns: [...t.columns, { name: '', type: 'VARCHAR(255)', primaryKey: false, nullable: true }] }));
  const removeCol = (i) => setNewTable(t => ({ ...t, columns: t.columns.filter((_, idx) => idx !== i) }));
  const updateCol = (i, field, val) => setNewTable(t => { const cols = [...t.columns]; cols[i] = { ...cols[i], [field]: val }; return { ...t, columns: cols }; });

  const fkLines = getFKLines();
  const canvasW = Math.max(1400, ...Object.values(positions).map(p => p.x + 280));
  const canvasH = Math.max(800, ...Object.values(positions).map(p => p.y + 340));

  return (
    <div className="main" style={{padding:'20px 24px'}}>
      <div className="page-header">
        <h1><Network size={22} style={{verticalAlign:'middle',marginRight:8}}/>Схема бази даних</h1>
        <button className="btn primary" onClick={() => setShowAddTable(!showAddTable)}><Plus size={16}/> Створити таблицю</button>
      </div>

      {showAddTable && (
        <div className="card form-card" style={{marginBottom:16}}>
          <h2>Нова таблиця</h2>
          <div className="fg"><label>Назва</label><input value={newTable.name} onChange={e => setNewTable(t => ({ ...t, name: e.target.value }))} placeholder="table_name"/></div>
          <h3 style={{margin:'10px 0 8px'}}>Колонки:</h3>
          {newTable.columns.map((col, i) => (
            <div key={i} className="column-row">
              <input placeholder="name" value={col.name} onChange={e => updateCol(i, 'name', e.target.value)}/>
              <select value={col.type} onChange={e => updateCol(i, 'type', e.target.value)}>
                {['CHAR(36)','VARCHAR(50)','VARCHAR(100)','VARCHAR(255)','TEXT','INT','DECIMAL(18,2)','BOOLEAN','DATE','TIMESTAMP','JSON'].map(t => <option key={t}>{t}</option>)}
              </select>
              <label className="check-label"><input type="checkbox" checked={col.primaryKey} onChange={e => updateCol(i,'primaryKey',e.target.checked)}/> PK</label>
              <label className="check-label"><input type="checkbox" checked={col.nullable} onChange={e => updateCol(i,'nullable',e.target.checked)}/> NULL</label>
              <button className="btn-sm danger" onClick={() => removeCol(i)}><X size={13}/></button>
            </div>
          ))}
          <div className="form-actions">
            <button className="btn" onClick={addCol}><Plus size={14}/> Колонка</button>
            <button className="btn primary" onClick={createTable}>Створити</button>
            <button className="btn" onClick={() => setShowAddTable(false)}>Скасувати</button>
          </div>
        </div>
      )}

      <div className="schema-hint"><Eye size={13}/> Перетягуй таблиці. Лінії = зовнішні ключі.</div>

      <div className="schema-canvas" ref={canvasRef} style={{width:canvasW, height:canvasH, position:'relative'}}>
        <svg style={{position:'absolute',top:0,left:0,width:'100%',height:'100%',pointerEvents:'none',overflow:'visible'}}>
          <defs>
            <marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
              <path d="M0,0 L0,6 L8,3 z" fill="#3b82f6" opacity="0.6"/>
            </marker>
          </defs>
          {fkLines.map(l => (
            <path key={l.key}
              d={`M${l.x1},${l.y1} C${l.mx+40},${l.y1} ${l.mx-40},${l.y2} ${l.x2},${l.y2}`}
              fill="none" stroke="#3b82f6" strokeWidth="1.5" strokeOpacity="0.5"
              strokeDasharray="5,3" markerEnd="url(#arrow)"/>
          ))}
        </svg>

        {tables.map(t => {
          const pos = positions[t.name] || { x: 0, y: 0 };
          const struct = structures[t.name];
          const cols = struct?.columns || [];
          const fks = struct?.foreignKeys || [];
          const isSel = selected === t.name;
          return (
            <div key={t.name} className={`schema-table${isSel?' schema-table-sel':''}`}
              style={{left: pos.x, top: pos.y}}
              onClick={() => setSelected(isSel ? null : t.name)}>
              <div className="schema-table-header" onMouseDown={e => onMouseDown(e, t.name)}>
                <span className="schema-table-name"><Table2 size={13}/> {t.name}</span>
                <div className="schema-table-actions">
                  <span className="schema-row-count">{t.rowCount} rows</span>
                  <button className="schema-del-btn" onClick={e=>{e.stopPropagation();dropTable(t.name)}}><Trash2 size={12}/></button>
                </div>
              </div>
              <div className="schema-cols">
                {cols.map(c => (
                  <div key={c.name} className={`schema-col${c.key2==='PRI'?' schema-col-pk':fks.find(f=>f.col===c.name)?' schema-col-fk':''}`}>
                    <span className="schema-col-name">
                      {c.key2==='PRI' && <span className="schema-pk-badge">PK</span>}
                      {fks.find(f=>f.col===c.name) && <span className="schema-fk-badge">FK</span>}
                      {c.name}
                    </span>
                    <span className="schema-col-type">{c.type}</span>
                  </div>
                ))}
                {cols.length === 0 && <div className="schema-col" style={{color:'#64748b',fontStyle:'italic'}}>завантаження...</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ════════ USERS ════════
function UsersPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api('/api/users').then(setRows).catch(console.error); }, []);
  return (
    <div className="main">
      <h1 className="page-title">Користувачі</h1>
      <div className="card"><table><thead><tr><th>Ім'я</th><th>Email</th><th>Роль (система)</th><th>Роль (компанія)</th><th>Статус</th></tr></thead>
        <tbody>{rows.map(u=><tr key={u.id}><td><strong>{u.first_name} {u.last_name}</strong></td><td>{u.email}</td>
          <td><span className="badge badge-blue">{u.role}</span></td><td>{u.role_in_company||'—'}</td>
          <td><span className={`badge ${u.is_active?'badge-green':'badge-red'}`}>{u.is_active?'Активний':'Неактивний'}</span></td></tr>)}</tbody></table></div>
    </div>
  );
}

// ════════ AUDIT ════════
function AuditPage() {
  const [rows, setRows] = useState([]);
  useEffect(() => { api('/api/audit').then(setRows).catch(console.error); }, []);
  return (
    <div className="main">
      <h1 className="page-title">Журнал аудиту</h1>
      <div className="card"><table><thead><tr><th>Час</th><th>Користувач</th><th>Дія</th><th>Тип</th><th>Старі значення</th><th>Нові значення</th></tr></thead>
        <tbody>{rows.map(l=><tr key={l.id}><td style={{whiteSpace:'nowrap'}}>{l.created_at?.substring(0,19)}</td><td>{l.userName||'—'}</td>
          <td><span className={`badge badge-${l.action==='INSERT'?'green':l.action==='UPDATE'?'yellow':'red'}`}>{l.action}</span></td>
          <td>{l.entity_type}</td><td style={{maxWidth:'200px',overflow:'hidden',fontSize:'12px'}}>{l.old_values?JSON.stringify(l.old_values):'—'}</td>
          <td style={{maxWidth:'200px',overflow:'hidden',fontSize:'12px'}}>{l.new_values?JSON.stringify(l.new_values):'—'}</td></tr>)}</tbody></table></div>
    </div>
  );
}

// ════════ SUBSCRIPTIONS ════════
function SubscriptionsPage() {
  const [data, setData] = useState(null);
  useEffect(() => { api('/api/subscriptions').then(setData).catch(console.error); }, []);
  if (!data) return <div className="main"><p>Завантаження...</p></div>;
  const s = data.subscription;
  const fmt = n => Number(n||0).toLocaleString();
  return (
    <div className="main">
      <h1 className="page-title">Підписка та токени</h1>
      {s ? <div className="stats">
        <div className="stat-card"><div className="label">План</div><div className="value blue">{s.plan_name}</div></div>
        <div className="stat-card"><div className="label">Ціна</div><div className="value">${Number(s.monthly_price).toFixed(2)}/міс</div></div>
        <div className="stat-card"><div className="label">Ліміт токенів</div><div className="value">{fmt(s.token_limit)}</div></div>
        <div className="stat-card"><div className="label">Макс проєктів</div><div className="value">{s.max_projects||'∞'}</div></div>
      </div> : <div className="alert error">Немає активної підписки</div>}
      <div className="card"><h2>Використання токенів (поточний місяць)</h2>
        <table><thead><tr><th>Функція</th><th>Використано</th><th>Кількість операцій</th></tr></thead>
          <tbody>{data.usage.map(u=><tr key={u.feature_type}><td>{u.feature_type}</td><td>{fmt(u.total)}</td><td>{u.cnt}</td></tr>)}</tbody></table></div>
    </div>
  );
}

// ════════ IMPORT CSV ════════
function ImportPage() {
  const [csvText, setCsvText] = useState('');
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => setCsvText(ev.target.result);
    reader.readAsText(file, 'utf-8');
  };

  const handleImport = async () => {
    setLoading(true); setError(''); setResult(null);
    try {
      const r = await api('/api/transactions/import-csv', { method: 'POST', body: JSON.stringify({ csv: csvText }) });
      setResult(r);
    } catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };

  return (
    <div className="main">
      <div className="page-header"><h1><Upload size={20} style={{verticalAlign:'middle',marginRight:8}}/>Імпорт транзакцій CSV</h1></div>
      <div className="card form-card">
        <h2>Завантажити транзакції з CSV</h2>
        <p style={{color:'#94a3b8',marginBottom:16,fontSize:13}}>
          Обов'язкові колонки: <strong>type</strong> (Income/Expense), <strong>date</strong> (РРРР-ММ-ДД), <strong>amount</strong><br/>
          Додаткові: category, status (Completed/Pending/Cancelled), description
        </p>
        <div className="fg"><label>Файл CSV</label><input type="file" accept=".csv,.txt" onChange={handleFile} /></div>
        <div className="fg"><label>або вставте CSV-текст:</label>
          <textarea value={csvText} onChange={e=>setCsvText(e.target.value)} rows={8}
            style={{fontFamily:'monospace',fontSize:12}}
            placeholder={'type,date,category,amount,status,description\nIncome,2024-01-15,Software Development,5000,Completed,Оплата за проєкт\nExpense,2024-01-20,Office Supplies,250,Completed,'}/>
        </div>
        {error && <div className="alert error">{error}</div>}
        {result && <>
          <div className="alert" style={{background:'rgba(34,197,94,0.1)',border:'1px solid rgba(34,197,94,0.3)',color:'#4ade80',borderRadius:8,padding:'10px 14px',marginBottom:8}}>
            Успішно імпортовано: <strong>{result.imported}</strong> транзакцій{result.errors?.length > 0 ? `, помилок: ${result.errors.length}` : ''}
          </div>
          {result.errors?.length > 0 && <ul style={{color:'#f87171',fontSize:13,margin:'0 0 12px',paddingLeft:20}}>
            {result.errors.map((e,i)=><li key={i}>{e}</li>)}
          </ul>}
        </>}
        <div className="form-actions">
          <button className="btn primary" onClick={handleImport} disabled={!csvText.trim() || loading}>
            <Upload size={15}/> {loading ? 'Імпортую...' : 'Імпортувати'}
          </button>
          {result && <button className="btn" onClick={()=>{setCsvText('');setResult(null);}}>Очистити</button>}
        </div>
      </div>
    </div>
  );
}

// ════════ ROLE GUARD ════════
function RoleGuard({ allowed, children }) {
  const { user } = useAuth();
  if (!allowed.includes(user?.role)) return <Navigate to="/" />;
  return children;
}

// ════════ APP ════════
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

function AppContent() {
  const { user } = useAuth();
  if (!user) return (
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="*" element={<LoginPage />} />
    </Routes>
  );
  return (
    <div className="app-layout">
      <Sidebar />
      <Routes>
        <Route path="/" element={<DashboardPage />} />
        <Route path="/transactions" element={<TransactionsPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/vendors" element={<RoleGuard allowed={['Owner','Admin','Operator']}><VendorsPage /></RoleGuard>} />
        <Route path="/reports" element={<ReportsPage />} />
        <Route path="/subscriptions" element={<RoleGuard allowed={['Owner','Admin','Operator']}><SubscriptionsPage /></RoleGuard>} />
        <Route path="/import" element={<RoleGuard allowed={['Owner','Admin','Operator']}><ImportPage /></RoleGuard>} />
        <Route path="/tables" element={<RoleGuard allowed={['Owner','Admin']}><TablesPage /></RoleGuard>} />
        <Route path="/schema" element={<RoleGuard allowed={['Owner','Admin']}><SchemaPage /></RoleGuard>} />
        <Route path="/users" element={<RoleGuard allowed={['Owner','Admin']}><UsersPage /></RoleGuard>} />
        <Route path="/audit" element={<RoleGuard allowed={['Owner','Admin']}><AuditPage /></RoleGuard>} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </div>
  );
}

export default App;
