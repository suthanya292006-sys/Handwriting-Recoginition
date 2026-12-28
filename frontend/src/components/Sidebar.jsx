import { Activity, Clock3, House, ScanLine, Sparkles } from 'lucide-react'

const links = [
  { id: 'dashboard', label: 'Overview', icon: House },
  { id: 'recognize', label: 'Recognition', icon: ScanLine },
  { id: 'history', label: 'History', icon: Clock3 },
]

export default function Sidebar({ page, onNavigate, apiOnline }) {
  return <aside className="sidebar">
    <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); onNavigate('dashboard') }}>
      <span className="brand-icon"><Sparkles size={19} /></span><span>inkwise<span className="brand-dot">.</span></span>
    </a>
    <p className="nav-caption">WORKSPACE</p>
    <nav>{links.map(({ id, label, icon: Icon }) =>
      <button key={id} className={`nav-link ${page === id ? 'active' : ''}`} onClick={() => onNavigate(id)}>
        <Icon size={18} strokeWidth={1.8} /><span>{label}</span>{id === 'recognize' && <span className="nav-badge">AI</span>}
      </button>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="service-card">
        <div className="service-heading"><Activity size={15} /> API status</div>
        <div className="service-state"><span className={`status-dot ${apiOnline ? 'online' : ''}`} />{apiOnline ? 'Connected' : 'Disconnected'}</div>
      </div>
      <div className="sidebar-foot">Handwriting intelligence<br /><span>Built for clear thinking.</span></div>
    </div>
  </aside>
}
