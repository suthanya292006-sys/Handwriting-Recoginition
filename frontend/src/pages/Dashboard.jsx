import { ArrowRight, Clock3, FileImage, Keyboard, ScanLine, ShieldCheck, Sparkles } from 'lucide-react'

const timeAgo = (value) => {
  const minutes = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000))
  if (minutes < 1) return 'Just now'
  if (minutes < 60) return `${minutes} min ago`
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`
  return new Date(value).toLocaleDateString()
}

export default function Dashboard({ status, history, totalPredictions, onNavigate }) {
  const modelStatus = status?.runtime_available
    ? (status.model_cached ? 'Ready to recognize' : 'Downloads on first use')
    : 'Setup required'
  const latest = history.slice(0, 5)
  return <div className="page-stack">
    <section className="welcome-banner">
      <div className="welcome-copy"><span className="eyebrow light"><Sparkles size={13} /> YOUR AI WORKSPACE</span>
        <h2>Every mark tells<br />a <span>story.</span></h2><p>Read handwritten digits and words with a pretrained handwriting OCR model running locally.</p>
        <button className="button button-white" onClick={() => onNavigate('recognize')}>Start recognizing <ArrowRight size={16} /></button>
      </div>
      <div className="banner-art" aria-hidden="true"><div className="orbit orbit-one" /><div className="orbit orbit-two" />
        <div className="art-letter">Aa<span>.</span></div><span className="art-pill pill-top"><ScanLine size={14} /> Handwritten text</span><span className="art-pill pill-bottom">TrOCR <span>·</span> Local model</span>
      </div>
    </section>
    <section className="stat-grid">
      <article className="stat-card"><span className="stat-icon blue"><ScanLine size={18} /></span><span className="stat-label">Total predictions</span><strong>{totalPredictions}</strong><small>Saved in your local history</small></article>
      <article className="stat-card"><span className="stat-icon violet"><Sparkles size={18} /></span><span className="stat-label">Handwriting OCR</span><strong className="status-value">{modelStatus}</strong><small>{status?.runtime_available ? status.model_id : 'Install backend requirements to enable OCR'}</small></article>
      <article className="stat-card"><span className="stat-icon green"><ShieldCheck size={18} /></span><span className="stat-label">Recognition modes</span><strong>2</strong><small>Digits and handwritten words</small></article>
    </section>
    <section className="dashboard-grid">
      <article className="panel mode-panel"><div className="section-heading"><div><h3>Recognition modes</h3><p>Choose how you’d like to get started.</p></div><span className="soft-tag">2 available</span></div>
        <div className="mode-cards">
          <button className="mode-card" onClick={() => onNavigate('recognize')}><span className="mode-symbol digit-symbol">123</span><span className="mode-card-content"><strong>Digit recognition</strong><small>Identify handwritten digits 0–9</small></span><Keyboard size={17} className="mode-arrow" /></button>
          <button className="mode-card" onClick={() => onNavigate('recognize')}><span className="mode-symbol alpha-symbol">Ab</span><span className="mode-card-content"><strong>Word recognition</strong><small>Read handwritten words and text lines</small></span><FileImage size={17} className="mode-arrow" /></button>
        </div>
        <div className="unsupported-note"><span className="info-mark">i</span><span>{status?.model_cached ? 'The handwritten TrOCR model is cached locally and runs on this computer.' : 'The handwritten TrOCR model downloads on the first recognition request. An internet connection is needed for that first download.'}</span></div>
      </article>
      <article className="panel recent-panel"><div className="section-heading"><div><h3>Recent predictions</h3><p>Your latest recognition activity.</p></div><button className="text-link" onClick={() => onNavigate('history')}>View all <ArrowRight size={14} /></button></div>
        {latest.length ? <div className="recent-list">{latest.map((item) => <div className="recent-row" key={item.id}><span className="recent-char">{item.label}</span><span className="recent-detail"><strong>{item.mode === 'digit' ? 'Digits recognized' : 'Word recognized'}</strong><small>{timeAgo(item.created_at)}</small></span><span className="confidence-mini">{(item.confidence * 100).toFixed(1)}%</span></div>)}</div>
          : <div className="empty-recent"><span className="empty-icon"><Clock3 size={19} /></span><strong>No predictions yet</strong><span>Recognized text will show up here.</span></div>}
      </article>
    </section>
  </div>
}
