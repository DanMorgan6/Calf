import { useEffect, useState } from 'react'
import { supabase } from './supabaseClient'

export default function CoachDashboard() {
  const [athletes, setAthletes] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      if (!supabase) return
      const { data, error } = await supabase
        .from('athletes')
        .select('id,name,created_at, rehab_progress(payload)')

      if (error) {
        setError(error.message)
      } else {
        setAthletes(data || [])
      }
    }
    load()
  }, [])

  return (
    <div style={{ padding: 20 }}>
      <h2>Coach Dashboard</h2>
      <p>Overview of all athletes and current rehab phase</p>

      {error && <p style={{ color: 'red' }}>{error}</p>}

      <table border="1" cellPadding="8">
        <thead>
          <tr>
            <th>Athlete</th>
            <th>Current Phase</th>
            <th>Last Update</th>
          </tr>
        </thead>
        <tbody>
          {athletes.map(a => (
            <tr key={a.id}>
              <td>{a.name}</td>
              <td>{a.rehab_progress?.payload?.phase ?? '—'}</td>
              <td>{a.created_at?.slice(0,10)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
