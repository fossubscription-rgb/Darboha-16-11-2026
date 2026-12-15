import { Navigate, Route, Routes } from 'react-router-dom'
import { OnboardingSheet } from './components/OnboardingSheet'
import { AppearancePage } from './pages/AppearancePage'
import { ExplorePage } from './pages/ExplorePage'
import { FollowTrailPage } from './pages/FollowTrailPage'
import { HomePage } from './pages/HomePage'
import { LibraryPage } from './pages/LibraryPage'
import { SettingsPage } from './pages/SettingsPage'
import { TrailDetailPage } from './pages/TrailDetailPage'

export default function App() {
  return (
    <>
      <OnboardingSheet />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/explore" element={<ExplorePage />} />
        <Route path="/library" element={<LibraryPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/settings/appearance" element={<AppearancePage />} />
        <Route path="/trail/:slug" element={<TrailDetailPage />} />
        <Route path="/follow/:slug" element={<FollowTrailPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
