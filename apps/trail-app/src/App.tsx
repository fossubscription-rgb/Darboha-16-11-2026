import { Navigate, Route, Routes } from 'react-router-dom'
import { FollowTrailPage } from './pages/FollowTrailPage'
import { HomePage } from './pages/HomePage'
import { TrailDetailPage } from './pages/TrailDetailPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/trail/:slug" element={<TrailDetailPage />} />
      <Route path="/follow/:slug" element={<FollowTrailPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
