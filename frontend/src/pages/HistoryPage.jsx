import { useEffect, useState } from 'react'
import { Search, Trash2 } from 'lucide-react'

export default function HistoryPage({ items, total, onSearch, onClear, loading, error }) {
  const [query, setQuery] = useState('')
  const [mode, setMode] = useState('')
  useEffect(() => {
    const timeout = setTimeout(() => onSearch({ q: query, mode }), 250)
    return () => clearTimeout(timeout)
  }, [query, mode, onSearch])
  return <section className="panel history-panel">
    <div className="section-heading"><div><h3>All predictions</h3><p>Up to 200 matching results, newest first.</p></div><button className="button button-quiet danger-button" onClick={onClear} disabled={!total}><Trash2 size={15} /> Clear history</button></div>
    <div className="history-filters"><label className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search recognized text…" aria-label="Search history" /></label><select value={mode} onChange={(event) => setMode(event.target.value)} aria-label="Filter by recognition mode"><option value="">All modes</option><option value="digit">Digits</option><option value="word">Words</option></select></div>
    {error && <div className="error-message">{error}</div>}
    {loading ? <div className="history-empty">Loading history…</div> : items.length ? <div className="history-table-wrap"><table className="history-table"><thead><tr><th>RECOGNIZED TEXT</th><th>MODE</th><th>CONFIDENCE</th><th>IMAGE</th><th>DATE</th></tr></thead><tbody>{items.map((item) => <tr key={item.id}><td><span className="table-label">{item.label}</span></td><td><span className="mode-pill">{item.mode === 'digit' ? 'Digits' : item.mode === 'word' ? 'Word' : 'Letter'}</span></td><td><strong>{(item.confidence * 100).toFixed(2)}%</strong></td><td><img className="history-thumbnail" src={item.image_data} alt={`${item.label} prediction`} /></td><td>{new Date(item.created_at).toLocaleString()}</td></tr>)}</tbody></table></div> : <div className="history-empty"><strong>No predictions found</strong><span>Recognized text will appear here.</span></div>}
  </section>
}
