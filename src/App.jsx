import { Routes, Route, Link } from 'react-router-dom'
import CalfRehabTracker from './CalfRehabTracker'
import CoachDashboard from './CoachDashboard'

export default function App() {
  return (
    <>
      <nav style={{ padding: 12, background: '#4f46e5' }}>
        <Link to="/" style={{ color: 'white', marginRight: 16 }}>Athlete View</Link>
        <Link to="/coach" style={{ color: 'white' }}>Coach Dashboard</Link>
      </nav>

      <Routes>
        <Route path="/" element={<CalfRehabTracker />} />
        <Route path="/coach" element={<CoachDashboard />} />
      </Routes>
    </>
  )
}
