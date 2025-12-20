import { Routes, Route, NavLink } from "react-router-dom";
import CalfRehabTracker from "./CalfRehabTracker";
import CoachDashboard from "./CoachDashboard";

const linkStyle = ({ isActive }) => ({
  color: "white",
  marginRight: 16,
  fontWeight: isActive ? 900 : 700,
  textDecoration: "none",
  opacity: isActive ? 1 : 0.9,
});

export default function App() {
  return (
    <>
      <nav style={{ padding: 12, background: "#4f46e5" }}>
        <NavLink to="/" end style={linkStyle}>
          Athlete View
        </NavLink>
        <NavLink to="/coach" style={linkStyle}>
          Coach Dashboard
        </NavLink>
      </nav>

      <Routes>
        <Route path="/" element={<CalfRehabTracker />} />
        <Route path="/coach" element={<CoachDashboard />} />
      </Routes>
    </>
  );
}
