import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Circle,
  Info,
  AlertCircle,
  Award,
  RotateCcw,
  ArrowRight,
  Lock,
  LogIn,
  LogOut,
  UserPlus,
} from "lucide-react";
import { supabase } from "./supabaseClient";

const LOCAL_STORAGE_KEY = "calfRehabProgress_v1";

/**
 * Multi-athlete storage model:
 * - If Supabase is not configured OR user not signed-in: use localStorage only.
 * - If user signed-in:
 *    - user owns multiple "athletes"
 *    - selected athlete has one rehab_progress row (payload JSON)
 */

export default function CalfRehabTracker() {
  // --- core tracker state ---
  const [currentPhase, setCurrentPhase] = useState(1);
  const [completedExercises, setCompletedExercises] = useState({});
  const [completedCriteria, setCompletedCriteria] = useState({});
  const [showPainGuide, setShowPainGuide] = useState(false);
  const [expandedPhases, setExpandedPhases] = useState({ 1: true });
  const [expandedDays, setExpandedDays] = useState({});

  // --- supabase/auth/athletes state ---
  const [session, setSession] = useState(null);
  const [authEmail, setAuthEmail] = useState("");
  const [authMsg, setAuthMsg] = useState("");
  const [athletes, setAthletes] = useState([]);
  const [selectedAthleteId, setSelectedAthleteId] = useState("");
  const [newAthleteName, setNewAthleteName] = useState("");
  const [syncStatus, setSyncStatus] = useState("local"); // local | syncing | synced | error

  // debounce sync
  const syncTimer = useRef(null);

  // --- DATA (Exit Criteria) ---
  const exitCriteria = useMemo(
    () => ({
      1: [
        "Pain-free gait (walking)",
        "Equal/baseline ankle range of motion during mini-band series",
        "Pain-free single-leg floating heel calf hold @ bodyweight for at least 60s",
        "Pain-free double-leg calf raise @ bodyweight",
        "Equal/baseline knee to wall range of motion",
      ],
      2: [
        "Pain-free assisted ankling + no 24h response (pain, swelling and/or excessive tightness)",
        "15+ reps single-leg calf raise @ bodyweight (pain-free and full range of motion)",
        "Pain-free dribbles & bodyweight ankling + no 24h response (pain, swelling and/or excessive tightness)",
      ],
      3: [
        "8-rep max load for SL calf raise @ 80+% of uninjured limb",
        "20+ reps single-leg calf raise @ bodyweight (pain-free and full range of motion)",
        "Pain-free Fast > Fit + no 24h response (pain, swelling and/or excessive tightness)",
      ],
      4: [
        "6-rep max load for SL calf raise @ 90+% of uninjured limb",
        "Tolerant of maximal 10m accelerations and hard deceleration",
        "Pain-free Fast > Fit + no 24h response (pain, swelling and/or excessive tightness)",
      ],
      5: [
        "Tolerant of maximal agility work (reactive T-cut)",
        "80–85% sprint speed achieved",
        "Pain-free Fast > Fit + no 24h response (pain, swelling and/or excessive tightness)",
      ],
      6: ["90+% sprint speed achieved"],
    }),
    []
  );

  // --- DATA (Phases / Days / Exercises) ---
  const phases = useMemo(
    () => [
      {
        id: 1,
        name: "Phase 1",
        stage: "Early Stage",
        days: [
          {
            id: 1,
            name: "Day 1 — Fast > Fit",
            exercises: [
              { id: 1, name: "Mini-band series", sets: "10 reps e/s, 2–3 rounds" },
              { id: 2, name: "3D pelvis level 1A", sets: "8 reps e/s, 3 rounds" },
              { id: 3, name: "Prep with purpose level 1", sets: "20s e/s, 3 rounds" },
            ],
          },
          {
            id: 2,
            name: "Day 2 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise hold", sets: "30s e/s, 3 sets" },
              { id: 2, name: "Choice: Squat OR Trap bar deadlift OR Leg press", sets: "10 reps, 3 sets" },
              { id: 3, name: "DL DB hamstring bridge", sets: "12 reps, 3 sets" },
            ],
          },
          { id: 3, name: "Day 3 — Recovery", exercises: [] },
          {
            id: 4,
            name: "Day 4 — Resilience",
            exercises: [
              {
                id: 1,
                name: "Tri-planar trunk control level 1",
                sets: "Part 1: Oblique iso (20s e/s) • Part 2: 20s holds OR 8 reps (e/s) • 3 rounds",
              },
              { id: 2, name: "Shank stability level 1 — Soleus slouch iso", sets: "20s e/s, 3 rounds" },
              { id: 3, name: "Shank stability level 1 — SL mid-foot bridge + reach", sets: "20s e/s, 3 rounds" },
            ],
          },
          {
            id: 5,
            name: "Day 5 — Fast > Fit",
            exercises: [
              { id: 1, name: "Mini-band series", sets: "10 reps e/s, 2–3 rounds" },
              { id: 2, name: "3D pelvis level 1B", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 3, name: "Prep with purpose level 1", sets: "20s e/s for all, 3 rounds" },
              { id: 4, name: "Tip-toe walks", sets: "10 reps e/s, 3 sets" },
            ],
          },
          {
            id: 6,
            name: "Day 6 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise hold", sets: "30s e/s, 3 sets" },
              { id: 2, name: "BB glute bridge", sets: "12 reps, 3 sets" },
              { id: 3, name: "DL prone hamstring curl", sets: "12 reps, 3 sets" },
            ],
          },
          { id: 7, name: "Day 7 — Recovery", exercises: [] },
        ],
      },

      {
        id: 2,
        name: "Phase 2",
        stage: "Early Stage",
        days: [
          {
            id: 1,
            name: "Day 1 — Fast > Fit",
            exercises: [
              { id: 1, name: "Mini-band series", sets: "10 reps e/s, 2–3 rounds" },
              { id: 2, name: "Banded knee to wall", sets: "10 reps e/s, 2 sets" },
              { id: 3, name: "3D pelvis level 2A", sets: "8 reps (e/s), 3 rounds" },
              { id: 4, name: "Prep with purpose level 2", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 5, name: "DL altitude lands", sets: "5 reps, 3 sets" },
              { id: 6, name: "Assisted DL pogo’s", sets: "10 reps, 3 sets" },
            ],
          },
          {
            id: 2,
            name: "Day 2 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise hold", sets: "20s e/s, 3 sets" },
              { id: 2, name: "Choice: Squat OR Trap bar deadlift OR Leg press", sets: "8 reps, 3 sets" },
              { id: 3, name: "SL smith machine calf-raise", sets: "10 reps e/s, 3 sets" },
              { id: 4, name: "DL DB hamstring bridge", sets: "10 reps, 3 sets" },
            ],
          },
          { id: 3, name: "Day 3 — Recovery", exercises: [] },
          {
            id: 4,
            name: "Day 4 — Resilience",
            exercises: [
              {
                id: 1,
                name: "Tri-planar trunk control level 2",
                sets: "Part 1: Contra-lateral dead-bug (8 reps e/s) • Part 2: 20s holds OR 8 reps (e/s) • 3 rounds",
              },
              { id: 2, name: "Shank stability level 2 — Soleus slouch iso + big toe press", sets: "20s e/s, 3 rounds" },
              { id: 3, name: "Shank stability level 2 — SL mid-foot bridge + twist", sets: "8 reps e/s, 3 rounds" },
            ],
          },
          {
            id: 5,
            name: "Day 5 — Fast > Fit",
            exercises: [
              { id: 1, name: "Mini-band series", sets: "10 reps e/s, 2–3 rounds" },
              { id: 2, name: "Banded knee to wall", sets: "10 reps e/s, 2 sets" },
              { id: 3, name: "3D pelvis level 2B", sets: "8 reps (e/s), 3 rounds" },
              { id: 4, name: "Prep with purpose level 2", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 5, name: "Squat jump", sets: "5 reps, 3 sets" },
              { id: 6, name: "Assisted ankling", sets: "10 reps e/s, 3 sets" },
            ],
          },
          {
            id: 6,
            name: "Day 6 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise hold", sets: "20s e/s, 3 sets" },
              { id: 2, name: "BB glute bridge", sets: "8 reps, 3 sets" },
              { id: 3, name: "SL smith machine calf-raise", sets: "10 reps e/s, 3 sets" },
              { id: 4, name: "DL prone hamstring curl", sets: "10 reps, 3 sets" },
            ],
          },
          { id: 7, name: "Day 7 — Recovery", exercises: [] },
        ],
      },

      {
        id: 3,
        name: "Phase 3",
        stage: "Mid Stage",
        days: [
          {
            id: 1,
            name: "Day 1 — Fast > Fit",
            exercises: [
              { id: 1, name: "3D pelvis level 3A", sets: "8 reps e/s, 3 rounds" },
              { id: 2, name: "Prep with purpose level 3", sets: "8 reps e/s, 3 rounds" },
              { id: 3, name: "Counter-movement jump", sets: "5 reps, 3 sets" },
              { id: 4, name: "DL pogo’s", sets: "10 reps, 3 sets" },
              { id: 5, name: "A-switch", sets: "5 reps e/s, 3 sets" },
              { id: 6, name: "20m dribble", sets: "5 reps" },
            ],
          },
          {
            id: 2,
            name: "Day 2 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise ramp", sets: "3×(5s build + 5s push) e/s • adjust 1→2→3 • 3 sets" },
              { id: 2, name: "Choice: Squat OR Trap bar deadlift OR Leg press", sets: "6 reps, 3 sets" },
              { id: 3, name: "SL smith machine calf-raise", sets: "8 reps e/s, 3 sets" },
              { id: 4, name: "DL DB hamstring bridge", sets: "8 reps, 3 sets" },
            ],
          },
          { id: 3, name: "Day 3 — Recovery", exercises: [] },
          {
            id: 4,
            name: "Day 4 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 1", sets: "20s holds OR 8 reps (e/s), 2–3 rounds" },
              { id: 2, name: "Banded OH lateral step & push", sets: "5 reps e/s, 3 sets" },
              { id: 3, name: "Lateral shuffle", sets: "5m e/s, 3 sets" },
              { id: 4, name: "25m dribble", sets: "8 reps" },
            ],
          },
          {
            id: 5,
            name: "Day 5 — Resilience",
            exercises: [
              {
                id: 1,
                name: "Tri-planar trunk control level 3",
                sets: "Part 1a: Kneeling Pallof lean & twist (5 reps e/s) • Part 1b: Banded dead-bug (8 reps e/s) • Part 2: 20s holds OR 8 reps • 3 rounds",
              },
              { id: 2, name: "Shank stability level 3 — Tibial rotation twists", sets: "4+4 reps e/s (in+out), 3 rounds" },
              { id: 3, name: "Shank stability level 3 — Banded tib ant hold", sets: "20s e/s, 3 rounds" },
              { id: 4, name: "Shank stability level 3 — Banded inversion holds", sets: "20s e/s, 3 rounds" },
              { id: 5, name: "Shank stability level 3 — Banded eversion holds", sets: "20s e/s, 3 rounds" },
            ],
          },
          { id: 6, name: "Day 6 — Recovery", exercises: [] },
          {
            id: 7,
            name: "Day 7 — Fast > Fit",
            exercises: [
              { id: 1, name: "3D pelvis level 3B", sets: "8 reps e/s, 3 rounds" },
              { id: 2, name: "Prep with purpose level 3", sets: "8 reps e/s, 3 rounds" },
              { id: 3, name: "SL counter-movement jump", sets: "4 reps e/s, 3 sets" },
              { id: 4, name: "Ankling", sets: "10 reps e/s, 3 sets" },
              { id: 5, name: "A-switch", sets: "5 reps e/s, 3 sets" },
              { id: 6, name: "30m dribble", sets: "10 reps" },
            ],
          },
          {
            id: 8,
            name: "Day 8 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise ramp", sets: "3×(5s build + 5s push) e/s • adjust 1→2→3 • 3 sets" },
              { id: 2, name: "BB glute bridge", sets: "8 reps, 3 sets" },
              { id: 3, name: "SL smith machine calf-raise", sets: "8 reps e/s, 3 sets" },
              { id: 4, name: "DL prone hamstring curl", sets: "8 reps, 3 sets" },
            ],
          },
        ],
      },

      {
        id: 4,
        name: "Phase 4",
        stage: "Mid Stage",
        days: [
          {
            id: 1,
            name: "Day 1 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 2", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Prep with purpose level 4 — Partner banded march", sets: "3×10m" },
              { id: 3, name: "Prep with purpose level 4 — Partner banded exchanges", sets: "3×10m" },
              { id: 4, name: "Prep with purpose level 4 — Banded decel step-over", sets: "3×5 e/s" },
              { id: 5, name: "DL broad jump", sets: "5 reps, 3 sets" },
              { id: 6, name: "SL pogo’s", sets: "10 reps e/s, 3 sets" },
              { id: 7, name: "5m decel", sets: "5 reps" },
              { id: 8, name: "30m resisted dribble", sets: "10 reps" },
            ],
          },
          {
            id: 2,
            name: "Day 2 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise push", sets: "3×(5s push) e/s • adjust 1→2→3 • 3 sets" },
              { id: 2, name: "Choice: Squat OR Trap bar deadlift OR Leg press", sets: "5 reps, 3 sets" },
              { id: 3, name: "SL smith machine calf-raise", sets: "6 reps e/s, 3 sets" },
              { id: 4, name: "DL DB hamstring bridge", sets: "6 reps, 3 sets" },
            ],
          },
          { id: 3, name: "Day 3 — Recovery", exercises: [] },
          {
            id: 4,
            name: "Day 4 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 2", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Banded OH lateral step return", sets: "5 reps e/s, 3 sets" },
              { id: 3, name: "Shuffle square level 1", sets: "2 reps e/s" },
              { id: 4, name: "5+5m T-cut", sets: "3 reps e/s" },
              { id: 5, name: "Extensive tempo’s", sets: "6 reps @ 6/10 speed" },
              { id: 6, name: "Skills of choice (OPTION)", sets: "10–15 min @ RPE 5/10" },
            ],
          },
          {
            id: 5,
            name: "Day 5 — Resilience",
            exercises: [
              {
                id: 1,
                name: "Tri-planar trunk control level 4",
                sets: "Part 1a: Stance lean & twist (5 reps e/s) • Part 1b: A-frame hold (20s e/s) • Part 2: 20s holds OR 8 reps • 3 rounds",
              },
              { id: 2, name: "Shank stability level 4 — Soleus slouch taps", sets: "10 reps e/s, 3 rounds" },
              { id: 3, name: "Shank stability level 4 — Cable tib ant hold", sets: "20s e/s, 3 rounds" },
              { id: 4, name: "Shank stability level 4 — Cable inversion holds", sets: "20s e/s, 3 rounds" },
              { id: 5, name: "Shank stability level 4 — Cable eversion holds", sets: "20s e/s, 3 rounds" },
            ],
          },
          { id: 6, name: "Day 6 — Recovery", exercises: [] },
          {
            id: 7,
            name: "Day 7 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 2", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Prep with purpose level 4 — Partner banded march", sets: "3×10m" },
              { id: 3, name: "Prep with purpose level 4 — Partner banded exchanges", sets: "3×10m" },
              { id: 4, name: "Prep with purpose level 4 — Banded decel step-over", sets: "3×5 e/s" },
              { id: 5, name: "SL broad jump", sets: "4 reps e/s, 3 sets" },
              { id: 6, name: "Forward-back SL pogo’s", sets: "10 reps e/s" },
              { id: 7, name: "5m decel", sets: "3 reps" },
              { id: 8, name: "10m accel", sets: "2 reps" },
              { id: 9, name: "30m resisted dribble", sets: "10 reps" },
            ],
          },
          {
            id: 8,
            name: "Day 8 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf raise push", sets: "3×(5s push) e/s • adjust 1→2→3 • 3 sets" },
              { id: 2, name: "BB glute bridge", sets: "6 reps, 3 sets" },
              { id: 3, name: "SL smith machine calf-raise", sets: "6 reps e/s, 3 sets" },
              { id: 4, name: "DL prone hamstring curl", sets: "6 reps, 3 sets" },
            ],
          },
        ],
      },

      {
        id: 5,
        name: "Phase 5",
        stage: "Late Stage",
        days: [
          {
            id: 1,
            name: "Day 1 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 3", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Prep with purpose level 5 — Partner banded march", sets: "3×10m" },
              { id: 3, name: "Prep with purpose level 5 — Partner banded exchanges", sets: "3×10m" },
              { id: 4, name: "Prep with purpose level 5 — Repeat banded decel", sets: "3×5 e/s" },
              { id: 5, name: "Up-down SL pogo’s", sets: "10 reps e/s, 3 sets" },
              { id: 6, name: "5m decel", sets: "3 reps" },
              { id: 7, name: "10+5m accel+decel", sets: "2 reps" },
              { id: 8, name: "15m accel", sets: "2 reps" },
              { id: 9, name: "Intensive tempo’s", sets: "10 reps @ 7/10 speed" },
              { id: 10, name: "Skills of choice (OPTION)", sets: "10–15 min @ RPE 6/10" },
            ],
          },
          {
            id: 2,
            name: "Day 2 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf catch", sets: "5 reps e/s, 3 sets" },
              { id: 2, name: "Choice: Squat OR Trap bar deadlift OR Leg press", sets: "4 reps, 3 sets" },
              { id: 3, name: "2:1 AEL smith machine calf-raise", sets: "5 reps e/s, 3 sets" },
              { id: 4, name: "DL DB hamstring bridge", sets: "5 reps, 3 sets" },
            ],
          },
          { id: 3, name: "Day 3 — Recovery", exercises: [] },
          {
            id: 4,
            name: "Day 4 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 3", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "OH skater", sets: "5 reps e/s, 3 sets" },
              { id: 3, name: "Shuffle square level 2", sets: "2 reps e/s" },
              { id: 4, name: "10+5m reactive T-cut", sets: "3 reps e/s" },
              { id: 5, name: "Baby Bronco", sets: "4 reps, 2 sets" },
            ],
          },
          {
            id: 5,
            name: "Day 5 — Resilience",
            exercises: [
              { id: 1, name: "Tri-planar trunk control level 5", sets: "Part 1a/1b/2 structure as per programme • 3 rounds" },
              { id: 2, name: "Shank stability level 5 — Load + lift", sets: "6 reps e/s, 3 rounds" },
              { id: 3, name: "Shank stability level 5 — Cable tib ant raise", sets: "10 reps e/s, 3 rounds" },
              { id: 4, name: "Shank stability level 5 — Cable inversion", sets: "10 reps e/s, 3 rounds" },
              { id: 5, name: "Shank stability level 5 — Cable eversion", sets: "10 reps e/s, 3 rounds" },
            ],
          },
          { id: 6, name: "Day 6 — Recovery", exercises: [] },
          {
            id: 7,
            name: "Day 7 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 3", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Prep with purpose level 5.2 — Box drop & punch", sets: "3×4 e/s" },
              { id: 3, name: "Prep with purpose level 5.2 — Box reflex", sets: "3×4 e/s" },
              { id: 4, name: "Prep with purpose level 5.2 — A-frame pull through", sets: "3×4 e/s" },
              { id: 5, name: "X-over SL pogo’s", sets: "10 reps e/s, 3 sets" },
              { id: 6, name: "5m decel", sets: "3 reps" },
              { id: 7, name: "10+5m accel+decel", sets: "2 reps" },
              { id: 8, name: "20m build", sets: "2 reps (build to 80–85% speed)" },
              { id: 9, name: "Intensive tempo’s", sets: "10 reps @ 7/10 speed (odd straight / even curve)" },
              { id: 10, name: "Skills of choice (OPTION)", sets: "10–15 min @ RPE 6/10" },
            ],
          },
          {
            id: 8,
            name: "Day 8 — Loading",
            exercises: [
              { id: 1, name: "Standing SL smith machine calf catch", sets: "5 reps e/s, 3 sets" },
              { id: 2, name: "BB glute bridge", sets: "5 reps, 3 sets" },
              { id: 3, name: "2:1 AEL smith machine calf-raise", sets: "5 reps e/s, 3 sets" },
              { id: 4, name: "DL prone hamstring curl", sets: "5 reps, 3 sets" },
            ],
          },
        ],
      },

      {
        id: 6,
        name: "Phase 6",
        stage: "Late Stage",
        days: [
          {
            id: 1,
            name: "Day 1 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 4", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Prep with purpose level 6 — Partner banded march", sets: "3×10m" },
              { id: 3, name: "Prep with purpose level 6 — Partner banded exchanges", sets: "3×10m" },
              { id: 4, name: "Prep with purpose level 6 — Banded decel hop return", sets: "3×5 e/s" },
              { id: 5, name: "Lateral to up-down pogo’s", sets: "10 reps e/s, 3 sets" },
              { id: 6, name: "5m decel", sets: "3 reps" },
              { id: 7, name: "10m curve accel", sets: "1 rep e/s" },
              { id: 8, name: "15m accel", sets: "2 reps" },
              { id: 9, name: "Intensive tempo’s", sets: "10 reps @ 7/10 speed (odd straight / even curve)" },
              { id: 10, name: "Skills of choice (OPTION)", sets: "10–15 min @ RPE 6/10" },
            ],
          },
          {
            id: 2,
            name: "Day 2 — Loading",
            exercises: [
              { id: 1, name: "Choice: Squat OR Trap bar deadlift OR Leg press", sets: "3 reps, 3 sets" },
              { id: 2, name: "2:1 AEL smith machine calf-raise", sets: "4 reps e/s, 3 sets" },
              { id: 3, name: "DL DB hamstring bridge", sets: "4 reps, 3 sets" },
            ],
          },
          { id: 3, name: "Day 3 — Recovery", exercises: [] },
          {
            id: 4,
            name: "Day 4 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 4", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Repeat banded in/out", sets: "5 reps e/s, 3 sets" },
              { id: 3, name: "Shuffle square level 3", sets: "2 reps e/s" },
              { id: 4, name: "Turn n Burn", sets: "3 reps (attacker) + 3 reps (defender)" },
              { id: 5, name: "Baby Bronco", sets: "5 reps, 2 sets" },
              { id: 6, name: "Skills of choice (OPTION)", sets: "10–15 min @ RPE 6/10" },
            ],
          },
          {
            id: 5,
            name: "Day 5 — Resilience",
            exercises: [
              {
                id: 1,
                name: "Tri-planar trunk control level 6",
                sets: "Part 1a: Stance Pallof lean & twist (5 reps e/s) • Part 1b: A-frame march (5 reps e/s) • Part 2: 20s holds OR 8 reps • 3 rounds",
              },
              { id: 2, name: "Shank stability level 6 — Load + Lift to Step", sets: "6 reps e/s, 3 rounds" },
              { id: 3, name: "Shank stability level 6 — Cable tib ant raise", sets: "10 reps e/s, 3 rounds" },
              { id: 4, name: "Shank stability level 6 — Cable inversion", sets: "10 reps e/s, 3 rounds" },
              { id: 5, name: "Shank stability level 6 — Cable eversion", sets: "10 reps e/s, 3 rounds" },
            ],
          },
          { id: 6, name: "Day 6 — Recovery", exercises: [] },
          {
            id: 7,
            name: "Day 7 — Fast > Fit",
            exercises: [
              { id: 1, name: "Bulletproof hips level 4", sets: "20s holds OR 8 reps (e/s), 3 rounds" },
              { id: 2, name: "Prep with purpose level 6.2 — Box drop & punch", sets: "3×4 e/s" },
              { id: 3, name: "Prep with purpose level 6.2 — Box reflex", sets: "3×4 e/s" },
              { id: 4, name: "Prep with purpose level 6.2 — Banded high knees", sets: "3×6 e/s" },
              { id: 5, name: "Multi-surface SL hops", sets: "10 reps e/s, 3 sets" },
              { id: 6, name: "5m decel", sets: "3 reps" },
              { id: 7, name: "10m swerve accel", sets: "1 rep e/s" },
              { id: 8, name: "20m build", sets: "2 reps (build to 80–90% speed)" },
              { id: 9, name: "20m build to 10m hold", sets: "1 rep (build & hold 90–95% speed)" },
              { id: 10, name: "The Square", sets: "4 reps, 2 sets" },
            ],
          },
          {
            id: 8,
            name: "Day 8 — Loading",
            exercises: [
              { id: 1, name: "BB glute bridge", sets: "4 reps, 3 sets" },
              { id: 2, name: "2:1 AEL smith machine calf-raise", sets: "4 reps e/s, 3 sets" },
              { id: 3, name: "DL prone hamstring curl", sets: "4 reps, 3 sets" },
            ],
          },
        ],
      },
    ],
    []
  );

  // --- persistence helpers ---
  const serializePayload = () => ({
    exercises: completedExercises,
    criteria: completedCriteria,
    phase: currentPhase,
    expandedPhases,
    expandedDays,
  });

  const hydratePayload = (data) => {
    if (!data) return;
    setCompletedExercises(data.exercises || {});
    setCompletedCriteria(data.criteria || {});
    setCurrentPhase(data.phase || 1);
    setExpandedPhases(data.expandedPhases || { 1: true });
    setExpandedDays(data.expandedDays || {});
  };

  // --- local load first ---
  useEffect(() => {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!saved) return;
    try {
      hydratePayload(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  // --- supabase session init ---
  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session || null));
    const { data: sub } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  // --- fetch athletes when signed in ---
  useEffect(() => {
    const run = async () => {
      if (!supabase || !session?.user) return;
      setAuthMsg("");
      const { data, error } = await supabase
        .from("athletes")
        .select("id,name,created_at")
        .order("created_at", { ascending: true });
      if (error) {
        setAuthMsg(`Athletes load error: ${error.message}`);
        return;
      }
      setAthletes(data || []);
      // auto-select first athlete if none chosen
      if (!selectedAthleteId && data?.length) setSelectedAthleteId(data[0].id);
    };
    run();
  }, [session?.user, selectedAthleteId]);

  // --- load progress from supabase when athlete changes ---
  useEffect(() => {
    const run = async () => {
      if (!supabase || !session?.user || !selectedAthleteId) return;
      setSyncStatus("syncing");
      const { data, error } = await supabase
        .from("rehab_progress")
        .select("payload")
        .eq("athlete_id", selectedAthleteId)
        .maybeSingle();
      if (error) {
        setSyncStatus("error");
        return;
      }
      if (data?.payload) {
        hydratePayload(data.payload);
        setSyncStatus("synced");
      } else {
        // no remote record yet -> keep local state, but mark as synced (will upsert on change)
        setSyncStatus("synced");
      }
    };
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAthleteId, session?.user]);

  // --- write localStorage always ---
  useEffect(() => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(serializePayload()));
  }, [completedExercises, completedCriteria, currentPhase, expandedPhases, expandedDays]);

  // --- debounced remote sync when signed-in + athlete selected ---
  useEffect(() => {
    if (!supabase || !session?.user || !selectedAthleteId) {
      setSyncStatus("local");
      return;
    }
    if (syncTimer.current) clearTimeout(syncTimer.current);
    syncTimer.current = setTimeout(async () => {
      setSyncStatus("syncing");
      const payload = serializePayload();
      const { error } = await supabase.from("rehab_progress").upsert(
        {
          athlete_id: selectedAthleteId,
          owner: session.user.id,
          payload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "athlete_id" }
      );
      setSyncStatus(error ? "error" : "synced");
    }, 600);
    return () => {
      if (syncTimer.current) clearTimeout(syncTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedExercises, completedCriteria, currentPhase, expandedPhases, expandedDays, session?.user, selectedAthleteId]);

  // --- UI helpers ---
  const togglePhase = (phaseId) => setExpandedPhases((p) => ({ ...p, [phaseId]: !p[phaseId] }));
  const toggleDay = (phaseId, dayId) => {
    const k = `${phaseId}-${dayId}`;
    setExpandedDays((p) => ({ ...p, [k]: !p[k] }));
  };

  const toggleExercise = (phaseId, dayId, exerciseId) => {
    const key = `${phaseId}-${dayId}-${exerciseId}`;
    setCompletedExercises((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleCriteria = (phaseId, criteriaIndex) => {
    const key = `${phaseId}-${criteriaIndex}`;
    setCompletedCriteria((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const getCriteriaProgress = (phaseId) => {
    const criteria = exitCriteria[phaseId] || [];
    const completed = criteria.filter((_, idx) => completedCriteria[`${phaseId}-${idx}`]).length;
    return { completed, total: criteria.length, allComplete: criteria.length > 0 && completed === criteria.length };
  };

  const isPhaseUnlocked = (phaseId) => {
    if (phaseId === 1) return true;
    return getCriteriaProgress(phaseId - 1).allComplete;
  };

  const canAdvance = (phaseId) => getCriteriaProgress(phaseId).allComplete && phaseId < 6;

  const advancePhase = (phaseId) => {
    if (!canAdvance(phaseId)) return;
    const next = phaseId + 1;
    if (!isPhaseUnlocked(next)) return;
    setCurrentPhase(next);
    setExpandedPhases((prev) => ({ ...prev, [next]: true }));
  };

  const resetAll = () => {
    if (!confirm("Reset all progress for the CURRENT athlete/device? This cannot be undone.")) return;
    setCompletedExercises({});
    setCompletedCriteria({});
    setCurrentPhase(1);
    setExpandedPhases({ 1: true });
    setExpandedDays({});
    localStorage.removeItem(LOCAL_STORAGE_KEY);
  };

  const phaseMeta = (id) => phases.find((p) => p.id === id);
  const getPhaseExerciseProgress = (phase) => {
    const all = phase.days.flatMap((d) => d.exercises.map((ex) => `${phase.id}-${d.id}-${ex.id}`));
    if (all.length === 0) return { completed: 0, total: 0 };
    const done = all.filter((k) => completedExercises[k]).length;
    return { completed: done, total: all.length };
  };

  // RTP
  const reintegration = [
    { week: "Week 1", training: 75, game: 0 },
    { week: "Week 2", training: 100, game: 50 },
    { week: "Week 3", training: 100, game: 75 },
  ];
  const phase6Complete = getCriteriaProgress(6).allComplete;

  // --- auth actions ---
  const signInEmail = async () => {
    setAuthMsg("");
    if (!supabase) {
      setAuthMsg("Supabase is not configured (missing env vars).");
      return;
    }
    if (!authEmail.trim()) {
      setAuthMsg("Enter an email address.");
      return;
    }
    const { error } = await supabase.auth.signInWithOtp({ email: authEmail.trim() });
    setAuthMsg(error ? error.message : "Check your email for the magic link.");
  };

  const signOut = async () => {
    setAuthMsg("");
    if (!supabase) return;
    await supabase.auth.signOut();
    setAthletes([]);
    setSelectedAthleteId("");
    setAuthMsg("Signed out.");
  };

  const createAthlete = async () => {
    setAuthMsg("");
    if (!supabase || !session?.user) return;
    const name = newAthleteName.trim();
    if (!name) {
      setAuthMsg("Enter an athlete name.");
      return;
    }
    const { data, error } = await supabase.from("athletes").insert({ owner: session.user.id, name }).select("id,name").single();
    if (error) {
      setAuthMsg(error.message);
      return;
    }
    setAthletes((prev) => [...prev, data]);
    setSelectedAthleteId(data.id);
    setNewAthleteName("");
  };

  const lockBadge = (locked) => (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "4px 10px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        background: locked ? "#FEF3C7" : "#DCFCE7",
        color: locked ? "#92400E" : "#166534",
      }}
    >
      {locked ? <Lock size={14} /> : <CheckCircle2 size={14} />}
      {locked ? "Locked" : "Unlocked"}
    </span>
  );

  return (
    <div className="min-h-screen" style={{ padding: 16 }}>
      <div style={{ maxWidth: 1100, margin: "0 auto" }}>
        {/* Header */}
        <div
          style={{
            background: "white",
            borderRadius: 16,
            boxShadow: "0 10px 30px rgba(0,0,0,0.08)",
            padding: 20,
            marginBottom: 16,
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
            <div>
              <h1 style={{ margin: 0, fontSize: 28 }}>REBUILD Calf Injury Rehabilitation</h1>
              <p style={{ margin: "6px 0 0", color: "#4B5563" }}>
                Interactive 6-phase tracker • phase-locked progression • local + Supabase multi-athlete sync
              </p>
            </div>
            <button
              onClick={resetAll}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                borderRadius: 12,
                padding: "10px 14px",
                border: "1px solid #E5E7EB",
                background: "#F9FAFB",
                cursor: "pointer",
                height: 42,
              }}
              title="Reset"
            >
              <RotateCcw size={18} />
              Reset
            </button>
          </div>

          {/* Current Phase */}
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 14 }}>
            <Award size={22} color="#4F46E5" />
            <div style={{ fontWeight: 700 }}>
              Current Phase: {currentPhase} — {phaseMeta(currentPhase)?.stage}
            </div>
          </div>

          {/* Pain Guide */}
          <div style={{ marginTop: 14 }}>
            <button
              onClick={() => setShowPainGuide((p) => !p)}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 10,
                borderRadius: 12,
                padding: "10px 14px",
                border: "1px solid #FCA5A5",
                background: "#FEF2F2",
                color: "#991B1B",
                cursor: "pointer",
              }}
            >
              <AlertCircle size={18} />
              Pain Scale Guide
              {showPainGuide ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
            </button>

            {showPainGuide && (
              <div style={{ marginTop: 10, padding: 14, borderRadius: 12, background: "#FEF2F2", border: "1px solid #FECACA" }}>
                <div style={{ fontWeight: 800, marginBottom: 8 }}>Pain Monitoring Guide (0–10)</div>
                <div style={{ display: "grid", gap: 8, fontSize: 14 }}>
                  <div>
                    <b style={{ color: "#166534" }}>0–3:</b> No pain → mild awareness — <b>CONTINUE</b>
                  </div>
                  <div>
                    <b style={{ color: "#92400E" }}>4–5:</b> Limiting pain (“can’t do it properly”) — <b>MONITOR / MODIFY</b>
                  </div>
                  <div>
                    <b style={{ color: "#991B1B" }}>6–10:</b> Significant → extreme pain — <b>STOP & REGRESS / SEEK HELP</b>
                  </div>
                </div>
                <div style={{ marginTop: 8, fontSize: 12, color: "#4B5563" }}>
                  If pain escalates or you get a 24h flare (pain/swelling/excessive tightness), reduce load/range or regress a phase.
                </div>
              </div>
            )}
          </div>

          {/* Supabase panel */}
          <div style={{ marginTop: 16, paddingTop: 14, borderTop: "1px solid #E5E7EB" }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
              <div style={{ fontWeight: 800, display: "flex", alignItems: "center", gap: 10 }}>
                Multi-athlete sync
                <span
                  style={{
                    fontSize: 12,
                    padding: "4px 10px",
                    borderRadius: 999,
                    background:
                      syncStatus === "synced" ? "#DCFCE7" : syncStatus === "syncing" ? "#E0E7FF" : syncStatus === "error" ? "#FEE2E2" : "#F3F4F6",
                    color:
                      syncStatus === "synced" ? "#166534" : syncStatus === "syncing" ? "#3730A3" : syncStatus === "error" ? "#991B1B" : "#374151",
                    fontWeight: 700,
                  }}
                >
                  {supabase ? syncStatus : "local (no Supabase env)"}
                </span>
              </div>
              <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                {!session?.user ? (
                  <>
                    <input
                      value={authEmail}
                      onChange={(e) => setAuthEmail(e.target.value)}
                      placeholder="email for magic link"
                      style={{
                        border: "1px solid #E5E7EB",
                        borderRadius: 12,
                        padding: "10px 12px",
                        minWidth: 220,
                      }}
                    />
                    <button
                      onClick={signInEmail}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        borderRadius: 12,
                        padding: "10px 14px",
                        border: "1px solid #C7D2FE",
                        background: "#EEF2FF",
                        cursor: "pointer",
                      }}
                    >
                      <LogIn size={18} />
                      Sign in
                    </button>
                  </>
                ) : (
                  <>
                    <div style={{ fontSize: 12, color: "#4B5563" }}>{session.user.email}</div>
                    <button
                      onClick={signOut}
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        borderRadius: 12,
                        padding: "10px 14px",
                        border: "1px solid #E5E7EB",
                        background: "#F9FAFB",
                        cursor: "pointer",
                      }}
                    >
                      <LogOut size={18} />
                      Sign out
                    </button>
                  </>
                )}
              </div>
            </div>

            {authMsg && <div style={{ marginTop: 10, fontSize: 12, color: "#374151" }}>{authMsg}</div>}

            {session?.user && (
              <div style={{ marginTop: 12, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <label style={{ fontSize: 12, color: "#374151", fontWeight: 700 }}>Athlete</label>
                <select
                  value={selectedAthleteId}
                  onChange={(e) => setSelectedAthleteId(e.target.value)}
                  style={{ border: "1px solid #E5E7EB", borderRadius: 12, padding: "10px 12px", minWidth: 240 }}
                >
                  {athletes.length === 0 && <option value="">No athletes yet</option>}
                  {athletes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name}
                    </option>
                  ))}
                </select>

                <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                  <input
                    value={newAthleteName}
                    onChange={(e) => setNewAthleteName(e.target.value)}
                    placeholder="New athlete name"
                    style={{ border: "1px solid #E5E7EB", borderRadius: 12, padding: "10px 12px", minWidth: 220 }}
                  />
                  <button
                    onClick={createAthlete}
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 8,
                      borderRadius: 12,
                      padding: "10px 14px",
                      border: "1px solid #BBF7D0",
                      background: "#ECFDF5",
                      cursor: "pointer",
                    }}
                  >
                    <UserPlus size={18} />
                    Add athlete
                  </button>
                </div>

                <div style={{ fontSize: 12, color: "#6B7280" }}>
                  Tip: create one athlete per player; switching athlete loads/saves independently.
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Phases */}
        {phases.map((phase) => {
          const criteriaProg = getCriteriaProgress(phase.id);
          const exProg = getPhaseExerciseProgress(phase);
          const isCurrent = currentPhase === phase.id;
          const unlocked = isPhaseUnlocked(phase.id);
          const locked = !unlocked;

          return (
            <div
              key={phase.id}
              style={{
                background: "white",
                borderRadius: 16,
                boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
                marginBottom: 12,
                overflow: "hidden",
                opacity: locked ? 0.85 : 1,
              }}
            >
              <div
                onClick={() => togglePhase(phase.id)}
                style={{
                  padding: 14,
                  cursor: "pointer",
                  background: isCurrent ? "#4F46E5" : "#F3F4F6",
                  color: isCurrent ? "white" : "#111827",
                  display: "flex",
                  justifyContent: "space-between",
                  gap: 12,
                  flexWrap: "wrap",
                  alignItems: "center",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                  <div style={{ fontWeight: 900, fontSize: 20 }}>
                    {phase.name} <span style={{ fontWeight: 700, fontSize: 14, opacity: isCurrent ? 0.9 : 0.8 }}>— {phase.stage}</span>
                  </div>

                  {lockBadge(locked)}

                  <span
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      padding: "4px 10px",
                      borderRadius: 999,
                      background: isCurrent ? "rgba(255,255,255,0.18)" : "#E5E7EB",
                      color: isCurrent ? "white" : "#374151",
                    }}
                  >
                    Exit criteria: {criteriaProg.completed}/{criteriaProg.total}
                  </span>

                  {exProg.total > 0 && (
                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 800,
                        padding: "4px 10px",
                        borderRadius: 999,
                        background: isCurrent ? "rgba(255,255,255,0.18)" : "#E5E7EB",
                        color: isCurrent ? "white" : "#374151",
                      }}
                    >
                      Exercises: {exProg.completed}/{exProg.total}
                    </span>
                  )}
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  {criteriaProg.allComplete && !locked && <CheckCircle2 size={20} color="#BBF7D0" />}
                  {expandedPhases[phase.id] ? <ChevronUp size={22} /> : <ChevronDown size={22} />}
                </div>
              </div>

              {expandedPhases[phase.id] && (
                <div style={{ padding: 14 }}>
                  {locked && (
                    <div style={{ padding: 12, borderRadius: 12, background: "#FFFBEB", border: "1px solid #FDE68A", color: "#92400E", marginBottom: 12 }}>
                      <b>🔒 This phase is locked.</b> Complete all exit criteria in <b>Phase {phase.id - 1}</b> to unlock.
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 12 }}>
                    <button
                      disabled={locked}
                      onClick={() => setCurrentPhase(phase.id)}
                      style={{
                        borderRadius: 12,
                        padding: "10px 14px",
                        border: "1px solid #E5E7EB",
                        background: locked ? "#F3F4F6" : isCurrent ? "#EEF2FF" : "white",
                        color: locked ? "#9CA3AF" : "#374151",
                        cursor: locked ? "not-allowed" : "pointer",
                        fontWeight: 700,
                      }}
                    >
                      Set as current
                    </button>

                    {canAdvance(phase.id) && !locked && (
                      <button
                        onClick={() => advancePhase(phase.id)}
                        style={{
                          borderRadius: 12,
                          padding: "10px 14px",
                          border: "1px solid #86EFAC",
                          background: "#16A34A",
                          color: "white",
                          cursor: "pointer",
                          fontWeight: 800,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 8,
                        }}
                      >
                        Advance to Phase {phase.id + 1} <ArrowRight size={18} />
                      </button>
                    )}
                  </div>

                  {/* Exit criteria */}
                  <div style={{ padding: 12, borderRadius: 12, background: "#ECFDF5", border: "1px solid #BBF7D0", marginBottom: 14 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <Info size={18} color="#166534" />
                      <div style={{ fontWeight: 900, color: "#065F46" }}>
                        Exit Criteria ({criteriaProg.completed}/{criteriaProg.total} complete)
                      </div>
                    </div>

                    <div style={{ display: "grid", gap: 6 }}>
                      {(exitCriteria[phase.id] || []).map((criteria, idx) => {
                        const isComplete = completedCriteria[`${phase.id}-${idx}`];
                        return (
                          <div
                            key={idx}
                            onClick={() => {
                              if (locked) return;
                              toggleCriteria(phase.id, idx);
                            }}
                            style={{
                              display: "flex",
                              gap: 10,
                              alignItems: "flex-start",
                              padding: "8px 10px",
                              borderRadius: 10,
                              cursor: locked ? "not-allowed" : "pointer",
                              background: locked ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.7)",
                            }}
                          >
                            {isComplete ? (
                              <CheckCircle2 size={18} color={locked ? "#9CA3AF" : "#16A34A"} style={{ marginTop: 2 }} />
                            ) : (
                              <Circle size={18} color="#9CA3AF" style={{ marginTop: 2 }} />
                            )}
                            <div
                              style={{
                                fontSize: 13,
                                color: locked ? "#9CA3AF" : isComplete ? "#6B7280" : "#111827",
                                textDecoration: isComplete && !locked ? "line-through" : "none",
                              }}
                            >
                              {criteria}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {criteriaProg.allComplete && !locked && (
                      <div style={{ marginTop: 10, padding: 10, borderRadius: 10, background: "#DCFCE7", color: "#166534", fontWeight: 900, textAlign: "center" }}>
                        ✓ Exit criteria met for this phase
                      </div>
                    )}
                  </div>

                  {/* Days / exercises */}
                  <div style={{ display: "grid", gap: 10 }}>
                    {phase.days.map((day) => {
                      const dayKey = `${phase.id}-${day.id}`;
                      const open = !!expandedDays[dayKey];

                      return (
                        <div key={day.id} style={{ border: "1px solid #E5E7EB", borderRadius: 16, overflow: "hidden" }}>
                          <div
                            onClick={() => toggleDay(phase.id, day.id)}
                            style={{
                              padding: 12,
                              background: "#F9FAFB",
                              cursor: "pointer",
                              display: "flex",
                              justifyContent: "space-between",
                              alignItems: "center",
                              gap: 10,
                            }}
                          >
                            <div style={{ fontWeight: 800 }}>{day.name}</div>
                            {open ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                          </div>

                          {open && (
                            <div style={{ padding: 12 }}>
                              {day.exercises.length === 0 ? (
                                <div style={{ fontSize: 13, color: "#6B7280", fontStyle: "italic" }}>
                                  Recovery / optional day — no checklist items.
                                </div>
                              ) : (
                                <div style={{ display: "grid", gap: 6 }}>
                                  {day.exercises.map((ex) => {
                                    const k = `${phase.id}-${day.id}-${ex.id}`;
                                    const done = !!completedExercises[k];
                                    return (
                                      <div
                                        key={ex.id}
                                        onClick={() => {
                                          if (locked) return;
                                          toggleExercise(phase.id, day.id, ex.id);
                                        }}
                                        style={{
                                          display: "flex",
                                          gap: 10,
                                          padding: "8px 10px",
                                          borderRadius: 12,
                                          background: "#FFFFFF",
                                          border: "1px solid #F3F4F6",
                                          cursor: locked ? "not-allowed" : "pointer",
                                          opacity: locked ? 0.7 : 1,
                                        }}
                                      >
                                        {done ? (
                                          <CheckCircle2 size={18} color={locked ? "#9CA3AF" : "#4F46E5"} style={{ marginTop: 2 }} />
                                        ) : (
                                          <Circle size={18} color="#9CA3AF" style={{ marginTop: 2 }} />
                                        )}

                                        <div style={{ flex: 1 }}>
                                          <div
                                            style={{
                                              fontSize: 13,
                                              fontWeight: 800,
                                              color: locked ? "#9CA3AF" : done ? "#6B7280" : "#111827",
                                              textDecoration: done && !locked ? "line-through" : "none",
                                            }}
                                          >
                                            {ex.name}
                                          </div>
                                          <div style={{ fontSize: 12, color: "#6B7280", marginTop: 2 }}>{ex.sets}</div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* Return to Training & Play */}
        <div
          style={{
            background: "white",
            borderRadius: 16,
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            padding: 20,
            marginTop: 16,
          }}
        >
          <h2 style={{ margin: 0, fontSize: 22 }}>Return to Training & Play</h2>
          <p style={{ margin: "6px 0 0", color: "#4B5563" }}>
            After completing Phase 6, use a 3-week reintegration to build sport exposure before unrestricted training & play.
          </p>

          <div
            style={{
              marginTop: 12,
              padding: 12,
              borderRadius: 12,
              border: "1px solid",
              borderColor: phase6Complete ? "#BBF7D0" : "#FDE68A",
              background: phase6Complete ? "#ECFDF5" : "#FFFBEB",
              color: phase6Complete ? "#065F46" : "#92400E",
              fontWeight: 800,
              display: "flex",
              gap: 10,
              alignItems: "flex-start",
            }}
          >
            {phase6Complete ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
            <div>
              {phase6Complete ? "Phase 6 exit criteria complete — ready to reintegrate." : "Finish Phase 6 exit criteria before ramping sport exposure."}
            </div>
          </div>

          <div style={{ marginTop: 14, display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            {reintegration.map((w) => (
              <div key={w.week} style={{ border: "1px solid #E5E7EB", borderRadius: 16, padding: 14 }}>
                <div style={{ fontWeight: 900 }}>{w.week}</div>
                <div style={{ marginTop: 10, fontSize: 13 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#6B7280" }}>Training volume</span>
                    <b>{w.training}%</b>
                  </div>
                  <div style={{ height: 8, background: "#F3F4F6", borderRadius: 999, marginTop: 6 }}>
                    <div style={{ height: 8, width: `${w.training}%`, background: "#4F46E5", borderRadius: 999 }} />
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", marginTop: 12 }}>
                    <span style={{ color: "#6B7280" }}>Game minutes</span>
                    <b>{w.game}%</b>
                  </div>
                  <div style={{ height: 8, background: "#F3F4F6", borderRadius: 999, marginTop: 6 }}>
                    <div style={{ height: 8, width: `${w.game}%`, background: "#6B7280", borderRadius: 999 }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14, padding: 12, borderRadius: 12, background: "#EEF2FF", border: "1px solid #C7D2FE" }}>
            <div style={{ fontWeight: 900, color: "#312E81" }}>Week 4+</div>
            <div style={{ marginTop: 4, fontSize: 13, color: "#3730A3" }}>Return to unrestricted training & play (if tolerated).</div>
          </div>

          <div style={{ marginTop: 14, fontSize: 12, color: "#6B7280" }}>
            Reminder: this programme is intended for non-severe muscle injuries and doesn’t replace medical guidance. Progress only when confident and without adverse 24h response.
          </div>
        </div>
      </div>
    </div>
  );
}
