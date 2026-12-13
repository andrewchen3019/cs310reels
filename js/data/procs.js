addReels("procs", [
  {
    id: "program-process-thread",
    title: "Program vs Process vs Thread",
    caption: "Recipe vs cooking vs one cook. Not the same thing!",
    tags: ["program", "process", "thread"],
    frames: [
      L("Definitions", [
        "**Program**: passive code + static data on disk (an ELF file)",
        "**Process**: a program *in execution* — an **address space** + one or more threads + OS resources (pid, open fds, cwd)",
        "**Thread**: a single sequential execution stream — **PC, registers, stack**",
      ]),
      C("Who owns what", "Shared by all threads in a process    Per-thread\n-----------------------------------  ----------------\ncode, globals, heap                  PC + registers\naddress space / page table           stack\nopen file descriptors                thread state\npid, cwd, signal handlers            (scheduler info)", "Processes = isolation unit. Threads = scheduling / concurrency unit."),
      L("Purpose", [
        "Processes → **protection/isolation** (separate address spaces)",
        "Threads → **concurrency** inside one protection domain, cheap sharing via memory",
      ]),
      Q("Two threads of the same process each declare a local variable `int x` inside a function. Are they the same memory?", ["Yes, threads share everything", "No — locals live on each thread's own stack", "Only if x is static", "Depends on the scheduler"], 1, "Each thread has its own stack. Globals and heap are shared; stack locals are not (unless you pass a pointer around)."),
    ],
  },
  {
    id: "state-machine",
    title: "The process state machine 🔁",
    caption: "RUNNING, READY, BLOCKED… and when you move between them.",
    tags: ["states", "runnable", "blocked", "zombie"],
    frames: [
      C("States", "            admitted          scheduled\n  NEW ───────────▶ READY ─────────────▶ RUNNING ──exit──▶ TERMINATED\n                    ▲  ◀──────────────────┘ │               (zombie)\n                    │   preempted / yield    │\n                    │                        │ wait for I/O,\n                    │   event / I/O done     │ lock, child…\n                    └────── BLOCKED ◀────────┘", "READY = could run, waiting for a CPU. BLOCKED = can't run until an event."),
      L("Transitions", [
        "READY → RUNNING: **scheduler dispatch**",
        "RUNNING → READY: **timer interrupt / yield** (preemption)",
        "RUNNING → BLOCKED: syscall that must **wait** (read on empty pipe, `wait()`, sleep, sleeplock)",
        "BLOCKED → READY: the event happens (**wakeup** from interrupt handler or another thread)",
        "RUNNING → TERMINATED: `exit()` — stays a **zombie** until parent `wait()`s",
      ]),
      C("xv6 names (enum procstate)", "UNUSED, USED, SLEEPING, RUNNABLE, RUNNING, ZOMBIE\n\nUSED      ≈ being created (allocproc)\nSLEEPING  ≈ BLOCKED\nRUNNABLE  ≈ READY", ""),
      Q("Can a process go directly from BLOCKED to RUNNING?", ["Yes, when the I/O completes", "No — it becomes READY and must be picked by the scheduler", "Only on multicore", "Only for kernel threads"], 1, "wakeup() just marks it RUNNABLE. Only the scheduler moves READY → RUNNING."),
    ],
    tip: "Why does a zombie exist? So the parent can still retrieve the exit status via wait().",
  },
  {
    id: "threading-models",
    title: "1:1 vs N:1 threads ⚖️",
    caption: "Kernel threads vs user-level threads: the tradeoffs examiners love.",
    tags: ["1:1", "N:1", "user threads", "kernel threads"],
    frames: [
      T("The question", "How many **kernel-visible** threads back your **user-level** threads?"),
      L("1:1 (kernel threads: Linux pthreads, Lab Thread's clone)", [
        "✅ Blocking syscall blocks **only that thread**",
        "✅ True **parallelism** on multiple cores",
        "✅ Kernel can preempt fairly",
        "❌ Create / switch / sync goes through the **kernel** (syscall + trap overhead)",
        "❌ Kernel memory per thread",
      ]),
      L("N:1 (user-level threads; preempt via SIGALRM)", [
        "✅ Switches are just function calls — **very fast**",
        "✅ Custom scheduling policy per app; works on any OS",
        "❌ One blocking syscall/page fault blocks **all** N threads (kernel sees 1)",
        "❌ **No multicore parallelism**",
        "❌ No preemption unless you use timer signals (upcalls)",
      ]),
      Q("A program with 8 user-level threads (N:1) runs on an 8-core machine. Max threads executing simultaneously?", ["8", "1", "4", "Depends on the time slice"], 1, "The kernel only sees one schedulable entity, so it runs on at most one core at a time."),
    ],
    tip: "N:M (scheduler activations) is on the 'can ignore' list.",
  },
  {
    id: "xv6-proc",
    title: "How xv6 implements processes",
    caption: "struct proc, kernel stacks, and swtch into the scheduler.",
    tags: ["xv6", "struct proc", "swtch", "scheduler"],
    frames: [
      C("struct proc (kernel/proc.h)", "struct proc {\n  struct spinlock lock;\n  enum procstate state;   // UNUSED..ZOMBIE\n  void *chan;             // sleeping on what?\n  int killed, xstate, pid;\n  struct proc *parent;\n  uint64 kstack;          // per-process kernel stack\n  uint64 sz;\n  pagetable_t pagetable;  // user page table\n  struct trapframe *trapframe; // saved user regs\n  struct context context; // saved kernel regs (swtch)\n  struct file *ofile[NOFILE];\n  struct inode *cwd;\n};", ""),
      T("Threads in xv6", "Each process = **one user thread + one kernel thread** (its kernel stack). Each CPU also has a **scheduler thread**."),
      C("Context switch path", "timer intr → usertrap → yield()\n  acquire(&p->lock); p->state = RUNNABLE;\n  sched() → swtch(&p->context, &mycpu()->context)\n                   │\n       scheduler(): loop over proc[]\n         if RUNNABLE: state = RUNNING\n           swtch(&c->context, &p->context)", "Two swtch's per switch: proc → scheduler → next proc."),
      L("swtch details", [
        "Saves/restores only **callee-saved** regs: `ra`, `sp`, `s0–s11`",
        "Caller-saved regs were already saved by the C caller (it's a function call)",
        "Returning from swtch 'returns' into the other thread (via the saved `ra`)",
        "`p->lock` is held across swtch → released by the *other* side",
      ]),
      Q("Why does swtch only save callee-saved registers?", ["Caller-saved regs are never used in the kernel", "swtch is called like a normal function, so the C compiler already saved caller-saved regs it needs", "The trapframe holds them", "RISC-V hardware saves them"], 1, "From the compiler's view swtch is a function call; it must preserve callee-saved regs, and the caller handles the rest."),
    ],
    tip: "Two different saved-register structs: trapframe (user regs, saved on trap) vs context (kernel regs, saved on swtch).",
  },
]);
