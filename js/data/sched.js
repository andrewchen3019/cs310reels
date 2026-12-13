addReels("sched", [
  {
    id: "sched-metrics",
    title: "Turnaround vs response time ⏳",
    caption: "Compute them in your sleep.",
    tags: ["turnaround", "response time", "metrics"],
    frames: [
      L("Metrics", [
        "**Turnaround** = T_completion − T_arrival",
        "**Response** = T_first_run − T_arrival",
        "**Waiting** = time spent READY but not running",
        "**Throughput** = jobs completed / time",
        "**Fairness** (e.g., Jain's index, equal share)",
      ]),
      C("Example: A=100, B=10, C=10, all arrive at t=0", "FIFO (A,B,C):  finish 100, 110, 120\n  avg turnaround = (100+110+120)/3 = 110\n  avg response   = (0+100+110)/3   = 70\n\nSJF  (B,C,A):  finish 10, 20, 120\n  avg turnaround = (10+20+120)/3   = 50\n  avg response   = (0+10+20)/3     = 10", ""),
      Q("RR with quantum 1 on 3 jobs of length 5 arriving at t=0. Avg response time?", ["0", "1", "5", "13"], 1, "Responses 0, 1, 2 → avg 1. (Turnaround is terrible: 13, 14, 15 → 14.)"),
    ],
  },
  {
    id: "fifo-sjf-stcf",
    title: "FIFO → SJF → STCF 🪜",
    caption: "Relax one assumption at a time.",
    tags: ["FIFO", "SJF", "STCF", "assumptions", "convoy"],
    frames: [
      C("OSTEP workload assumptions", "A1  each job runs the same amount of time\nA2  all jobs arrive at the same time\nA3  once started, a job runs to completion\nA4  jobs only use the CPU (no I/O)\nA5  run time of each job is known", ""),
      L("FIFO", [
        "Run in arrival order, to completion",
        "Optimal turnaround **only if A1** (equal lengths)",
        "Bad: **convoy effect** — short jobs stuck behind a long one",
      ]),
      L("SJF (Shortest Job First)", [
        "Relaxes A1. Non-preemptive",
        "**Optimal avg turnaround if A2 holds** (all arrive together) — needs A5",
        "Bad: long job starts, then short jobs arrive → convoy again",
      ]),
      L("STCF (Shortest Time-to-Completion First)", [
        "Relaxes A2/A3: **preempt** when a job with less remaining time arrives",
        "**Optimal avg turnaround** (given A5)",
        "Bad: poor **response time**, long jobs can **starve**, needs known lengths",
      ]),
      Q("A (100) arrives at t=0; B and C (10 each) arrive at t=10. Avg turnaround under STCF?", ["50", "110", "103.33", "120"], 0, "STCF: A runs 0–10, B 10–20, C 20–30, A 30–120. Turnarounds: A=120, B=10, C=20 → 150/3 = 50. (Non-preemptive SJF: A finishes at 100 → (100+100+110)/3 ≈ 103.3.)"),
    ],
  },
  {
    id: "round-robin",
    title: "Round Robin: great response, awful turnaround 🔄",
    caption: "And the time-slice tradeoff.",
    tags: ["round robin", "time slice", "quantum"],
    frames: [
      L("RR", [
        "Run each job for a **time slice** (quantum), then move to the back of the queue",
        "Doesn't need A5 (no run-time knowledge)",
        "**Excellent response time**, **fair**",
        "Among the **worst turnaround** — especially for equal-length jobs (all finish near the end)",
      ]),
      L("Choosing the quantum", [
        "Too short → context-switch overhead dominates (and cache/TLB pollution)",
        "Too long → degenerates to FIFO, poor response",
        "Make the slice long enough to **amortize** switch cost (e.g., switch 1 ms, slice 10 ms → ~10% overhead)",
      ]),
      Q("When is RR's turnaround especially bad compared with FIFO?", ["Jobs of very different lengths", "All jobs have the same length", "Only one job", "Jobs do I/O"], 1, "With equal lengths, FIFO is optimal, while RR makes every job finish near the end."),
    ],
  },
  {
    id: "mlfq",
    title: "MLFQ fixes: the OSTEP rules 🧠",
    caption: "Answers to lecture's gaming & starvation questions: allotments and priority boosts.",
    tags: ["MLFQ", "priority boost", "gaming"],
    frames: [
      C("The rules (OSTEP)", "1. Pri(A) > Pri(B) → A runs\n2. Pri(A) = Pri(B) → RR between them\n3. New job → top priority\n4. Once a job uses its time ALLOTMENT at a level\n   (no matter how many times it gave up the CPU),\n   its priority drops\n5. Every period S → boost ALL jobs to the top", ""),
      L("Why each rule", [
        "Rule 3: assume new jobs are short/interactive → good response",
        "Rule 4: CPU-bound jobs sink; the **allotment accounting** stops **gaming** (yielding at 99% of the slice to stay high)",
        "Rule 5: **avoids starvation** of low-priority jobs and handles **phase changes** (CPU-bound → interactive)",
      ]),
      L("Tuning knobs", ["# of queues", "Slice per queue (often longer at lower priorities)", "Boost period S ('voo-doo constant')"]),
      Q("What problem does the priority boost (Rule 5) solve?", ["Gaming the scheduler", "Starvation of long-running jobs and jobs that become interactive", "Convoy effect in FIFO", "Priority inversion"], 1, "Without boosts, many interactive jobs could monopolize the top queues forever."),
      Q("Old rule: 'if a job gives up the CPU before its slice ends, it keeps its priority.' What attack does this allow?", ["Fork bomb", "Issue an I/O just before the slice ends to stay at top priority forever", "Priority inversion", "Thrashing"], 1, "That's why Rule 4 counts total allotment used at a level."),
    ],
  },
  {
    id: "lottery",
    title: "Lottery scheduling 🎟️",
    caption: "Proportional share with randomness.",
    tags: ["lottery", "tickets", "stride", "proportional share"],
    frames: [
      L("How it works", [
        "Each job holds **tickets**; each slice draw a random ticket → winner runs",
        "Share of CPU ∝ share of tickets (in expectation)",
        "Implementation: random number in [0, total), walk a list summing tickets",
      ]),
      L("Mechanisms", [
        "**Ticket currency**: users allocate tickets among their own jobs",
        "**Ticket transfer**: client gives tickets to server while waiting on it",
        "**Ticket inflation**: a job raises its own tickets (only among trusting jobs)",
      ]),
      L("Good / bad", [
        "✅ Simple, little state, naturally handles new jobs",
        "❌ **Unfair over short timescales** (randomness)",
        "❌ How to assign tickets? Not great for I/O-bound/interactive",
        "Stride scheduling = deterministic version (pass += stride = BIG/tickets; run min pass)",
      ]),
      Q("A has 75 tickets, B has 25. Over 1000 slices, roughly how many does A get?", ["500", "750", "1000", "250"], 1, "Expected share is 75%."),
    ],
  },
  {
    id: "priority-inversion",
    title: "Priority inversion (Mars Pathfinder) 🚀",
    caption: "The high-priority task waits on… the medium one?!",
    tags: ["priority inversion", "priority inheritance"],
    frames: [
      C("Scenario", "L (low)   acquires lock X\nH (high)  wakes, needs X → blocks\nM (med)   wakes, CPU-bound → preempts L\n          L never runs → never releases X\n          ⇒ H effectively waits for M  ❌", ""),
      L("Fixes", [
        "**Priority inheritance**: while H waits for a lock L holds, L runs at H's priority → M can't preempt it",
        "**Priority ceiling**: lock has a priority = highest of its users; holder runs at that",
        "Disable preemption during short critical sections",
      ]),
      Q("Under priority inheritance, when does L return to its original priority?", ["Immediately when M finishes", "When it releases the lock H was waiting for", "Never", "At the next priority boost"], 1, "The inheritance lasts only as long as it blocks the high-priority waiter."),
    ],
  },
  {
    id: "multicore-sched",
    title: "Scheduling on many cores 🧮",
    caption: "One queue or many?",
    tags: ["multicore", "affinity", "load balancing", "work stealing"],
    frames: [
      L("Single shared queue (SQMS)", [
        "✅ Simple, naturally load-balanced",
        "❌ **Lock contention** on the queue as cores grow",
        "❌ Poor **cache affinity**: jobs bounce between cores, losing warm caches/TLB",
      ]),
      L("Per-CPU queues (MQMS)", [
        "✅ Scalable (no shared lock), good **affinity**",
        "❌ **Load imbalance**: one core idle while another has a queue",
        "Fix: **migration** / **work stealing** — idle core peeks at others and steals work (don't peek too often!)",
      ]),
      Q("Why not migrate a job every time a queue is slightly longer?", ["It's illegal", "Migration costs cache/TLB warmth and needs cross-core locking — balance vs affinity", "Jobs can't move", "It causes priority inversion"], 1, "Migration has real costs; balance it against locality."),
    ],
  },
  {
    id: "linux-sched-history",
    title: "Linux schedulers: RR → O(N) → O(1) → CFS → EEVDF 📜",
    caption: "The evolution in one reel.",
    tags: ["linux", "O(1)", "CFS", "EEVDF", "O(N)"],
    frames: [
      L("Early & O(N) (2.4)", [
        "Simple **round-robin** style, one global runqueue",
        "O(N): each schedule() **scans all runnable tasks** computing a 'goodness' value; epochs recompute timeslices",
        "Doesn't scale with many tasks / cores",
      ]),
      L("O(1) (2.6.0)", [
        "**Per-CPU** runqueues, 140 priority levels",
        "**Active** + **expired** arrays, each a list per priority + **bitmap** → find highest priority in constant time",
        "Task used its timeslice → goes to **expired**; when active is empty, **swap** the arrays (pointer swap)",
        "Interactivity heuristics (sleep time → dynamic priority bonus) got complex & gameable",
      ]),
      L("CFS (2.6.23)", [
        "Goal: **ideal fair** share. Track **vruntime** = runtime scaled by weight (nice)",
        "Tasks in a **red-black tree** keyed by vruntime; run the **leftmost** (smallest vruntime) — O(log n)",
        "Slice ≈ `sched_latency × weight / total_weight`, floored by min granularity",
        "Waking tasks get vruntime ≈ `min_vruntime` so sleepers can't hoard credit",
      ]),
      L("EEVDF (6.6, 2023)", [
        "Each task has **lag** (service owed vs ideal) and a **virtual deadline** = eligible time + requested slice / weight",
        "Pick among **eligible** tasks (lag ≥ 0) the one with the **earliest virtual deadline**",
        "Latency-sensitive tasks request **shorter slices** → earlier deadlines → run sooner, **without** getting more total CPU",
      ]),
      Q("High-level difference between CFS and EEVDF?", ["EEVDF ignores nice values", "CFS picks the min-vruntime task (fairness only, latency via heuristics); EEVDF adds eligibility + virtual deadlines so latency needs are expressed directly", "CFS is O(1)", "EEVDF uses MLFQ queues"], 1, "EEVDF keeps fairness but replaces ad-hoc latency heuristics with deadlines."),
    ],
  },
  {
    id: "o1-vs-mlfq",
    title: "O(1) vs MLFQ: starvation 🆚",
    caption: "Why O(1) doesn't need a priority boost.",
    tags: ["O(1)", "MLFQ", "starvation", "expired array"],
    frames: [
      T("Baseline MLFQ", "Low-priority tasks can **starve** while higher queues are non-empty → needs a periodic **priority boost** (Rule 5)."),
      T("O(1)'s design", "A task that uses up its timeslice moves to the **expired** array. High-priority tasks can't keep running forever: once they've used their slice they wait in expired too. When the **active array empties**, arrays swap — so **every runnable task runs once per epoch**, even the lowest priority."),
      L("Design choices to reason about", [
        "Bitmap + per-priority lists → O(1) pick instead of O(N) scan",
        "Array **swap** instead of recomputing every task's timeslice",
        "Per-CPU runqueues → less lock contention, better affinity (load balancer migrates)",
        "Interactive tasks could be re-inserted into *active* (unless expired tasks waited too long) → heuristics = complexity",
      ]),
      Q("In O(1), what prevents a low-priority task from starving?", ["A random lottery", "Higher-priority tasks move to the expired array after their slice; once active is empty, arrays swap and the low task gets its turn", "Priority boosts every S ms", "Its vruntime"], 1, "Starvation avoidance is structural (epochs), not a boost."),
    ],
  },
]);
