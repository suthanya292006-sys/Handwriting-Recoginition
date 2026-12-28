import { useCallback, useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import Sidebar from './components/Sidebar.jsx'
import Header from './components/Header.jsx'
import Dashboard from './pages/Dashboard.jsx'
import RecognizePage from './pages/RecognizePage.jsx'
import HistoryPage from './pages/HistoryPage.jsx'
import { api } from './services/api.js'

export default function App() {
  const [page, setPage] = useState('dashboard')
  const [status, setStatus] = useState(null)
  const [apiOnline, setApiOnline] = useState(false)
  const [history, setHistory] = useState([])
  const [historyTotal, setHistoryTotal] = useState(0)
  const [historyError, setHistoryError] = useState('')
  const [historyLoading, setHistoryLoading] = useState(false)
  const [mobileMenu, setMobileMenu] = useState(false)

  const loadStatus = useCallback(async () => {
    try {
      const data = await api.status()
      setStatus(data)
      setApiOnline(true)
    } catch {
      setApiOnline(false)
    }
  }, [])
  const loadHistory = useCallback(async (filters = {}) => {
    setHistoryLoading(true)
    setHistoryError('')
    try {
      const data = await api.history(filters)
      setHistory(data.items)
      setHistoryTotal(data.total)
    } catch (error) {
      setHistoryError(error.message)
    } finally {
      setHistoryLoading(false)
    }
  }, [])
  useEffect(() => {
    loadStatus()
    loadHistory()
  }, [loadStatus, loadHistory])
  const navigate = (nextPage) => { setPage(nextPage); setMobileMenu(false) }
  const refreshData = () => { loadStatus(); loadHistory() }
  const clearHistory = async () => {
    if (!window.confirm('Clear all saved prediction history? This cannot be undone.')) return
    try { await api.clearHistory(); await loadHistory() } catch (error) { setHistoryError(error.message) }
  }
  return <div className="app-shell">
    <div className={`mobile-overlay ${mobileMenu ? 'visible' : ''}`} onClick={() => setMobileMenu(false)} />
    <div className={`sidebar-wrap ${mobileMenu ? 'open' : ''}`}><Sidebar page={page} onNavigate={navigate} apiOnline={apiOnline} /></div>
    <main className="main-content"><button className="mobile-menu-button" aria-label="Toggle navigation" onClick={() => setMobileMenu(!mobileMenu)}>{mobileMenu ? <X size={20} /> : <Menu size={20} />}</button><Header page={page} />
      <div className="page-content">{page === 'dashboard' && <Dashboard status={status} history={history} totalPredictions={historyTotal} onNavigate={navigate} />}
        {page === 'recognize' && <RecognizePage onRecognized={refreshData} modelCached={status?.model_cached} runtimeAvailable={status?.runtime_available} />}
        {page === 'history' && <HistoryPage items={history} onSearch={loadHistory} onClear={clearHistory} loading={historyLoading} error={historyError} total={historyTotal} />}
      </div>
      <footer className="app-footer"><span>INKWISE <span className="footer-dot">·</span> HANDWRITTEN OCR</span><span>Digit and word recognition <span className="footer-dot">·</span> Runs locally</span></footer>
    </main>
  </div>
}
