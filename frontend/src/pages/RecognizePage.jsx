import { useEffect, useRef, useState } from 'react'
import { Eraser, ImagePlus, LoaderCircle, RotateCcw, Sparkles, Upload, WandSparkles } from 'lucide-react'
import { api } from '../services/api'

const ACCEPTED = ['image/png', 'image/jpeg']

export default function RecognizePage({ onRecognized, modelCached, runtimeAvailable }) {
  const canvasRef = useRef(null)
  const drawingRef = useRef(false)
  const undoRef = useRef([])
  const inputRef = useRef(null)
  const [mode, setMode] = useState('digit')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState('')
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [hasDrawing, setHasDrawing] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d', { willReadFrequently: true })
    context.fillStyle = '#101b35'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.lineWidth = 15
    context.lineCap = 'round'
    context.lineJoin = 'round'
    context.strokeStyle = '#ffffff'
  }, [])
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  function startDrawing(event) {
    if (file) return
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    undoRef.current.push(context.getImageData(0, 0, canvas.width, canvas.height))
    if (undoRef.current.length > 15) undoRef.current.shift()
    setHasDrawing(true)
    drawingRef.current = true
    canvas.setPointerCapture(event.pointerId)
    const bounds = canvas.getBoundingClientRect()
    const x = (event.clientX - bounds.left) * canvas.width / bounds.width
    const y = (event.clientY - bounds.top) * canvas.height / bounds.height
    context.beginPath()
    context.arc(x, y, context.lineWidth / 2, 0, Math.PI * 2)
    context.fillStyle = '#ffffff'
    context.fill()
    context.beginPath()
    context.moveTo(x, y)
  }
  function draw(event) {
    if (!drawingRef.current) return
    const canvas = canvasRef.current
    const bounds = canvas.getBoundingClientRect()
    const context = canvas.getContext('2d')
    context.lineTo((event.clientX - bounds.left) * canvas.width / bounds.width, (event.clientY - bounds.top) * canvas.height / bounds.height)
    context.stroke()
  }
  function stopDrawing() { drawingRef.current = false }
  function clearCanvas() {
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    context.fillStyle = '#101b35'
    context.fillRect(0, 0, canvas.width, canvas.height)
    undoRef.current = []
    setHasDrawing(false)
    setResult(null)
    setError('')
  }
  function undo() {
    const previous = undoRef.current.pop()
    if (previous) canvasRef.current.getContext('2d').putImageData(previous, 0, 0)
    setHasDrawing(undoRef.current.length > 0)
  }
  function chooseFile(selected) {
    if (!selected) return
    if (!ACCEPTED.includes(selected.type)) {
      setError('Please choose a PNG, JPG, or JPEG image.')
      return
    }
    if (selected.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5 MB.')
      return
    }
    if (preview) URL.revokeObjectURL(preview)
    setFile(selected)
    setPreview(URL.createObjectURL(selected))
    setResult(null)
    setError('')
  }
  async function recognize() {
    setError('')
    setResult(null)
    setLoading(true)
    try {
      let blob
      let filename
      if (file) {
        blob = file
        filename = file.name
      } else {
        const canvas = canvasRef.current
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data
        let hasInk = false
        for (let i = 0; i < pixels.length; i += 4) if (pixels[i] > 40) { hasInk = true; break }
        if (!hasInk) throw new Error(`Draw ${mode === 'digit' ? 'a digit' : 'a word'} before recognizing.`)
        blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (!blob) throw new Error('Could not read the drawing canvas.')
        filename = 'drawing.png'
      }
      const prediction = await api.recognize(mode, blob, filename)
      setResult(prediction)
      onRecognized()
    } catch (recognitionError) {
      setError(recognitionError.message)
    } finally {
      setLoading(false)
    }
  }

  return <div className="page-stack">
    <section className="recognition-intro"><div><span className="eyebrow"><WandSparkles size={14} /> HANDWRITING STUDIO</span><h2>Make a mark.<br /><span>Get an answer.</span></h2><p>Draw or upload handwritten digits or words. {modelCached ? 'The OCR model is ready on this computer.' : 'The first request downloads the OCR model.'}</p></div>
      <div className="intro-stat"><span className="intro-stat-icon"><Sparkles size={17} /></span><span><strong>Digits & words</strong><small>recognized locally</small></span></div>
    </section>
    <section className="panel recognition-panel">
      <div className="mode-selector"><span className="control-label">RECOGNITION MODE</span><div className="segmented">
        <button className={mode === 'digit' ? 'selected' : ''} onClick={() => { setMode('digit'); setResult(null) }}>Digits <span>0–9</span></button>
        <button className={mode === 'word' ? 'selected' : ''} onClick={() => { setMode('word'); setResult(null) }}>Words <span>text</span></button>
      </div></div>
      <div className="recognition-grid">
        <div className="drawing-section"><div className="canvas-heading"><div><h3>{mode === 'digit' ? 'Draw your digits' : 'Draw your word'}</h3><p>Use your mouse, trackpad, or touchscreen.</p></div><span className="canvas-tip">{mode === 'digit' ? 'Single digits or numbers' : 'One word or a short text line'}</span></div>
          <div className="canvas-wrap" onPointerDown={startDrawing} onPointerMove={draw} onPointerUp={stopDrawing} onPointerCancel={stopDrawing} onPointerLeave={stopDrawing}>
            <canvas ref={canvasRef} width="640" height="400" aria-label="Drawing canvas" />
            {!file && !hasDrawing && <span className="canvas-placeholder">{mode === 'digit' ? 'Draw digits here' : 'Write a word here'}</span>}
          </div>
          <div className="canvas-toolbar"><button className="button button-quiet" onClick={undo}><RotateCcw size={15} /> Undo</button><button className="button button-quiet" onClick={clearCanvas}><Eraser size={15} /> Clear</button><span className="tool-spacer" /><button className="button button-quiet" onClick={() => inputRef.current?.click()}><Upload size={15} /> Upload image</button><input ref={inputRef} className="visually-hidden" type="file" accept="image/png,image/jpeg,.png,.jpg,.jpeg" onChange={(event) => chooseFile(event.target.files?.[0])} /></div>
        </div>
        <aside className="result-section"><div className="result-heading"><h3>Prediction</h3><span className="live-indicator"><span /> LIVE RESULT</span></div>
          <div className={`result-box ${result ? 'has-result' : ''}`}>
            {file && preview ? <img className="upload-preview" src={preview} alt="Uploaded handwriting preview" /> : <span className="result-placeholder">{result ? result.label : '?'}</span>}
            {result && <div className="result-value">{result.label}</div>}
            {!result && !file && <span className="result-hint">Your {mode === 'digit' ? 'digits' : 'word'} will appear here</span>}
            {file && <button className="remove-file" onClick={() => { setFile(null); setPreview(''); setError(''); clearCanvas() }}>Remove uploaded image</button>}
          </div>
          {result ? <div className="confidence-card"><div className="confidence-label"><span>Confidence</span><strong>{(result.confidence * 100).toFixed(2)}%</strong></div><div className="confidence-track"><span style={{ width: `${Math.min(100, result.confidence * 100)}%` }} /></div>{result.top_predictions?.length > 1 && <p className="alternatives">Other candidates: {result.top_predictions.slice(1).map((item) => `${item.label} ${(item.confidence * 100).toFixed(1)}%`).join(' · ')}</p>}</div>
            : <div className="result-explainer"><span className="result-explainer-icon"><ImagePlus size={16} /></span><span>We’ll prepare your handwriting and read it with the local TrOCR model.</span></div>}
          <button className="button button-primary recognize-button" onClick={recognize} disabled={loading}>{loading ? <><LoaderCircle className="spin" size={16} /> {runtimeAvailable && !modelCached ? 'Downloading OCR model…' : 'Recognizing…'}</> : <><Sparkles size={16} /> Recognize {mode === 'digit' ? 'digits' : 'word'}</>}</button>
          {error && <div className="error-message" role="alert">{error}</div>}
          <p className="privacy-note">Your prediction and source image are saved to local history.</p>
        </aside>
      </div>
      <div className="recognition-footnote"><span className="info-mark">i</span> Use one word or a single text line per image. The model runs locally after its first download.</div>
    </section>
  </div>
}
