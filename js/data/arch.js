addReels("arch", [
  {
    id: "monolithic",
    title: "Monolithic kernels 🗿",
    caption: "Everything in one privileged address space.",
    tags: ["monolithic", "linux", "xv6"],
    frames: [
      C("Shape", "user:   [app] [app] [app]\n─────────── syscall interface (wide: Linux ~400 calls) ───────────\nkernel: scheduler · VM · FS · net stack · drivers · IPC\n        (all in S-mode, one address space, function calls)", ""),
      L("Interface vs implementation", [
        "**Interface**: large, rich syscall API (files, sockets, processes, …)",
        "**Implementation**: one big privileged program; subsystems call each other directly",
      ]),
      L("Pros / cons", [
        "✅ **Performance**: function calls, shared data structures, no IPC",
        "✅ Easier cross-subsystem optimization",
        "❌ **Huge TCB**: a bug in any driver can crash/compromise everything",
        "❌ Hard to isolate faults or verify",
      ]),
      Q("xv6 is which architecture?", ["Microkernel", "Monolithic", "Exokernel", "Unikernel"], 1, "FS, drivers, scheduler all in the kernel."),
    ],
  },
  {
    id: "microkernel",
    title: "Microkernels & the minimality principle 🔬",
    caption: "Only what MUST be in the kernel.",
    tags: ["microkernel", "minimality", "IPC", "L4", "seL4"],
    frames: [
      T("Minimality principle (Liedtke)", "A concept is tolerated inside the kernel **only if moving it outside** would prevent implementing the system's required functionality."),
      C("Shape", "user:   [app] [FS server] [disk driver] [net server]\n           ╲      │IPC        │IPC\n─────────── small syscall interface: mostly IPC ───────────\nkernel:   address spaces · threads · IPC · (scheduling)", ""),
      L("Interface vs implementation", [
        "**Interface**: tiny — send/receive IPC, map memory, create threads",
        "**Implementation**: OS services are **user-level servers** in separate address spaces",
      ]),
      L("Pros / cons", [
        "✅ **Isolation**: a crashed driver can be restarted; small **TCB** (seL4 is formally verified)",
        "✅ Flexibility: swap servers",
        "❌ **IPC overhead**: more traps + context switches per operation",
        "❌ Harder to share state across services",
      ]),
      Q("Why is a microkernel's TCB smaller?", ["It has no drivers at all", "Drivers/FS run unprivileged, so their bugs can't directly compromise the whole system", "It uses Rust", "It's slower"], 1, "Less code runs with full privilege."),
    ],
  },
  {
    id: "exo-uni",
    title: "Exokernels & unikernels 🧪",
    caption: "High-level ideas only.",
    tags: ["exokernel", "unikernel", "libOS"],
    frames: [
      L("Exokernel", [
        "Separate **protection** from **management**",
        "Kernel only **securely multiplexes** raw resources (disk blocks, physical pages, CPU time) via secure bindings",
        "Abstractions (FS, VM policies) live in a **library OS** linked into each app → app-specific optimizations",
      ]),
      L("Unikernel", [
        "Compile **one app + only the library-OS pieces it needs** into a single image",
        "**Single address space**, no user/kernel boundary, runs on a **hypervisor**",
        "✅ Tiny, fast boot, syscalls become function calls  ❌ One app per VM; isolation relies on the hypervisor; debugging is harder",
      ]),
      Q("In a unikernel, a call to read() is…", ["A trap into a host kernel", "An ordinary function call into the linked library OS", "IPC to a server", "Impossible"], 1, "No privilege boundary inside the image."),
    ],
  },
  {
    id: "read-across-archs",
    title: "How read() works in 4 architectures 📖",
    caption: "Same call, very different paths.",
    tags: ["read", "IPC", "comparison", "performance", "security"],
    frames: [
      C("Monolithic", "app → ecall → kernel: sys_read → file → inode\n    → buffer cache → driver → (disk) → copyout → sret\n= 1 trap pair, rest are function calls", ""),
      C("Microkernel", "app → IPC send ─trap─▶ kernel ─switch─▶ FS server\nFS server (cache miss) → IPC ─▶ kernel ─▶ disk driver\ndriver → device → IPC reply ─▶ FS server → IPC reply ─▶ app\n= several traps + context switches (+ data copies/mapping)", ""),
      C("Exokernel", "app's libOS FS code (in app address space) finds block #\n→ small syscall: 'read block 1234' (kernel checks binding)\n→ data into app memory; libOS does caching/layout", ""),
      C("Unikernel", "app → read() = function call → libOS FS → driver\n(all in one address space; hypervisor isolates the VM)", ""),
      C("Compare", "               Perf             Security/isolation\nMonolithic     fast             big TCB, no internal isolation\nMicrokernel    IPC overhead     small TCB, isolated servers\nExokernel      fast, custom     small kernel; libOS bugs hurt only that app\nUnikernel      fastest calls    no internal isolation; relies on VMM", ""),
      Q("Counting kernel crossings, which typically needs the most for a cache-missing read()?", ["Monolithic", "Microkernel", "Unikernel", "All the same"], 1, "app→FS server→driver and replies each cross the kernel."),
    ],
  },
]);
