import { Routes, Route, Link } from 'react-router-dom'
import CalfRehabTracker from './CalfRehabTracker'
import CoachDashboard from './CoachDashboard'

export default function App() {
  return (
    <div>
      <nav style={{ padding: 12, background: '#4f46e5', color: 'white' }}>
        <Link to="/" style={{ marginRight: 16, color: 'white' }}>Athlete View</Link>
        <Link to="/coach" style={{ color: 'white' }}>Coach Dashboard</Link>
      </nav>

      <Routes>
        <Route path="/" element={<CalfRehabTracker />} />
        <Route path="/coach" element={<CoachDashboard />} />
      </Routes>
    </div>
  )
}
