import { useEffect, useMemo, useState } from "react";
import { supabase } from "./supabaseClient";

function pct(n) {
  if (typeof n !== "number") return "—";
  return `${Math.max(0, Math.min(100, Math.round(n)))}%`;
}

export default function CoachDashboard() {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  const signIn = async () => {
    setMsg("");
    if (!supabase) return setMsg("Supabase is not configured (missing env vars).");
    if (!email.trim()) return setMsg("Enter an email address.");
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim() });
    setMsg(error ? error.message : "Check your email for the magic link.");
  };

  const signOut = async () => {
    setMsg("");
    if (!supabase) return;
    await supabase.auth.signOut();
    setRows([]);
    setMsg("Signed out.");
  };

  const load = async () => {
    setMsg("");
    if (!supabase) return setMsg("Supabase is not configured (missing env vars).");
    if (!session?.user) return setMsg("Sign in to view your athletes.");
    setLoading(true);

    // Load athletes + progress. This uses two queries for simplicity/reliability.
    const { data: athletes, error: aErr } = await supabase
      .from("athletes")
      .select("id,name,created_at")
      .order("created_at", { ascending: true });

    if (aErr) {
      setLoading(false);
      return setMsg(aErr.message);
    }

    const ids = (athletes || []).map((a) => a.id);
    if (ids.length === 0) {
      setRows([]);
      setLoading(false);
      return;
    }

    const { data: progress, error: pErr } = await supabase
      .from("rehab_progress")
      .select("athlete_id,payload,updated_at")
      .in("athlete_id", ids);

    if (pErr) {
      setLoading(false);
      return setMsg(pErr.message);
    }

    const byId = new Map((progress || []).map((p) => [p.athlete_id, p]));
    const merged = (athletes || []).map((a) => {
      const p = byId.get(a.id);
      const phase = p?.payload?.phase ?? null;
      const updatedAt = p?.updated_at ?? null;

      // Optional quick compliance proxy: % of all criteria ticked across phases
      const criteria = p?.payload?.criteria || {};
      const critDone = Object.values(criteria).filter(Boolean).length;
      const critTotal = 5 + 3 + 3 + 3 + 3 + 1; // matches tracker exit criteria counts
      const compliance = (critDone / critTotal) * 100;

      return { ...a, phase, updatedAt, compliance };
    });

    setRows(merged);
    setLoading(false);
  };

  useEffect(() => {
    if (!session?.user) return;
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.user]);

  const showHint = !supabase;

  return (
    <div style={{ padding: 20, maxWidth: 1100, margin: "0 auto" }}>
      <h2 style={{ marginTop: 0 }}>Coach Dashboard</h2>
      <p style={{ color: "#4B5563", marginTop: 6 }}>
        Overview of all athletes (Supabase) with current phase + last update.
      </p>

      {showHint && (
        <div style={{ padding: 12, borderRadius: 12, border: "1px solid #FDE68A", background: "#FFFBEB", color: "#92400E" }}>
          Supabase is not configured. Add <code>.env</code> with <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> then redeploy.
        </div>
      )}

      <div style={{ marginTop: 14, display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
        {!session?.user ? (
          <>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email for magic link"
              style={{ border: "1px solid #E5E7EB", borderRadius: 12, padding: "10px 12px", minWidth: 240 }}
            />
            <button onClick={signIn} style={{ borderRadius: 12, padding: "10px 14px", border: "1px solid #C7D2FE", background: "#EEF2FF", cursor: "pointer", fontWeight: 800 }}>
              Sign in
            </button>
          </>
        ) : (
          <>
            <div style={{ fontSize: 12, color: "#374151" }}>{session.user.email}</div>
            <button onClick={load} disabled={loading} style={{ borderRadius: 12, padding: "10px 14px", border: "1px solid #E5E7EB", background: "white", cursor: "pointer", fontWeight: 800 }}>
              {loading ? "Loading…" : "Refresh"}
            </button>
            <button onClick={signOut} style={{ borderRadius: 12, padding: "10px 14px", border: "1px solid #E5E7EB", background: "#F9FAFB", cursor: "pointer", fontWeight: 800 }}>
              Sign out
            </button>
          </>
        )}
      </div>

      {msg && <div style={{ marginTop: 10, fontSize: 12, color: "#374151" }}>{msg}</div>}

      <div style={{ marginTop: 14, overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", background: "white", borderRadius: 12, overflow: "hidden" }}>
          <thead>
            <tr style={{ background: "#F3F4F6", textAlign: "left" }}>
              <th style={{ padding: 12, borderBottom: "1px solid #E5E7EB" }}>Athlete</th>
              <th style={{ padding: 12, borderBottom: "1px solid #E5E7EB" }}>Current phase</th>
              <th style={{ padding: 12, borderBottom: "1px solid #E5E7EB" }}>Exit-criteria completion</th>
              <th style={{ padding: 12, borderBottom: "1px solid #E5E7EB" }}>Last update</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ padding: 12, color: "#6B7280" }}>
                  {session?.user ? "No athletes yet (create them in Athlete View)." : "Sign in to view athletes."}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td style={{ padding: 12, borderBottom: "1px solid #F3F4F6", fontWeight: 800 }}>{r.name}</td>
                  <td style={{ padding: 12, borderBottom: "1px solid #F3F4F6" }}>{r.phase ?? "—"}</td>
                  <td style={{ padding: 12, borderBottom: "1px solid #F3F4F6" }}>{pct(r.compliance)}</td>
                  <td style={{ padding: 12, borderBottom: "1px solid #F3F4F6" }}>{r.updatedAt ? new Date(r.updatedAt).toLocaleString() : "—"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
