addReels("power", [
  {
    id: "pm-goals",
    title: "Why does the OS manage power? 🔋",
    caption: "Battery, heat, money — without hurting responsiveness.",
    tags: ["power management", "energy", "goals"],
    frames: [
      L("Goals", [
        "**Extend battery life** (mobile)",
        "**Reduce energy cost** & cooling (datacenters)",
        "Stay within **thermal / power limits**",
        "…while meeting **performance & responsiveness** targets",
      ]),
      C("Physics", "P_dynamic ∝ C · V² · f      (switching)\nP_static  = leakage (whenever powered)\nEnergy    = Power × Time", ""),
      T("Two regimes", "**Busy** → run at the right speed (DVFS / P-states). **Idle** → enter low-power idle states (C-states). **Whole system idle** → sleep / hibernate."),
      Q("Energy vs power: halving power but doubling run time does what to energy?", ["Halves it", "Same energy", "Doubles it", "Quarters it"], 1, "E = P × t: (P/2)(2t) = Pt. That's why race-to-idle vs slow-and-steady is a real tradeoff."),
    ],
  },
  {
    id: "dvfs",
    title: "DVFS: slow down to save power 🐢",
    caption: "Dynamic Voltage & Frequency Scaling during utilization.",
    tags: ["DVFS", "P-state", "governor", "race to idle"],
    frames: [
      L("Idea", [
        "Lower **frequency** → can also lower **voltage** → power drops ~ **V²f** (roughly cubic in f)",
        "Different operating points = **P-states**",
        "OS **governor** picks based on utilization (e.g., ondemand, schedutil)",
      ]),
      L("Tradeoffs", [
        "Lower f → task takes **longer** → static/leakage energy accumulates, latency rises",
        "**Race-to-idle**: run fast, then drop into a deep idle state — can win when static power is high",
        "Memory-bound work doesn't speed up much with f → run slower for free",
        "Switching P-states has latency",
      ]),
      Q("Why does reducing voltage matter more than reducing frequency alone?", ["Voltage is linear in power", "Dynamic power scales with V², so lowering V gives quadratic savings (and lower f is what allows lower V)", "Frequency doesn't affect power", "Voltage controls the disk"], 1, "P ∝ CV²f."),
    ],
  },
  {
    id: "idle-states",
    title: "C-states: deeper sleep, slower wake 😴",
    caption: "Power savings vs wakeup latency.",
    tags: ["C-state", "idle", "wakeup latency", "target residency"],
    frames: [
      C("Idle states", "C0  running\nC1  halt: clock gated           tiny savings,   ~1 µs wake\nC3  caches flushed, PLL off     more savings,   ~tens µs\nC6  core power gated, state     big savings,    ~100+ µs\n    saved to SRAM", "Exact numbers vary by CPU."),
      L("Tradeoff", [
        "Deeper state ⇒ **less power** but **longer wakeup latency** and an **energy cost to enter/exit**",
        "Only worth it if the idle period exceeds the **break-even (target residency)** time",
        "OS idle governor **predicts** idle length (next timer, history) and checks **latency constraints**",
      ]),
      Q("The CPU will be idle for 20 µs. A state saves lots of power but needs 100 µs target residency. Use it?", ["Yes, always go deepest", "No — entry/exit cost exceeds savings and wakeup is too slow", "Only on battery", "Only for GPUs"], 1, "Pick the deepest state whose residency/latency fits the predicted idle time."),
    ],
  },
  {
    id: "sleep-hibernate",
    title: "Sleep vs hibernate 🌙",
    caption: "System-wide power states.",
    tags: ["suspend", "hibernate", "S3", "S4"],
    frames: [
      C("Compare", "                 Sleep (S3, suspend-to-RAM)   Hibernate (S4, suspend-to-disk)\nMemory           stays powered (self-refresh) image written to disk\nPower draw       small                        ~zero (off)\nResume           fast (seconds or less)       slow (reload image)\nPower loss       state LOST                   state survives", ""),
      L("Steps (both)", [
        "Freeze processes, tell **drivers** to save state & quiesce devices",
        "Sleep: power down all but RAM; wake event → restore devices",
        "Hibernate: snapshot memory to disk, power off; boot → load image → restore",
      ]),
      Q("Laptop battery fully dies while closed. Which mode keeps your open apps?", ["Sleep", "Hibernate", "Both", "Neither"], 1, "Sleep needs power to keep DRAM refreshed."),
    ],
  },
]);
