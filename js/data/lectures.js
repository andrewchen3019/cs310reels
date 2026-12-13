// Lecture alignment: every reel points at the CPS 310 lecture deck(s) it comes from,
// and the reels below were written straight from those slides (terminology, numbers,
// worked examples). Loaded after the topic files, before pictures.js.
//
// New reels carry `after: "<reel id>"` so they sit next to the related reel in the feed.
// Extra frames for existing reels are APPENDED (never inserted) so quiz-history keys stay stable.

(function () {
  // ---------- 1. Lecture numbers for the original reels (file numbering of the slide decks) ----------
  const LEC = {
    "os-roles": "1–2", "hw-primitives": "2", "trap-types": "3", "riscv-trap-hw": "2–3", "xv6-user-trap-path": "3",
    "xv6-kernel-traps": "3", "upcalls-signals": "3",
    "program-process-thread": "3, 8", "state-machine": "3, 8", "threading-models": "8", "xv6-proc": "8",
    "why-syscalls": "2", "xv6-syscall-impl": "2", "file-descriptors": "2", "fork": "2", "exec": "2", "pipe": "2",
    "dup-redirect": "2", "wait-exit": "2–3",
    "alloc-fragmentation": "4", "base-bounds": "5", "segmentation": "5", "paging": "5", "tlb": "6",
    "multilevel-pt": "5–6", "va-end-to-end": "6", "vm-tricks": "7",
    "concurrency-models": "9", "data-race": "9", "atomics-fences": "9–10", "lock-properties": "9", "spinlock": "10",
    "sleeplock": "10", "condition-variables": "11", "bounded-buffer": "11", "multicore-locks": "10–11",
    "mcs-lock": "11", "rw-locks": "11–12", "rcu": "12", "deadlock": "12–13",
    "sched-metrics": "13", "fifo-sjf-stcf": "13", "round-robin": "13", "mlfq": "13", "lottery": "14",
    "priority-inversion": "14", "multicore-sched": "14", "linux-sched-history": "14–15", "o1-vs-mlfq": "14",
    "device-big-picture": "15", "mmio": "15", "polling-vs-interrupts": "15–16", "plic-interrupts": "15–16", "dma": "15–16",
    "fs-layers": "16–17", "hdd": "16–17", "buffer-cache": "16", "fs-abstractions": "17", "unix-fs-api": "17–18",
    "vsfs": "18", "fat": "18", "ffs-index": "18", "ffs-cylinder-groups": "18", "extents-resident": "18",
    "crash-consistency": "19", "fsck": "19", "journaling": "19", "raid": "19",
    "pm-goals": "20", "dvfs": "20", "idle-states": "20", "sleep-hibernate": "20",
    "vm-abstraction": "21", "trap-and-emulate": "21", "hw-virt-extensions": "21", "shadow-page-tables": "21",
    "nested-paging": "21", "device-virt": "21",
    "cia": "22", "threat-model": "22", "meltdown": "22–23", "design-principles": "22–23", "tcb": "22–23",
    "authentication": "22", "authorization": "22",
    "monolithic": "24", "microkernel": "24", "exo-uni": "24", "read-across-archs": "24–25",
    "lab-alarm": "3", "lab-cow": "7",
    "gpu-fun": "26",
  };

  // ---------- 2. Frames appended to existing reels ----------
  const APPEND = {
    "concurrency-models": [
      L("Lecture 9 framing: the C10K problem", [
        "A server talks to **10,000 clients** at once. Options from lecture:",
        "**Sequential** `read()` per client → one slow client blocks everyone",
        "**Thread per client** → simple code, but 10k stacks + scheduler overhead",
        "**Event-driven**: one thread, `poll()` over an array of `struct pollfd { int fd; short events; short revents; }` with `POLLIN` / `POLLOUT`",
      ]),
    ],
    "ffs-cylinder-groups": [
      L("Lecture 18: why locality pays off (measurement study)", [
        "~**40%** of neighboring accesses go to the **same file** (or another file in the **same directory**)",
        "~**25%** go to files sharing the same **grandparent** directory (e.g. `a/b/c.txt` and `a/d/e.txt`)",
        "So FFS keeps a directory's files (inodes + data) in the **same cylinder group** → short seeks",
      ]),
    ],
    "lab-alarm": [
      C("alarmtest's three tests", "test0  the handler gets called at all (\"alarm!\")\ntest1  the interrupted code resumes correctly, registers intact,\n       and the alarm re-arms (periodic)\ntest2  no re-entrant calls while a handler is still running\nthen   usertests must still pass\nsigalarm(0, 0) turns alarms off", "Ticks count only while the process is running on the CPU (which_dev == 2 in usertrap)."),
      L("Warm-up questions from the handout", [
        "Function arguments live in **a0–a7** (e.g. the 13 in main's printf call)",
        "`printf(\"x=%d y=%d\", 3)` prints garbage for y: whatever happens to be in **a2**",
        "`backtrace()`: the frame pointer is in **s0/fp**; return address at **fp − 8**, saved previous fp at **fp − 16**; stop at the kernel stack page's bounds (`PGROUNDUP(fp)`)",
      ]),
    ],
    "lab-cow": [
      C("Warm-up: vmprint (graded)", "page table 0x0000000087f6e000\n ..0: pte 0x0000000021fda801 pa 0x0000000087f6a000\n .. ..0: pte 0x0000000021fda401 pa 0x0000000087f69000\n .. .. ..0: pte 0x0000000021fdac1f pa 0x0000000087f6b000\n ..255: pte 0x0000000021fdb401 pa 0x0000000087f6d000\n .. ..511: pte ... pa ...\n .. .. ..510: pte ... (trapframe)\n .. .. ..511: pte ... (trampoline)", "One line per VALID PTE, indented by depth; called for pid 1 at the end of exec."),
      L("Spec details (85% implementation)", [
        "Done when **cowtest** (simple, three, file) and **usertests** pass",
        "Refcounts: kalloc sets 1, fork increments, dropping a mapping decrements, kfree frees only at **0**; a fixed array indexed by `pa / 4096` is fine",
        "Mark COW PTEs with an **RSW** bit; `copyout()` must handle COW pages too; no memory on a COW fault → **kill** the process",
      ]),
      C("Performance evaluation (15%)", "user/benchmark <writable pages> <percent the child writes>\n  time from just before fork() until the child exits (µs),\n  using now() and print_us() from user/timer.h\nsweep percent 0..100 at a fixed page count, under base xv6\nand under CoW → plot both lines, find the BREAKEVEN %", "≤ 1-page PDF: graph, methodology, analysis."),
      Q("Which end of the sweep does CoW lose, and why?", ["0%: it copies everything up front", "100%: every page is still copied, plus a page-fault trap per page", "50%: refcounting is slow", "It never loses"], 1, "At 0% (e.g. fork then exec) CoW wins big. At 100% it does all the same copying as normal fork, plus the fault overhead."),
    ],
    "gpu-fun": [
      L("Lecture 26: the fix for DMA vs demand paging", [
        "`cudaMemcpy` moves data by **DMA**. If the OS paged that host buffer out mid-transfer, the DMA would read or write the wrong physical page",
        "So pin the host memory: `cudaMallocHost` / `cudaHostRegister`, or the driver copies through a **pinned staging buffer** (an extra copy)",
        "**Unified Virtual Memory**: one address space for CPU + GPU, pages migrated **on demand**, so there's no explicit `cudaMemcpy`",
      ]),
    ],
  };

  // ---------- 3. New reels written from the slides ----------
  const NEW = [
    // ===================== KERNEL =====================
    { topic: "kernel", after: "riscv-trap-hw", lec: "2",
      id: "ecall-stvec", title: "ecall → stvec: the syscall handshake 🤝",
      caption: "Which register holds what, and where the CPU jumps.",
      tags: ["ecall", "a7", "stvec", "vectored", "sret"],
      frames: [
        C("Calling convention (Lecture 2)", "a7      = syscall number   (e.g. SYS_write)\na0..a6  = arguments\necall   → trap into the kernel\na0      = return value (set by the kernel)", "Same convention xv6 uses in usys.S."),
        L("What ecall does in hardware", [
          "Saves the **PC** (→ `sepc`) and the **mode** it came from",
          "Switches to **Supervisor** mode",
          "Jumps to the address in **`stvec`**",
        ]),
        L("What the OS handler does", [
          "Saves **all** user registers (xv6: into the trapframe)",
          "Looks up `syscalls[a7]` in the **syscall table** and calls it",
          "Writes the result into saved **a0**, restores registers, `sret`",
        ]),
        C("stvec MODE bits", "MODE 00 = Direct    → every trap jumps to BASE      (xv6 uses this)\nMODE 01 = Vectored  → interrupts jump to BASE + 4*cause", ""),
        Q("In Direct mode, how does the handler tell a timer interrupt apart from an ecall?", ["It can't", "It reads `scause`", "It reads a7", "The CPU jumps to a different BASE"], 1, "Direct mode sends everything to one entry point, so software decodes `scause`. Vectored mode spreads interrupts across BASE + 4×cause."),
      ],
      tip: "Exam pattern: 'what is in a7 / a0 at the moment of ecall, and after sret?'" },

    // ===================== PROCS / THREADS =====================
    { topic: "procs", after: "threading-models", lec: "8",
      id: "pcb-vs-tcb", title: "PCB vs TCB: what's per-thread? 🧾",
      caption: "Threads share a process; each keeps its own registers, stack and state.",
      tags: ["PCB", "TCB", "pthread", "per-thread state"],
      frames: [
        C("Split the state (Lecture 8)", "Per PROCESS (PCB)            Per THREAD (TCB)\n-------------------------    ----------------------\naddress space / page table   registers (incl. PC, SP)\nopen file descriptors        stack\ncode, static data, heap      state (RUNNING, READY…)\npid, parent, cwd", ""),
        L("Thread lifecycle (pthreads)", [
          "`pthread_create` → **Created** → Ready",
          "Ready ⇄ Running (scheduled / preempted, `pthread_yield`)",
          "Running → Blocked (waiting) → Ready",
          "`pthread_exit` → **Zombie** until `pthread_join` collects it",
        ]),
        L("xv6 (Lecture 8)", [
          "Each process has **two threads**: user thread Pi.U and kernel thread Pi.K (its kernel stack)",
          "Plus one **scheduler thread per core**",
          "Kernel threads share the **kernel page table**",
          "`swtch` saves only `ra`, `sp` and the **callee-saved** registers (s0–s11)",
        ]),
        Q("Two threads in the same process call `open()` and get fds 3 and 4. Can thread A `read(4, …)`?", ["No, fds are per-thread", "Yes, the fd table is per-process state", "Only after pthread_join", "Only with a lock"], 1, "File descriptors live in the PCB, so every thread of the process shares them."),
      ] },

    // ===================== VIRTUAL MEMORY =====================
    { topic: "vm", after: "alloc-fragmentation", lec: "4",
      id: "alloc-mechanisms-xv6", title: "Allocator mechanisms vs policies 🧱",
      caption: "Separate how you track memory from which block you pick.",
      tags: ["free list", "splitting", "coalescing", "slab", "kalloc", "sbrk"],
      frames: [
        L("Mechanisms (Lecture 4)", [
          "**Free list**: track free chunks, **embedded** inside the free memory itself",
          "**Splitting**: carve the requested size out of a bigger free chunk",
          "**Coalescing**: merge neighbouring free chunks on free()",
          "**Headers**: size (+ links) stored just before the pointer you hand out",
          "**Grow the heap** with `brk` / `sbrk` when nothing fits",
        ]),
        L("Policies", [
          "**Best fit**: smallest chunk that fits (less waste, slower search, tiny leftovers)",
          "**Worst fit**: largest chunk (leftover stays usable, but big chunks vanish)",
          "**First fit**: first chunk that fits (fast)",
          "**Per-size lists / slabs**: popular sizes get their own lists, so a fit is guaranteed and both kinds of fragmentation shrink",
        ]),
        L("In xv6", [
          "Kernel `kalloc`/`kfree`: **4096-byte pages only**, effectively a slab allocator, **singly-linked** free list with no sizes",
          "User `malloc` (umalloc.c): K&R style, header counts size in **header units**, grows via `sbrk`, **coalesces** on free",
        ]),
        Q("Why does kalloc need no size field in its free-list nodes?", ["It never frees memory", "Every chunk is exactly one page", "It uses a bitmap instead", "The size lives in the page table"], 1, "Fixed-size objects (slab-style) mean there is nothing to record, split, or coalesce."),
      ] },
    { topic: "vm", after: "paging", lec: "5–6",
      id: "paging-math", title: "Paging math you'll be asked to do 🧮",
      caption: "Bits for VPN/PFN, table sizes, and why multi-level wins.",
      tags: ["VPN", "PFN", "page table size", "sv39", "calculation"],
      frames: [
        C("Single-level example (Lecture 5)", "32-bit VA, 4 KB pages, 1 GB RAM, 32-bit PTE\noffset = log2(4096)     = 12 bits\nVPN    = 32 - 12        = 20 bits  → 2^20 PTEs\nPA     = log2(1 GB)     = 30 bits\nPFN    = 30 - 12        = 18 bits\ntable  = 2^20 × 4 B     = 4 MB  (per process!)", ""),
        C("Translate one address", "VA 0x00100040 → VPN 0x00100, offset 0x040\nPTE[0x100].PFN = 0x20\nPA = (0x20 << 12) | 0x040 = 0x00020040", "The offset is copied unchanged; only the page number is translated."),
        C("Why multi-level (sv39, Lecture 6)", "39-bit VA, 64-bit PTEs, one flat table:\n  2^27 PTEs × 8 B = 1 GB per process  ❌\n\n3 levels × 9 bits (512 PTEs = one 4 KB page each).\nProcess touching VA 0x0000002200 and 0x7FFFFFF345:\n  0x2200       → L2=0,     L1=0,     L0=2,     off 0x200\n  0x7FFFFFF345 → L2=0x1FF, L1=0x1FF, L0=0x1FF, off 0x345\n  tables: 1×L2 + 2×L1 + 2×L0 = 5 pages = 20 KB  ✅", ""),
        Q("32-bit VA, 1 KB pages, 4-byte PTEs, single-level table. Table size?", ["1 MB", "4 MB", "16 MB", "4 KB"], 2, "Offset = 10 bits, so VPN = 22 bits → 2^22 PTEs × 4 B = 16 MB. Smaller pages make bigger tables."),
        Q("sv39: which bits of the VA index the TOP-level (L2) table?", ["Bits 0–11", "Bits 12–20", "Bits 30–38", "Bits 21–29"], 2, "Offset 0–11, L0 = 12–20, L1 = 21–29, L2 = 30–38."),
      ],
      tip: "Show your work: offset bits → VPN bits → #PTEs × PTE size." },
    { topic: "vm", after: "tlb", lec: "6",
      id: "riscv-vm-regs", title: "RISC-V VM registers & TLB upkeep ⚙️",
      caption: "satp, stval, scause, and when you need sfence.vma.",
      tags: ["satp", "stval", "scause", "sfence.vma", "ASID", "shootdown"],
      frames: [
        L("Registers (Lecture 6)", [
          "**satp** = MODE (sv39) + **ASID** + root page-table **PPN**",
          "**stval** = the faulting **virtual address** on a page fault",
          "**scause** = 12 instruction / 13 load / 15 store page fault",
          "PTE bits to know: V, R, W, X, **U** (user), **G** (global), **A** (accessed), **D** (dirty)",
        ]),
        L("Keeping the TLB honest", [
          "Context switch: either **flush** (`sfence.vma`) or tag entries with an **ASID** so they don't need flushing",
          "Change or remove a mapping/permission → `sfence.vma`, otherwise a stale entry keeps the old rights",
          "**Multicore**: other cores may cache it too → send **inter-processor interrupts** (TLB shootdown)",
        ]),
        C("Latency ladder (Lecture 6)", "register  0.5 ns\nL1        1 ns\nL2        4 ns\nL3        12 ns\nDRAM      100 ns     ← each page-table level costs one of these\nSSD       100 µs\nHDD       10 ms", ""),
        Q("The kernel removes PTE_W from a page that another core is actively writing. What else must happen?", ["Nothing, the PTE is enough", "A TLB shootdown (IPI so the other core runs sfence.vma)", "Reboot the core", "Change satp's ASID"], 1, "The other core's TLB may still hold the writable translation."),
      ] },
    { topic: "vm", after: "vm-tricks", lec: "6–7",
      id: "demand-paging", title: "Demand paging, step by step 📥",
      caption: "Load pages only when touched, and what it costs when you miss.",
      tags: ["demand paging", "page fault", "EAT", "swap"],
      frames: [
        L("The workflow (Lecture 6)", [
          "1. Program touches a page whose PTE is **not valid**",
          "2. MMU raises a **page fault** → trap into the kernel",
          "3. Kernel checks the address is legal and finds where the page lives on disk",
          "4. Get a free frame (evict one if needed) and **read the page in** (the process blocks)",
          "5. Update the PTE (valid, PFN)",
          "6. **Retry** the faulting instruction",
        ]),
        C("Why faults must be rare", "memory access   100 ns\nSSD read        100 µs   (1,000× slower)\nHDD read        10 ms    (100,000× slower)\n\nEAT = (1-p)·100 ns + p·fault_time\np = 0.001, HDD:  ≈ 100 ns + 10 µs ≈ 10.1 µs  → ~100× slower", ""),
        Q("Fault rate 1 in 1,000 with an HDD (10 ms) and 100 ns memory. Effective access time ≈ ?", ["101 ns", "1.1 µs", "10.1 µs", "10 ms"], 2, "0.001 × 10 ms = 10 µs, plus the 100 ns hit path."),
        T("Lab Lazy (in-class exercise)", "`sbrk(n)` just moves the end of the heap; physical pages are allocated **on the first fault** instead. Same idea: change the mapping, handle the fault, retry."),
      ] },
    { topic: "vm", after: "demand-paging", lec: "7",
      id: "page-replacement", title: "Page replacement: MIN vs FIFO vs LRU 🔁",
      caption: "Who gets evicted when memory is full?",
      tags: ["MIN", "OPT", "FIFO", "LRU", "LFU", "Belady", "dirty bit"],
      frames: [
        L("Policies (Lecture 7)", [
          "**Random**: cheap, no pathological case",
          "**FIFO**: evict the oldest loaded page",
          "**MIN (optimal)**: evict the page used **farthest in the future** (needs the future: a benchmark only)",
          "**LRU**: evict the least recently used page (past predicts the future)",
          "**LFU**: evict the least frequently used page",
        ]),
        C("Trace it: 3 frames", "refs: 1 2 3 4 1 2 5 1 2 3 4 5\n\nFIFO  → 9 faults\nLRU   → 10 faults\nMIN   → 7 faults\n\nFIFO with 4 frames → 10 faults (more memory, MORE faults!\n                     = Belady's anomaly)", ""),
        L("Practical details", [
          "Evicting a **dirty** page (D bit set) means writing it back first, so prefer clean victims",
          "**Reverse mapping**: physical page → which PTEs map it (needed to unmap shared pages)",
          "Working set > RAM → constant faulting = **thrashing**",
        ]),
        Q("Which policy can never do worse than any other on the same reference string?", ["LRU", "FIFO", "MIN", "Random"], 2, "MIN is optimal by construction, which is why it's the yardstick and not a real policy."),
        Q("Refs 1 2 3 4 1 2 5 1 2 3 4 5 with 3 frames under FIFO. Number of faults?", ["7", "9", "10", "12"], 1, "Faults on 1,2,3,4,1,2,5, then 1 and 2 hit, then 3 and 4 fault and 5 hits: 9."),
      ] },
    { topic: "vm", after: "page-replacement", lec: "7",
      id: "shared-memory", title: "Sharing memory between processes 🤝",
      caption: "Two page tables, one physical page.",
      tags: ["mmap", "MAP_SHARED", "shm_open", "shared memory"],
      frames: [
        T("The trick", "Map the **same physical frame** into two page tables. Writes by one process are immediately visible to the other."),
        C("Related processes (Lecture 7)", "int *p = mmap(NULL, 4096, PROT_READ|PROT_WRITE,\n              MAP_SHARED|MAP_ANONYMOUS, -1, 0);\nif (fork() == 0) { *p = 42; exit(0); }\nwait(0);\nprintf(\"%d\\n\", *p);    // 42", "Map BEFORE fork, so the child inherits the shared mapping."),
        C("Unrelated processes", "fd = shm_open(\"/myshm\", O_CREAT|O_RDWR, 0600);\nftruncate(fd, 4096);\np = mmap(NULL, 4096, PROT_READ|PROT_WRITE, MAP_SHARED, fd, 0);", "Both processes open the same name."),
        Q("Same program, but with MAP_PRIVATE instead of MAP_SHARED. What prints?", ["42", "0", "Segfault", "Undefined"], 1, "A private mapping is copy-on-write after fork: the child's write lands on its own copy, so the parent still sees 0."),
      ] },

    // ===================== SYNC =====================
    { topic: "sync", after: "spinlock", lec: "10–11",
      id: "yield-tts", title: "Spin smarter: yield & test-and-test-and-set 🌀",
      caption: "Two cheap upgrades over a plain test-and-set loop.",
      tags: ["yield", "TTS", "test-and-set", "coherence", "MSI"],
      frames: [
        C("Yielding lock (Lecture 10)", "while (atomic_test_and_set(&l->locked, 1) == 1)\n    yield();      // give the core to someone else", "Stops burning a whole quantum, but still pays a context switch per attempt and still polls."),
        T("Why plain TAS hurts on multicore", "Every `test_and_set` is a **write**. Under MSI coherence each write pulls the line into **Modified** on that core and **invalidates** everyone else's copy, so the lock's cache line ping-pongs between waiting cores."),
        C("Test-and-test-and-set (Lecture 11)", "while (l->locked || atomic_test_and_set(&l->locked, 1))\n    ;   // spin on a plain READ first", "Waiters spin on their own **Shared** copy; the bus only gets busy when the lock is released."),
        C("Lecture 10 experiment: 1k counters", "1 thread over the array            51k cycles\n2 threads, different arrays         52k\n2 threads, same array              197k\n2 threads, alternating elements    127k", "Sharing cache lines between cores, not the work itself, is what costs."),
        Q("Why does TTS reduce coherence traffic compared to TAS?", ["It uses fewer registers", "Waiters mostly READ the lock, keeping it in Shared state, instead of writing and invalidating it every iteration", "It disables interrupts", "It uses a queue"], 1, "Only one TAS write happens per release, instead of a continuous stream of writes."),
      ] },
    { topic: "sync", after: "sleeplock", lec: "10",
      id: "sleeplock-while", title: "Why sleeplock uses while, not if 🔁",
      caption: "Threads A, B, C: one interleaving breaks safety.",
      tags: ["sleeplock", "while vs if", "interleaving", "safety"],
      frames: [
        C("Lecture 10's sleeplock", "struct sleeplock { spinlock_t guard; int locked; queue_t *waiters; };\n\nsleep_acquire(l):\n  acquire(&l->guard);\n  while (l->locked) {\n    queue_add(l->waiters, current());\n    block(&l->guard);        // releases guard, sleeps, re-acquires\n  }\n  l->locked = 1;\n  release(&l->guard);\n\nsleep_release(l):\n  acquire(&l->guard);\n  l->locked = 0;\n  if (!queue_empty(l->waiters)) wakeup(queue_remove(l->waiters));\n  release(&l->guard);", ""),
        C("The bad interleaving (if instead of while)", "A holds the lock.  B calls acquire → locked → queued, BLOCKED.\nA releases: locked = 0, B made RUNNABLE (not running yet!)\nC calls acquire: locked == 0 → C sets locked = 1, enters.\nB finally runs, returns from block():\n   with IF:    no re-check → locked = 1 → B enters too  ❌\n   with WHILE: re-checks, sees locked, queues again ✅", "Waking up only means 'try again', not 'you own it'."),
        Q("With `if`, what property does the A/B/C interleaving violate?", ["Liveness", "Safety (mutual exclusion): B and C are both inside", "Fairness only", "Nothing"], 1, "Two holders at once is the definition of a safety violation for a lock."),
        T("Same rule for condition variables", "Always `wait` in a **while** loop: between the signal and the moment you run, someone else may have changed the condition."),
      ] },
    { topic: "sync", after: "deadlock", lec: "13",
      id: "lock-ordering-bank", title: "Lock ordering: the bank transfer 🏦",
      caption: "Two accounts, two locks, one deadlock waiting to happen.",
      tags: ["deadlock", "lock ordering", "circular wait", "transfer"],
      frames: [
        C("Lecture 13's starter code", "bool transfer(struct account *from,\n              struct account *to, uint amount) {\n  if (from->balance < amount) return false;\n  // TODO: acquire locks\n  to->balance += amount;\n  from->balance -= amount;\n  // TODO: release locks\n  return true;\n}", ""),
        L("Two bugs to avoid", [
          "**Deadlock**: `transfer(a,b)` locks a then b while `transfer(b,a)` locks b then a → circular wait",
          "**Race**: the balance check must happen **after** acquiring the locks, or two transfers can both pass the check and overdraw",
        ]),
        C("Fix: a total order", "first  = (from < to) ? from : to;   // e.g. by address or account id\nsecond = (from < to) ? to : from;\nacquire(&first->lock); acquire(&second->lock);\nif (from->balance < amount) { release both; return false; }\nto->balance += amount; from->balance -= amount;\nrelease(&second->lock); release(&first->lock);", "Every thread acquires in the same global order, so no cycle can form in the holds / wanted-by graph."),
        Q("Which of the four necessary conditions does a total lock order eliminate?", ["Mutual exclusion", "Hold-and-wait", "No preemption", "Circular wait"], 3, "Edges in the dependency graph can only point 'upward' in the order, so a cycle is impossible."),
      ] },

    // ===================== SCHEDULING =====================
    { topic: "sched", after: "round-robin", lec: "13",
      id: "mlfq-lecture", title: "MLFQ as taught in lecture 📶",
      caption: "Queues 10 / 20 / 40 / ∞: trace tasks A, B and C.",
      tags: ["MLFQ", "quantum", "I/O-bound", "CPU-bound", "trace"],
      frames: [
        C("Structure (Lecture 13)", "priority   quantum\n  high      10 (RR)    ← new tasks enter here\n            20 (RR)\n            40 (RR)\n  low        ∞ (FIFO)\n\npick: first task in the highest non-empty queue\nquantum expires         → drop one level\nyields/blocks before it → raise one level", ""),
        L("Goals", ["Responsiveness", "Low overhead", "Freedom from starvation", "Varying priority levels", "Fairness among equal priorities"]),
        C("Trace: A = I/O-bound, B = CPU-bound, C = mixed", "A runs, blocks on I/O        → A stays high\nB runs, quantum expires      → B drops to 20\nA wakes → back of its queue\nC runs, yields early         → C stays/rises\nA runs, blocks again; C runs, blocks\nB runs (only runnable task)", "Interactivity is inferred from whether a task uses its whole quantum."),
        L("Lecture's open questions", [
          "Can a CPU-bound task **game** it? Yes: yield just before the quantum ends to stay at the top",
          "Can CPU-bound tasks **starve**? Yes: a steady stream of I/O-bound tasks keeps the high queues busy",
          "→ The OSTEP fixes (allotment accounting + periodic priority boost) are in the next reel",
        ]),
        Q("Under these rules, task X uses 9 ms of its 10 ms quantum, then blocks on I/O. Where does it go when it wakes?", ["Down to the 20 ms queue", "Same or higher queue", "The FIFO queue", "It is removed"], 1, "It didn't let the quantum expire, so by this rule it's treated as interactive."),
      ] },
    { topic: "sched", after: "fifo-sjf-stcf", lec: "13–14",
      id: "sched-assumptions-cheatsheet", title: "Which policy is optimal when? 🧾",
      caption: "Lecture's summary, keyed to assumptions A1–A5.",
      tags: ["A1", "A2", "A5", "optimal", "FIFO", "SJF", "STCF", "RR"],
      frames: [
        C("Assumptions", "A1  each task runs for the same amount of time\nA2  all tasks arrive at the same time\nA3  each task runs to completion\nA4  all tasks are CPU-bound (no I/O)\nA5  each task's completion time is known", ""),
        C("Summary (Lectures 13–14)", "FIFO   A1–A5 hold   → optimal avg turnaround & response\n       drop A1      → convoy: can be terrible\nSJF    A2–A5 hold   → optimal avg turnaround & response\n       drop A2      → long job arriving first blocks others\nSTCF   A4–A5 hold   → optimal avg TURNAROUND, not response\n       (SJF + preemption on arrival; relaxes A3)\nRR     preempts on a quantum, not arrival\n       → fair, no starvation, good avg response\nMLFQ   handles I/O (drops A4) without an oracle (drops A5)", ""),
        L("Metrics (Lecture 13)", [
          "**Turnaround** = completion − arrival",
          "**Response** = first scheduled − arrival",
          "Also: throughput, overhead, fairness, predictability",
          "Fairness vs turnaround is a real tradeoff: RR is fair, SJF is unfair",
        ]),
        Q("Which assumption must hold for SJF to be optimal, but is NOT needed by STCF?", ["A1", "A2 (simultaneous arrival)", "A4", "A5"], 1, "STCF preempts when a shorter task arrives, so late arrivals no longer hurt it."),
        Q("A=100, B=10, C=10, all arrive at t=0 in order A,B,C. Average turnaround under FIFO vs SJF?", ["110 vs 50", "120 vs 50", "110 vs 40", "100 vs 60"], 0, "FIFO: (100+110+120)/3 = 110. SJF: B=10, C=20, A=120 → 50."),
      ] },
    { topic: "sched", after: "linux-sched-history", lec: "14",
      id: "o1-numbers", title: "O(1) scheduler by the numbers 🔢",
      caption: "Priorities 0–139, quanta from 5 ms to 800 ms.",
      tags: ["O(1)", "quantum", "priority", "active", "expired", "bitmap"],
      frames: [
        C("Priorities (Lecture 14)", "0–99      real-time (handled separately)\n100–139   normal  (set by heuristics)\nlower number = higher priority", ""),
        C("Quantum depends on priority", "P < 120:  quantum = (140 − P) × 20 ms\nP ≥ 120:  quantum = (140 − P) × 5 ms\n\nP = 100 → 800 ms\nP = 120 → 100 ms\nP = 139 →   5 ms", ""),
        L("Structure", [
          "Per-core **active** and **expired** queue arrays (one list per priority) + a **bitmap** each",
          "A scheduled task that finishes its quantum goes to **expired**",
          "Active drained → **swap the two pointers**",
          "Every **200 ms** try to rebalance across cores; **work-steal** if the active queue is empty",
        ]),
        Q("Quantum for a task at priority 110?", ["150 ms", "300 ms", "600 ms", "30 ms"], 2, "110 < 120, so (140 − 110) × 20 = 600 ms."),
        C("Before O(1): the O(N) scheduler (v2.4)", "one global set of tasks + one lock\neach EPOCH every task may run up to its slice\nleftover time: HALF carries into next epoch's slice\nepoch ends when no runnable task has slice left\npick = scan ALL tasks for best 'goodness'\n       (nice value, remaining slice, CPU affinity…)", "The full scan per decision is the O(N)."),
      ] },
    { topic: "sched", after: "o1-numbers", lec: "15",
      id: "cfs-math", title: "CFS math: vruntime, slices, wakeups 🌳",
      caption: "Three formulas from lecture, plus scheduling classes.",
      tags: ["CFS", "vruntime", "nice", "weight", "sched_latency", "min_granularity"],
      frames: [
        C("Scheduling classes (Lecture 15)", "strict priority between classes:\nStop > Deadline (DL) > RT > CFS > Idle", "CFS only decides among normal tasks."),
        C("vruntime", "nice ∈ [−20, 19]\nweight = weight[20 + nice]    (nice 0 → 1024)\nrun for T → vruntime += T × weight[20] / weight\n\nnice −20: vruntime grows at ~0.012× real time\nnice 0:   grows at 1×\npick the LOWEST vruntime: red-black tree, cached\nmin pointer → O(1) pick, O(log N) insert", ""),
        C("Time slice", "slice = sched_latency × weight / Σ(weights of RUNNABLE tasks)\nfloored at min_granularity (which stretches the latency window)\n\nlatency 24 ms; A, B nice 0 (1024 each); C weight 2048\n→ A 6 ms, B 6 ms, C 12 ms\n→ each gains 6 ms of vruntime: fair in virtual time", ""),
        C("New and waking tasks", "new task: inherits its PARENT's vruntime\nwaking:   vruntime = max(old,\n            min_vruntime(rq) − wakeup_granularity)", "Short sleeps keep their old value; long sleepers get a small head start instead of monopolising the CPU."),
        T("Lab Sched uses slightly different rules", "The lab follows Linux 6.3: a waking task gets `max(v, min_vruntime − SCHED_LATENCY_NS/2)`, and a forked child starts one **vslice** after min_vruntime. See the Lab Sched reels."),
        Q("A task slept for a long time: its vruntime is 100, the runqueue's minimum is 500, wakeup_granularity is 4. Its new vruntime?", ["100", "496", "500", "504"], 1, "max(100, 500 − 4) = 496: slightly ahead of everyone, but no huge backlog of credit."),
      ] },
    { topic: "sched", after: "cfs-math", lec: "15",
      id: "eevdf-details", title: "EEVDF: lag, eligibility, deadlines ⏳",
      caption: "What EEVDF adds on top of CFS's fairness.",
      tags: ["EEVDF", "lag", "virtual deadline", "eligible", "latency nice"],
      frames: [
        L("Why replace CFS? (Lecture 15)", [
          "CFS gives more CPU via **weights**, but weight says nothing about **latency** (how soon you run after waking)",
          "The 'latency nice' patch tried to bolt this on by preempting on wakeup",
          "EEVDF: one framework for interactive/batch **and** (soft) real-time requests",
        ]),
        C("Definitions", "share:     f_i(t) = w_i / Σ_{j active} w_j\nowed:      S_i(t0,t) = ∫ f_i dτ\nlag_i(t) = S_i − s_i      (s_i = service actually received)\n   lag > 0 → received LESS than its share\neligible  ⇔ lag ≥ 0\nV(d) = V(e) + r / w_i     (r = requested length)\n\nPOLICY: give the quantum to the ELIGIBLE task with the\n        EARLIEST virtual deadline", ""),
        L("Same share, different latency", [
          "10 units requested as 10 × 1 gets the **same share** as 2 × 5",
          "Short requests → earlier deadlines → run **sooner**",
          "In the evaluation (weights 3:2:1, q = r = 10 ms) every lag stays within **−q < lag < q**",
        ]),
        L("Linux's version (6.6)", [
          "Reuses CFS **vruntime** accounting",
          "lag ≈ average vruntime − task's vruntime",
          "Red-black tree sorted by **virtual deadline** (not vruntime)",
          "Sleeping tasks' lag **decays** (kept on the runqueue as 'deferred dequeue')",
        ]),
        Q("Two eligible tasks with equal weight and the same eligible time: A requests 3 ms slices, B requests 9 ms. Who runs first?", ["B", "A", "Whoever has more lag", "Random"], 1, "A's deadline V(e) + 3/w is earlier than B's V(e) + 9/w."),
        Q("Task X has negative lag. What does EEVDF do with it?", ["Runs it immediately", "It's not eligible until its lag returns to ≥ 0", "Kills it", "Boosts its weight"], 1, "Negative lag means it already got more than its share."),
      ] },

    // ===================== DEVICE I/O =====================
    { topic: "devio", after: "mmio", lec: "15–16",
      id: "xv6-device-map", title: "xv6's device map & the UART path 🗺️",
      caption: "Real addresses from kernel/memlayout.h, from printf to voltages on a wire.",
      tags: ["memlayout", "UART0", "PLIC", "VIRTIO", "uartputc"],
      frames: [
        C("Physical layout (Lecture 15)", "CLINT    core-local interruptor (timer)\nPLIC     <0x0C000000, 0x400000>  interrupt controller\nUART0    <0x10000000, 0x1000>    serial console\nVIRTIO0  virtualized disk from QEMU\nRAM      starts at 0x80000000", "kvminit() maps these into the kernel page table."),
        C("printf → wire", "printf → write(1, …) → console driver → uartputc(c)\nuartputc:  load  0x10000005   (line status: TX ready?)\n           store 0x10000000   (transmit holding register)\nUART bus controller → voltages on the TX wire → console", "Every step below the driver is a load/store to an MMIO address."),
        L("PLIC details (Lecture 15)", [
          "Manages **external** interrupts for all harts (cores), via 32-bit MMIO registers grouped by type and hart",
          "Enable (hart 0) = Start + 0x2080…0x20FC; Claim (hart 0) = Start + 0x201004",
          "xv6 has only **two** external sources: **UART0** (keystrokes arrived) and **VIRTIO0** (disk request finished)",
        ]),
        Q("A user types a key in xv6. Which device raises the interrupt that the PLIC delivers?", ["VIRTIO0", "UART0", "CLINT", "The timer"], 1, "Incoming characters come from the UART, and devintr() then calls uartintr()."),
      ] },

    // ===================== FILE SYSTEMS =====================
    { topic: "fs", after: "hdd", lec: "16–17",
      id: "hdd-toshiba", title: "HDD exercise: random vs sequential 💿",
      caption: "Lecture 17's Toshiba numbers. Do this one by hand.",
      tags: ["HDD", "seek", "rotation", "transfer", "random", "sequential"],
      frames: [
        C("Spec (Lecture 17)", "avg seek       10.5 ms\navg rotation    4.16 ms\navg transfer    6.5 µs per 512 B sector\n  (inner 9 µs, outer 4 µs)", ""),
        C("100 sector reads", "random:      100 × (seek + rotation + transfer)\n          = 100 × (10.5 + 4.16 + 0.0065) ≈ 1,466.7 ms\n\nsequential:  seek + rotation + 100 × transfer\n          = 10.5 + 4.16 + 0.65 ≈ 15.3 ms", "About 96× faster, because positioning is paid once."),
        Q("Same disk, 10 random sector reads. Closest total?", ["15 ms", "147 ms", "1.47 s", "65 µs"], 1, "10 × 14.67 ms ≈ 146.7 ms."),
        T("SSDs, briefly (ignorable)", "No seek or rotation, but writes need erased blocks (1–8 MB erase blocks, which wear out). Random reads become cheap; the random-vs-sequential gap shrinks."),
      ] },
    { topic: "fs", after: "hdd-toshiba", lec: "16",
      id: "disk-scheduling", title: "Disk scheduling: SSTF vs elevator 🛗",
      caption: "Order the requests to cut seek time.",
      tags: ["SSTF", "SCAN", "elevator", "starvation", "seek"],
      frames: [
        L("Policies (Lecture 16)", [
          "**SSTF** (shortest seek time first): always serve the request closest to the head",
          "**SCAN / elevator**: sweep in one direction serving everything on the way, then reverse",
        ]),
        C("Head at track 4; queue: 3, 9, 13, 1, 8", "SSTF:  4→3 (1) →1 (2) →8 (7) →9 (1) →13 (4)   = 15 tracks\nSCAN moving up first:\n       4→8 (4) →9 (1) →13 (4) →3 (10) →1 (2)   = 21 tracks", ""),
        L("Tradeoffs", [
          "SSTF: good average seek, but requests far from a busy region can **starve**",
          "SCAN: bounded wait (the arm always comes back), slightly worse average",
          "Both are the disk version of the latency-vs-fairness tradeoff from CPU scheduling",
        ]),
        Q("Which policy can starve a request at the far edge of the disk?", ["SCAN", "SSTF", "FIFO", "None of them"], 1, "If new requests keep arriving near the head, SSTF keeps choosing them."),
      ] },
    { topic: "fs", after: "buffer-cache", lec: "16",
      id: "xv6-bio-virtio", title: "xv6: bread → virtio_disk_rw 🔩",
      caption: "Buffer cache on top, a descriptor ring underneath.",
      tags: ["bio.c", "bread", "bwrite", "virtio", "descriptor ring"],
      frames: [
        L("Disk driver pattern (Lecture 16)", [
          "An array of **descriptors** that describe operations (e.g. read block N)",
          "Queues for **new/in-progress** and **finished** descriptors",
          "An **interrupt handler** that notices newly finished descriptors",
        ]),
        C("VIRTIO in xv6", "bread(dev, blockno)  → bcache hit? return buf\n                     → miss: virtio_disk_rw(b, 0)\nbwrite(b)            → virtio_disk_rw(b, 1)\n\neach request = 3 chained descriptors:\n  1) disk info  (sector, read/write)\n  2) host buffer (address of b->data, length)\n  3) status byte\nput head index in the AVAILABLE ring → notify device\ndevice DMAs, puts index in the USED ring → interrupt", ""),
        C("Timeline of a cache-miss read() (Lecture 16)", "read() → cache? miss → driver request → SLEEP\n          (disk: seek → rotate → transfer via DMA)\n       ← interrupt → wake → copy to user → return", "The process sleeps, so the CPU runs someone else during the slow part."),
        Q("In the lecture's block cache, every write produces…", ["Nothing until eviction", "A corresponding push to the disk via the driver", "A journal entry only", "A TLB flush"], 1, "The simple cache in lecture is write-through; xv6 bwrite() also writes immediately (and the log decides when)."),
      ] },
    { topic: "fs", after: "fs-abstractions", lec: "17–18",
      id: "links-perms-lseek", title: "Links, permissions & lseek 🔗",
      caption: "Small API facts that show up as trace questions.",
      tags: ["hard link", "soft link", "chmod", "644", "lseek", "SEEK_END"],
      frames: [
        C("Abstractions as types (Lecture 17)", "File      = (InodeNumber, Seq<Byte>)\nDirectory = (InodeNumber, Map<String, InodeNumber>)\nHard link = name → inode number\nSoft link = name → another PATH", ""),
        L("Delete a.txt, then…", [
          "**Hard link** a2.txt still works: the inode lives until its link count hits 0",
          "**Soft link** a2.txt now **dangles**: the path it names no longer exists",
          "**Mounts** graft another file system's tree onto a directory (the mount point)",
        ]),
        C("Permissions", "        owner  group  other\n        r w -  r - -  r - -   = 644\nr=4 w=2 x=1 per digit;  chmod 750 → rwx r-x ---", ""),
        C("lseek(fd, offset, whence)", "SEEK_SET  pos = offset\nSEEK_CUR  pos += offset\nSEEK_END  pos = file size + offset\nread/write advance pos by the bytes transferred", ""),
        Q("100-byte file. open → read 10 → lseek(fd, 5, SEEK_CUR) → lseek(fd, -10, SEEK_END) → write 20 bytes. Final size?", ["100", "110", "120", "35"], 1, "After SEEK_END −10, pos = 90. Writing 20 bytes covers 90–109, so the size becomes 110."),
      ] },
    { topic: "fs", after: "ffs-index", lec: "18",
      id: "create-file-trace", title: "Creating /foo.txt: every disk access 🧾",
      caption: "VSFS-style trace from Lecture 18.",
      tags: ["create", "inode bitmap", "directory", "trace", "VSFS"],
      frames: [
        C("Disk layout recap (VSFS, 64 × 4 KB blocks)", "S | FI | FD | I I I I I | D D D … D\nsuperblock, free-inode bitmap, free-data bitmap, inode blocks, data", ""),
        C("creat(\"/foo.txt\")", "R  \"/\" inode         (where is the directory's data?)\nR  \"/\" data          (does foo.txt exist? find a slot)\nR  inode bitmap\nW  inode bitmap      (allocate an inode)\nR  foo.txt inode     (its block holds other inodes too)\nW  foo.txt inode     (initialize metadata)\nW  \"/\" data          (add <\"foo.txt\", inum>)\nW  \"/\" inode         (size / mtime changed)", "4 reads + 4 writes, before writing a single byte of data."),
        Q("Why READ the block holding foo.txt's inode before writing it?", ["To check permissions", "One block holds several inodes; you must read-modify-write to keep the others", "The superblock requires it", "It isn't needed"], 1, "Disks write whole blocks, so you can't update just your 128-ish bytes."),
        C("xv6's real layout (Lecture 18, from mkfs)", "block 0      boot\nblock 1      superblock\nblocks 2–31  log\nblocks 32–44 inodes\nblock 45     bitmap\nblock 46+    data\n1 KB blocks · 12 direct + 1 singly-indirect\nmax file = 12 KB + (1 KB/4 B) × 1 KB = 268 KB", "Exact offsets depend on mkfs parameters; the superblock stores them."),
      ] },
    { topic: "fs", after: "journaling", lec: "19",
      id: "hw-guarantees-logging", title: "What the disk promises, and redo vs undo 📜",
      caption: "The hardware contract logging is built on.",
      tags: ["atomic sector", "reordering", "redo log", "undo log", "commit"],
      frames: [
        L("Hardware guarantees (Lecture 19)", [
          "A **sector** write is atomic (but a block may be several sectors: 4 KB vs 512 B)",
          "Disks may **reorder** queued writes",
          "Disks give **completion notifications** the OS can wait on (careful: write-buffering disks may ack once it's only cached)",
        ]),
        C("Three phases", "1. write TxBegin + the operations to the log\n          (wait for completion)\n2. write the Commit (TxEnd) entry\n          (wait for completion)\n3. apply the operations to their real locations\n   then clean the log entry", "Only two crash cases matter: before the commit is durable (skip it) and after (replay it)."),
        L("Recovery styles", [
          "**Redo logging**: replay committed transactions (xv6, lecture default)",
          "**Undo logging**: use the log to **roll back** uncommitted transactions",
          "Log is append-only → sequential writes; garbage-collect old entries",
          "Recovery time scales with the **log**, not the disk (unlike fsck)",
        ]),
        T("FS-level, not user-level, transactions", "File systems make **each operation** (create, rename, move…) atomic. They do **not** give you transactions across operations; NTFS's TxF tried and was deprecated. Need that? Use a database."),
        Q("A crash happens after phase 1 completes but before the commit entry is on disk. After recovery?", ["The operation is replayed", "The transaction is skipped: as if it never happened", "fsck must run", "Half the operations are applied"], 1, "No commit → redo logging ignores it, and nothing was written in place yet."),
      ] },
    { topic: "fs", after: "raid", lec: "19",
      id: "raid-math", title: "RAID by the numbers 🧮",
      caption: "Capacity, fault tolerance and where block N lives.",
      tags: ["RAID 0", "RAID 1", "RAID 10", "RAID 4", "RAID 5", "parity", "chunk"],
      frames: [
        C("K disks of N blocks each (Lecture 19)", "level    capacity  survives  layout\nRAID 0   K·N       0         disk = block % K\nRAID 1   N         K−1       every disk = full copy\nRAID 10  K0·N      ≥1        K1 mirrors × K0 stripes\nRAID 4   (K−1)·N   1         one parity disk\nRAID 5   (K−1)·N   1         parity rotates", ""),
        C("Parity", "P = D0 ⊕ D1 ⊕ D2\nlose D1:  D1 = D0 ⊕ D2 ⊕ P", ""),
        L("Chunks", [
          "Stripe in **chunks** of several blocks instead of single blocks",
          "Bigger chunks: one small request touches one disk (less parallelism inside a request, better throughput across requests)",
          "Smaller chunks: one large request uses many disks in parallel",
        ]),
        Q("RAID 0 over 3 disks, chunk = 1 block. Which disk holds block 7?", ["Disk 0", "Disk 1", "Disk 2", "All of them"], 1, "7 % 3 = 1."),
        Q("Which RAID level gives NO protection against a fail-stop disk fault?", ["RAID 0", "RAID 1", "RAID 5", "RAID 10"], 0, "Striping alone has no redundancy."),
      ] },

    // ===================== POWER =====================
    { topic: "power", after: "dvfs", lec: "20",
      id: "pm-governors", title: "Governors & the energy math 🔋",
      caption: "Power ∝ f·V², energy = power × time.",
      tags: ["governor", "schedutil", "ondemand", "P-state", "energy"],
      frames: [
        L("Goals (Lecture 20)", [
          "Battery life on laptops, phones, IoT: **Energy = Power × Time**",
          "Large-scale consumption (datacenters)",
          "Noise and thermal limits",
        ]),
        L("Linux DVFS governors (P-states)", [
          "**performance**: always the maximum frequency",
          "**powersave**: always the minimum frequency",
          "**schedutil**: target a utilization level (e.g. 80%) using scheduler data",
          "**ondemand**: react to workload increases/decreases",
        ]),
        C("Worked example", "Power ≈ f × V²\nhalve f, lower V by 20%:\n  power = 0.5 × 0.8² = 0.32 × before\n  CPU-bound job takes 2× as long\n  energy = 0.32 × 2 = 0.64 × before", "Lowering voltage is what actually saves energy; frequency alone mostly stretches time."),
        Q("Halving only the frequency (same voltage) for a CPU-bound job changes its energy by roughly…", ["0.25×", "0.5×", "1× (no savings)", "2×"], 2, "Power halves but time doubles, so energy stays about the same (ignoring static power)."),
        C("Other devices (Lecture 20)", "DRAM:   self-refresh · partial self-refresh · off\nradios: active · (connected) sleep\nC-states: idle states, deeper = less power, slower wakeup", ""),
      ] },
    { topic: "power", after: "sleep-hibernate", lec: "20",
      id: "suspend-steps", title: "What happens when your laptop sleeps 😴",
      caption: "The suspend/resume sequence, plus wakelocks.",
      tags: ["suspend", "S3", "S4", "wakelock", "self-refresh"],
      frames: [
        C("On → Suspend (Lecture 20)", "1. flush file-system buffers\n2. freeze all tasks\n3. suspend all devices\n4. disable non-boot CPUs\n5. put RAM in self-refresh\n*  wait for an interrupt", ""),
        C("Suspend → On", "1. enable CPUs\n2. resume all devices\n3. thaw all tasks", "Reverse order of suspend."),
        L("S3 vs S4", [
          "**Sleep (S3, suspend-to-RAM)**: state stays in powered RAM → fast resume, still draws a little power",
          "**Hibernate (S4, suspend-to-disk)**: RAM written to storage, then powered off → ~zero power, slow resume",
        ]),
        T("Wakelocks (Android)", "Apps and drivers hold **wakelocks**; the phone may only suspend when **all** are released. A background event: acquire → fetch over WiFi → set the next alarm → release."),
        Q("Why flush file-system buffers first?", ["To save power", "Dirty cached data would be lost if power is cut while the machine is suspended", "The PLIC requires it", "To free memory"], 1, "Suspend should be crash-safe: durable state goes to disk before devices stop."),
      ] },

    // ===================== VIRTUAL MACHINES =====================
    { topic: "virt", after: "hw-virt-extensions", lec: "21",
      id: "virt-modes-summary", title: "Hypervisor modes & the big summary 🪆",
      caption: "RISC-V H-extension, Intel VMX, and the no-HW vs HW table.",
      tags: ["H-extension", "VMX", "VMEXIT", "IOMMU", "summary"],
      frames: [
        C("New modes (Lecture 21)", "RISC-V before:  U < S < M\nRISC-V after:   VU < VS (guest)  |  U < HS (hypervisor) < M\n\nIntel VMX: VMX root (hypervisor) / VMX non-root (guest),\n           each still has rings 0–3\n  enter: VMLAUNCH, VMRESUME\n  exit:  VM exit (trap), VMCALL (explicit)", ""),
        C("A guest syscall", "Trap-and-emulate:\n  app ecall → HYPERVISOR traps → emulate → jump to guest OS handler\n  guest sret → traps again → hypervisor returns to the app\nWith mode extensions:\n  app ecall → guest OS directly (hypervisor not on the path)", ""),
        C("What to virtualize, with and without HW help", "             no HW extension          with HW extension\nCPU          trap-and-emulate         new modes + controls\nmemory       shadow page tables       nested (2-level) PT\ndevices      emulation, para-virt     direct access (IOMMU)", "Memorize this table."),
        L("Device options (Lecture 21)", [
          "**Emulation**: guest sees a real device's MMIO; each access traps → slow (one trap per register write)",
          "**Para-virtualization**: guest knows it's virtual, uses a higher-level interface (VirtIO buffers) → fewer exits",
          "**Direct access / passthrough**: guest drives the hardware; the **IOMMU** translates and isolates its DMA; needs device multiplexing support (or exclusive use)",
        ]),
        Q("Why does passthrough need an IOMMU?", ["For faster interrupts", "Guest-programmed DMA uses guest-physical addresses; the IOMMU translates them and stops the device writing other VMs' memory", "To emulate MMIO", "To run the guest in user mode"], 1, "It's the device-side equivalent of two-level address translation."),
      ] },
    { topic: "virt", after: "shadow-page-tables", lec: "21",
      id: "shadow-design-exercise", title: "Design exercise: building shadow PTs 🧩",
      caption: "Only two hardware hooks needed: trap satp writes and page faults.",
      tags: ["shadow page table", "satp", "page fault", "design"],
      frames: [
        T("The problem (Lecture 21)", "Each guest OS builds page tables mapping guest-virtual → **guest-physical**. The MMU needs guest-virtual → **host-physical**. Without hardware help, what can the hypervisor do?"),
        L("Mechanisms you have", [
          "**Trap writes to `satp`**: you learn which guest page table is becoming active",
          "**Trap page faults**: you learn which guest-virtual address the guest needs right now",
        ]),
        L("Build-up", [
          "On a `satp` write: install a **shadow** table for that guest PT (start empty)",
          "On a fault: walk the **guest** PT (gVA → gPA), then your own map (gPA → hPA), and fill in gVA → hPA in the shadow",
          "Guest edits its PT? Write-protect guest PT pages so you trap and keep the shadow in sync",
        ]),
        L("Tradeoff vs nested paging", [
          "Shadow: TLB miss costs a **normal** walk, but every PT change costs **traps**",
          "Nested: no traps on PT changes, but a TLB miss walks **both** tables (3-level + 3-level → 15 memory reads)",
          "So: workloads that change mappings often (fork-heavy) favour nested; stable mappings favour shadow",
        ]),
        Q("Guest and host both use 3-level page tables. Worst-case memory reads to translate one address under nested paging?", ["6", "9", "15", "24"], 2, "(3+1)(3+1) − 1 = 15: each of the guest's 3 PTE reads, plus the final gPA, needs a 3-read host walk, plus the guest reads themselves."),
      ] },

    // ===================== SECURITY =====================
    { topic: "security", after: "threat-model", lec: "22",
      id: "security-goals-five", title: "Five security goals (not just CIA) 🛡️",
      caption: "Lecture 22 lists five, plus what a threat model must answer.",
      tags: ["confidentiality", "integrity", "availability", "authenticity", "non-repudiation"],
      frames: [
        L("Goals / policy (Lecture 22)", [
          "**Confidentiality**: no disclosure to unauthorized principals",
          "**Integrity**: no modification by unauthorized principals",
          "**Availability**: authorized principals can get to the data/service",
          "**Authenticity**: a principal can't fabricate the origin of data/actions",
          "**Non-repudiation**: a principal can't deny an action it took",
        ]),
        L("A good threat model answers", [
          "Which principals/components may the attacker **compromise**?",
          "Which are **trusted**?",
          "What **can** and **can't** the attacker do?",
          "Without one you can't argue a design is secure; the best you ever do is **raise the bar** (cost up, reward down)",
        ]),
        L("Where vulnerabilities come from", [
          "Flaws in the **specification**",
          "**Bugs** in the implementation",
          "**Invalid assumptions** about the environment or attacker (often the human)",
        ]),
        Q("A process reads another process's memory through a timing side channel. Which goal is violated?", ["Integrity", "Availability", "Confidentiality", "Non-repudiation"], 2, "Information leaked; nothing was modified or denied."),
      ] },
    { topic: "security", after: "authentication", lec: "22",
      id: "login-flow", title: "How /bin/login logs you in 🔑",
      caption: "Hashes, setuid, and exec: syscalls you already know.",
      tags: ["login", "hash", "/etc/shadow", "setuid", "exec"],
      frames: [
        L("Authentication factors", ["What you **know** (password)", "What you **have** (phone)", "What you **are** (fingerprint)"]),
        C("Login (Lecture 22)", "1. hPWInput = H(password typed)\n2. fetch <hPW, UID, GID, home, shell>\n   (/etc/passwd; the hash lives in /etc/shadow)\n3. compare hPWInput with hPW → mismatch: exit (login restarts)\n4. fork() a child, set up file descriptors\n5. setuid(UID), setgid(GID)\n6. execv(shell)     e.g. /bin/bash", "The OS only needs to check that you KNOW the password, so it never stores the password itself."),
        L("Hash properties used (details ignorable)", [
          "**Pre-image resistance**: from y, hard to find x with H(x) = y",
          "But a leaked hash database still falls to **guessing**: hash every dictionary word and compare (pre-image resistance doesn't stop guessing weak passwords)",
        ]),
        Q("Attackers stole the password-hash file. Why are users with common passwords still at risk?", ["Hashes are reversible", "The attacker can hash candidate passwords and look for matches", "setuid leaks them", "Hashes are stored in plaintext"], 1, "Pre-image resistance only helps if the input space is large; 'password123' is easy to guess."),
      ] },
    { topic: "security", after: "meltdown", lec: "23",
      id: "kpti-spectre", title: "KPTI, xv6, and why Spectre survives it 🧱",
      caption: "Meltdown's fix is unmapping the kernel.",
      tags: ["KPTI", "KAISER", "Spectre", "retpoline", "xv6 page tables"],
      frames: [
        L("Meltdown recap (Lecture 22)", [
          "User code speculatively loads a **kernel** address (PTE has U = 0) before the fault is handled",
          "Uses the secret byte to index a probe array → leaves a **cache footprint**",
          "Timing the probe array recovers the byte → violates confidentiality",
        ]),
        L("KPTI / KAISER (Linux)", [
          "**Two page tables per process**: the user-mode one maps only the kernel's **entry points**",
          "Every syscall/trap switches page tables (cost: TLB pressure, mitigated by ASIDs/PCIDs)",
        ]),
        T("xv6 already looks like this", "xv6 has one page table per process (user mappings + **trampoline/trapframe** only) and one **global kernel** page table. The kernel isn't mapped while user code runs, so there's nothing for Meltdown to read."),
        L("KPTI is not enough", [
          "Meltdown abuses a **privilege check**; Spectre abuses **branch prediction**",
          "Spectre v1: mistrained bounds check, e.g. `if (index < size) return array[index];`",
          "Spectre v2: mistrained **indirect** branch targets → mitigations like **retpoline**",
        ]),
        Q("Why doesn't KPTI stop Spectre v1 inside a single process?", ["It does stop it", "The secret is in the victim's own mapped memory; no kernel mapping is involved", "Spectre needs root", "KPTI only works on ARM"], 1, "KPTI removes kernel mappings; Spectre v1 reads data the victim itself has mapped."),
      ] },
    { topic: "security", after: "design-principles", lec: "22",
      id: "principles-xv6-memory", title: "Design principles, applied to xv6 memory 🧠",
      caption: "Lecture 22's exercise: map each principle to a mechanism.",
      tags: ["fail-safe defaults", "complete mediation", "least privilege", "xv6"],
      frames: [
        C("The list (Lecture 22, Saltzer & Schroeder)", "economy of mechanism · fail-safe defaults · complete mediation\nopen design · separation of privilege · least privilege\nleast common mechanism · psychological acceptability\n(extra) work factor · compromise recording", ""),
        L("Fail-safe defaults", [
          "Unmapped or **PTE_V = 0** pages fault: access is denied unless explicitly granted",
          "User code can't touch a page without **PTE_U** (kernel pages and the stack guard page)",
        ]),
        L("Complete mediation", [
          "The **MMU** checks permissions on **every** load/store/fetch",
          "Caveat: the TLB caches those rights, so revoking needs `sfence.vma` (or the check is stale)",
        ]),
        L("Least privilege", [
          "Text pages: R+X, no W; data/stack: R+W, no X",
          "Each process maps only its own memory; the kernel maps device registers without PTE_U",
        ]),
        Q("The trampoline page is mapped in every user page table but WITHOUT PTE_U. Which principle does that reflect?", ["Open design", "Least privilege", "Psychological acceptability", "Work factor"], 1, "User code doesn't need to access it, so it doesn't get that right; only supervisor mode can execute it."),
      ] },

    // ===================== ARCHITECTURES =====================
    { topic: "arch", after: "microkernel", lec: "24–25",
      id: "sel4-ipc", title: "seL4: minimal syscalls, capabilities, IPC 🧬",
      caption: "Liedtke's minimality principle in practice.",
      tags: ["seL4", "minimality", "IPC", "capability", "Send", "Recv"],
      frames: [
        T("Minimality principle (Liedtke)", "“A concept is tolerated inside the microkernel only if moving it outside the kernel … would prevent the implementation of the system's required functionality.” In practice **scheduling** usually stays in-kernel anyway."),
        C("Scale (Lecture 24)", "seL4         ~10k SLOC\nLinux 6.5    ~36 million LOC\n\nseL4 core syscalls:\n  seL4_Send(dest_cap, msgInfo)\n  seL4_Recv(src_cap, &senderInfo)   // blocks\n  seL4_Yield()\n  (Call, ReplyRecv, NBSend… are wrappers)", ""),
        L("Everything is a capability", [
          "Rights such as Read / Write / Grant; ops: invoke, mint/copy, move, **revoke**, **retype** (Untyped → CNode/Endpoint/PageTable…)",
          "**CSpace**: per-task tree of CNodes (capability slots), like a page table but for caps",
          "Client: `Call` = Send + Recv(reply cap); server: `ReplyRecv`",
        ]),
        L("IPC design choices", [
          "Early: **synchronous** IPC (sender blocks, kernel copies straight into the receiver), short messages in registers",
          "Now: plus **asynchronous** IPC; **virtual registers** for short messages; long messages replaced by **shared buffers**",
          "Why it matters: every file read is ≥ 2 IPCs, so IPC latency **is** system performance",
        ]),
        Q("Why is IPC speed far more important for a microkernel than for a monolithic kernel?", ["Microkernels have no syscalls", "Services like the file system and drivers are separate user processes, so ordinary operations become IPC round trips", "IPC is used for scheduling", "Monolithic kernels forbid IPC"], 1, "In a monolithic kernel those are plain function calls within one protection domain."),
      ] },
    { topic: "arch", after: "exo-uni", lec: "24",
      id: "kernel-bypass", title: "Exokernel ideas in Linux: kernel bypass ⚡",
      caption: "When the kernel's abstraction is the bottleneck.",
      tags: ["exokernel", "end-to-end", "DPDK", "kernel bypass", "unikernel"],
      frames: [
        T("Exokernel (Lecture 24)", "Drop the **abstraction** role: the kernel only **multiplexes** (allocate/revoke) and **protects**. Applications link library OSes (TCP/IP + network driver, FS + storage driver)."),
        T("End-to-end argument", "A function can be implemented completely and correctly only **at the endpoints**; the system can offer a partial version only as a performance aid. So the application knows the right abstraction better than the OS."),
        C("Why bypass? 100 Gbps networking", "min frame on the wire = 84 B (46 B payload + framing)\n100 Gbps / (84 B × 8) ≈ 148,809,524 packets/s\njumbo 9 KB frames   ≈ 1,388,889 packets/s\n\nper-packet syscalls + context switches can't keep up\n→ DPDK: user-space driver polls RX/TX ring buffers directly", ""),
        L("Unikernel", [
          "Compile the app **with** a library OS; keep only the parts it uses",
          "**Single address space / protection domain**: no syscall boundary, so calls are function calls",
          "Isolation comes from running each unikernel in its own VM",
        ]),
        Q("What does an exokernel keep in the kernel?", ["File systems and drivers", "Only multiplexing and protection of raw resources", "Everything except scheduling", "Nothing; it's all user space"], 1, "Abstractions move into application libraries."),
      ] },

  ];

  // ---------- apply ----------
  const R = window.REELS;
  for (const [id, frames] of Object.entries(APPEND)) {
    const r = R.find((x) => x.id === id);
    if (r) r.frames.push(...frames);
  }
  for (const n of NEW) {
    const at = R.findIndex((x) => x.id === n.after);
    delete n.after;
    R.splice(at < 0 ? R.length : at + 1, 0, n);
  }
  for (const r of R) if (!r.lec && LEC[r.id]) r.lec = LEC[r.id];
})();
