const API_BASE = import.meta.env.VITE_API_URL || 'http://127.0.0.1:5000/api'

async function request(path, options) {
  let response
  try {
    response = await fetch(`${API_BASE}${path}`, options)
  } catch {
    throw new Error('Cannot connect to the backend. Start the Flask API and try again.')
  }
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.error || `Request failed (${response.status}).`)
  return data
}

export const api = {
  health: () => request('/health'),
  status: () => request('/model/status'),
  history: (filters = {}) => {
    const params = new URLSearchParams(filters)
    return request(`/history?${params}`)
  },
  clearHistory: () => request('/history/clear', { method: 'POST' }),
  recognize: (mode, blob, filename = 'drawing.png') => {
    const form = new FormData()
    form.append('image', blob, filename)
    return request(`/recognize/${mode}`, { method: 'POST', body: form })
  },
}
