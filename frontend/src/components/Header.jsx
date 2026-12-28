import { ChevronDown } from 'lucide-react'

const titles = {
  dashboard: ['Overview', 'Your handwriting workspace'],
  recognize: ['Recognition studio', 'Read handwritten digits and words from a drawing or image.'],
  history: ['Prediction history', 'Review and search your previous recognitions.'],
}

export default function Header({ page }) {
  const [title, subtitle] = titles[page]
  return <header className="topbar">
    <div><h1>{title}</h1><p>{subtitle}</p></div>
    <div className="topbar-right"><div className="user-chip"><span className="avatar">I</span><span>Workspace</span><ChevronDown size={14} /></div></div>
  </header>
}
