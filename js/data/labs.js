// Lab reels describe the standard xv6-style versions of each lab.
// Your course's exact specs may differ — check them against your own handout/code.
addReels("labs", [
  {
    id: "lab-util",
    title: "Lab Util: pipes, fork & fds in practice 🛠️",
    caption: "sleep, pingpong, primes, find, xargs-style programs.",
    tags: ["util", "primes", "pingpong", "xargs"],
    frames: [
      L("What it exercises", [
        "Writing **user programs** against the xv6 syscall API",
        "**pingpong**: two pipes (one per direction), parent ↔ child exchange a byte",
        "**primes**: pipeline sieve — each process reads from its left pipe, prints the first number p, forwards non-multiples of p to a new child",
        "**find**: open dirs, read `struct dirent`s, `stat` each, recurse (skip `.`/`..`)",
        "**xargs**: read lines from stdin, `fork` + `exec` the command with extra args, `wait`",
      ]),
      L("Why it works / common bugs", [
        "**Close unused pipe ends** — otherwise reads never get EOF and xv6 runs out of its 16 fds",
        "Parent must `wait()` for children so output finishes and zombies are reaped",
        "Recursion in primes ends when the left pipe returns EOF (read() == 0)",
      ]),
      Q("In primes, the first process writes 2..35 then closes its write end. How does the last process know to stop?", ["It counts to 35", "Each stage closes its write end when its input hits EOF, so EOF cascades down the pipeline", "A signal", "A shared variable"], 1, "EOF propagates stage by stage."),
    ],
  },
  {
    id: "lab-alarm",
    title: "Lab Alarm: a mini signal handler ⏰",
    caption: "sigalarm(n, fn) + sigreturn() — an upcall implementation.",
    tags: ["alarm", "sigalarm", "sigreturn", "upcall", "trapframe"],
    frames: [
      C("State added to struct proc", "int alarm_interval;          // n ticks (0 = off)\nuint64 alarm_handler;        // user VA of fn\nint ticks_since;             // counter\nint in_handler;              // prevent re-entry\nstruct trapframe alarm_tf;   // saved user state", ""),
      C("usertrap(): on timer interrupt (which_dev == 2)", "if (p->alarm_interval && !p->in_handler &&\n    ++p->ticks_since >= p->alarm_interval) {\n  p->ticks_since = 0;\n  p->alarm_tf = *p->trapframe;    // save ALL user regs\n  p->trapframe->epc = p->alarm_handler;\n  p->in_handler = 1;\n}\nyield();", "On return to user, sret jumps into the handler."),
      C("sys_sigreturn()", "*p->trapframe = p->alarm_tf;     // restore regs + epc\np->in_handler = 0;\nreturn p->trapframe->a0;          // !", "syscall() overwrites trapframe->a0 with our return value — return the restored a0 so it isn't clobbered."),
      L("Why it meets the spec", [
        "Interrupted code resumes **exactly** where it was with **all** registers intact (full trapframe copy)",
        "Handler is **not re-entered** while running (`in_handler`)",
        "Only counts ticks for the process that's actually running (it's in usertrap for *its* timer interrupt)",
      ]),
      Q("If sigreturn only restored epc (not the other registers), what breaks?", ["Nothing", "The interrupted code resumes with registers clobbered by the handler (caller-saved regs etc.)", "The timer stops", "The kernel panics"], 1, "The handler is ordinary C code and uses registers freely; the interrupted code didn't 'call' it."),
    ],
    tip: "Trace the state: ticks_since, in_handler, saved epc — at each timer tick and at sigreturn.",
  },
  {
    id: "lab-memory",
    title: "Lab Memory: tracing dmalloc / dfree 🧮",
    caption: "Know exactly how allocator state changes per call.",
    tags: ["dmalloc", "dfree", "allocator", "header", "canary"],
    frames: [
      T("Heads up", "This reel describes a typical **debugging allocator** design. Match it against **your** implementation & handout."),
      C("Typical block layout", "[ header: size, magic/status, (file:line) ][ user payload ... ][ trailer canary ]\n                                         ^\n                                pointer returned by dmalloc", ""),
      L("dmalloc(sz)", [
        "Check for **overflow** in sz + metadata sizes → fail (update fail stats) if so",
        "Allocate sz + header + trailer from the underlying allocator",
        "Fill header (size, ACTIVE magic), write canary after payload",
        "Update stats: active count/size, total count/size, heap min/max",
      ]),
      L("dfree(ptr)", [
        "NULL → no-op",
        "**Invalid free**: ptr outside heap range or header magic wrong → report",
        "**Double free**: header says already FREED → report",
        "**Boundary write**: canary changed → report",
        "Mark FREED, update active stats, release memory",
      ]),
      Q("Program: p = dmalloc(10); q = dmalloc(20); dfree(p); — active allocations count and active bytes?", ["2 and 30", "1 and 20", "1 and 10", "0 and 0"], 1, "Only q remains active: 1 allocation of 20 bytes (payload bytes)."),
    ],
    tip: "Exam style: given a sequence of dmalloc/dfree calls, show the stats and which errors get detected.",
  },
  {
    id: "lab-cow",
    title: "Lab CoW: copy-on-write fork 🐄",
    caption: "Share pages read-only, copy on the first write fault.",
    tags: ["cow", "uvmcopy", "refcount", "page fault", "copyout"],
    frames: [
      L("fork → uvmcopy()", [
        "Don't allocate/copy: map the child's PTE to the **same physical page**",
        "Clear **PTE_W** in **both** parent and child; set a **PTE_COW** flag (an RSW bit) if the page was writable",
        "Increment the page's **reference count**",
      ]),
      C("usertrap(): store page fault", "if (r_scause() == 15) {          // store/AMO page fault\n  va = r_stval();\n  pte = walk(p->pagetable, va, 0);\n  if (pte && (*pte & PTE_COW)) {\n    // refcnt == 1 → just make it writable again\n    // else: mem = kalloc(); memmove(mem, old, PGSIZE);\n    //       map mem with PTE_W, clear PTE_COW;\n    //       kfree(old)  (decrements refcount)\n  } else kill(p);\n}", "Then return — the store instruction re-executes and succeeds."),
      L("Easy-to-miss parts", [
        "**kfree** only frees when refcount drops to 0; **kalloc** sets it to 1",
        "**copyout()**: the kernel writes user memory via a software walk → no fault happens → must do the COW copy there too",
        "Read-only pages (text) must **not** become writable",
        "Out of memory during a fault → kill the process",
        "Refcount array protected by a lock (multiple CPUs)",
      ]),
      Q("Parent forks; child writes page X; then parent writes page X. How many page copies occur?", ["0", "1", "2", "3"], 1, "Child's write copies (refcount 2→1 on original). Parent's write: refcount is 1 → just set PTE_W, no copy."),
    ],
    tip: "Trace per fault: PTE flags in both page tables + refcount of each physical page.",
  },
  {
    id: "lab-sync",
    title: "Lab Sync: reasoning about locks 🔐",
    caption: "Why your locking is correct — and fast enough.",
    tags: ["sync", "contention", "per-cpu", "lock"],
    frames: [
      T("Heads up", "Your Sync lab's exact task may differ. These are the arguments you should be able to make about **any** lock-based solution."),
      L("Correctness questions", [
        "What **invariant** does each lock protect? Which fields?",
        "Is every access to that state done **while holding** the lock?",
        "Waiting: `while` loop around sleep/wait — never `if`",
        "No **lost wakeups**: condition check & sleep atomic w.r.t. the waker",
        "Multiple locks → **global order** (no deadlock)",
      ]),
      L("Performance patterns (contention)", [
        "**Split a big lock** into finer ones: e.g., per-CPU free lists (steal from others when empty), hash-bucketed buffer cache with a lock per bucket",
        "Shorten critical sections; do slow work outside",
        "Spinlock for short sections, sleeplock when holding across I/O",
      ]),
      Q("With per-CPU free lists, CPU 0's list is empty. What must kalloc do while respecting lock order?", ["Panic", "Steal pages from another CPU's list, acquiring locks in a consistent order (or never holding two at once)", "Return 0 immediately", "Disable all locks"], 1, "Stealing avoids false OOM; ordering avoids deadlock between two CPUs stealing from each other."),
    ],
  },
  {
    id: "lab-sched",
    title: "Lab Sched: where scheduling lives in xv6 ⏲️",
    caption: "Hooks you'd touch to implement a new policy.",
    tags: ["sched", "scheduler()", "yield", "proc.c"],
    frames: [
      T("Heads up", "Whatever policy your lab implemented (priorities, MLFQ, lottery, stride…), know these hook points and be able to trace per-tick state."),
      L("Hook points", [
        "`struct proc`: add policy state (priority, tickets, ticks used, pass…)",
        "`allocproc()` / `fork()`: initialize / inherit it",
        "`scheduler()` (proc.c): **choose** which RUNNABLE proc to run instead of simple round-robin",
        "`usertrap()`/`kerneltrap()` on timer (devintr()==2): account ticks, decide whether to `yield()` (demotion / quantum expiry)",
        "`wakeup()` / sleep: e.g., keep or reset priority for I/O-bound procs",
      ]),
      L("Correctness details", [
        "Hold `p->lock` when reading/writing `p->state`",
        "Scheduler runs with interrupts enabled between scans to avoid deadlock when nothing is runnable",
        "Starvation: does your policy need a boost/aging?",
      ]),
      Q("Where does a running xv6 process lose the CPU because its quantum expired?", ["In scheduler()", "In usertrap/kerneltrap calling yield() after a timer interrupt", "In swtch", "In exec"], 1, "The timer interrupt path calls yield(), which marks it RUNNABLE and switches to the scheduler."),
    ],
  },
  {
    id: "lab-thread",
    title: "Lab Thread: user-level threads 🧵",
    caption: "uthread: thread_switch is swtch in user space.",
    tags: ["uthread", "thread_switch", "context", "barrier"],
    frames: [
      C("uthread pieces", "struct thread {\n  char stack[STACK_SIZE];\n  int state;               // FREE, RUNNING, RUNNABLE\n  struct context ctx;      // ra, sp, s0-s11\n};\n\nthread_create(func):\n  t->ctx.ra = (uint64)func;                 // 'return' into func\n  t->ctx.sp = (uint64)t->stack + STACK_SIZE; // stack grows DOWN\n\nthread_schedule():\n  pick next RUNNABLE, thread_switch(&cur->ctx, &next->ctx)", ""),
      L("Why it works", [
        "`thread_switch` is called as a function → only **callee-saved** regs need saving (same reasoning as kernel `swtch`)",
        "Setting `ra` to func makes the first switch 'return' into the new thread",
        "`sp` must point at the **top** (high end) of the stack array",
        "Cooperative: threads only switch when they call `thread_yield()` (N:1, no preemption)",
      ]),
      L("Related parts (pthreads)", [
        "Hash table with races → add a lock per bucket (correctness + parallelism)",
        "**Barrier** with mutex + cond: count arrivals, last thread bumps `round` and broadcasts; others wait in a loop on the round number",
      ]),
      Q("If thread_create set sp to the BOTTOM (lowest address) of the stack array, what happens?", ["Works fine", "The first push writes below the array, corrupting other memory", "Stack overflow detection triggers", "Thread never runs"], 1, "RISC-V stacks grow downward."),
    ],
  },
]);
