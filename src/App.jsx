import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { BackendProvider } from './context/BackendContext'
import { Layout } from './components/layout/Layout'
import LearnPracticePage from './pages/LearnPracticePage'
import DashboardPage from './pages/DashboardPage'
import AchievementsPage from './pages/AchievementsPage'
import ReferenceRecorderPage from './pages/ReferenceRecorderPage'
import { useAudioUnlock } from './hooks/useAudioUnlock'

export default function App() {
  useAudioUnlock()

  return (
    <BackendProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route path="/" element={<LearnPracticePage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/achievements" element={<AchievementsPage />} />
            {/* Authoring tool, deliberately not in the tab nav — see ReferenceRecorderPage's header comment. */}
            <Route path="/reference-recorder" element={<ReferenceRecorderPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </BackendProvider>
  )
}
