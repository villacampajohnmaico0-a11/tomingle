import { Route, Routes } from 'react-router-dom'
import './App.css'
import { ChatPage } from './pages/Chat'
import { Home } from './pages/Home'
import { NotFound } from './pages/NotFound'
import { TextPage } from './pages/TextPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/chat" element={<ChatPage />} />
      <Route path="/privacy" element={<TextPage kind="privacy" />} />
      <Route path="/terms" element={<TextPage kind="terms" />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
