import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router-dom'
import './App.css'
import { Home } from './pages/Home'

const ChatPage = lazy(() => import('./pages/Chat').then((module) => ({ default: module.ChatPage })))
const NotFound = lazy(() => import('./pages/NotFound').then((module) => ({ default: module.NotFound })))
const TextPage = lazy(() => import('./pages/TextPage').then((module) => ({ default: module.TextPage })))

function PageFallback() {
  return <p className="visually-hidden" role="status">Loading page</p>
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/chat" element={<Suspense fallback={<PageFallback />}><ChatPage /></Suspense>} />
      <Route path="/privacy" element={<Suspense fallback={<PageFallback />}><TextPage kind="privacy" /></Suspense>} />
      <Route path="/terms" element={<Suspense fallback={<PageFallback />}><TextPage kind="terms" /></Suspense>} />
      <Route path="*" element={<Suspense fallback={<PageFallback />}><NotFound /></Suspense>} />
    </Routes>
  )
}
