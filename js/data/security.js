addReels("security", [
  {
    id: "cia",
    title: "C · I · A 🔐",
    caption: "Security goals, and what they mean for an OS.",
    tags: ["confidentiality", "integrity", "availability", "policy"],
    frames: [
      L("Goals", [
        "**Confidentiality**: no unauthorized **reading** of data",
        "**Integrity**: no unauthorized **modification**",
        "**Availability**: authorized users can actually **use** the system",
      ]),
      C("For an OS", "C  process memory isolation, file read perms,\n   clearing freed pages before reuse\nI  kernel memory not writable by users, file write perms,\n   page-table U/W bits\nA  scheduler fairness/preemption, quotas, ulimits\n   (fork bomb = availability attack)", ""),
      T("Policy vs mechanism", "**Policy** = what is allowed (\"only alice may read grades.txt\"). **Mechanism** = how it's enforced (permission bits, page tables, reference monitor)."),
      Q("The kernel zeroes pages before giving them to a new process. Which goal?", ["Availability", "Integrity", "Confidentiality", "Authentication"], 2, "Prevents leaking the previous owner's data."),
    ],
  },
  {
    id: "threat-model",
    title: "Write a threat model 🎯",
    caption: "Who do you trust, and what can the attacker do?",
    tags: ["threat model", "trust", "attacker"],
    frames: [
      L("Components of a threat model", [
        "**Trusted** principals/components (e.g., hardware, kernel, root)",
        "What the attacker **can** compromise/do (run arbitrary user code, control the network, read disk if stolen)",
        "What the attacker **cannot** do (physical probing, break crypto, compromise the kernel)",
        "The **goals** you defend (C/I/A for which assets)",
      ]),
      T("Example: multi-user OS", "Trusted: hardware + kernel. Attacker: a local user running any program. Cannot: physically access the machine. Goal: can't read/modify other users' files or memory, can't crash the system."),
      Q("Meltdown broke which assumption of many OS threat models?", ["Attacker has physical access", "User code can't read kernel memory mapped in its address space (hardware enforces U-bit isolation)", "Crypto is secure", "Root is trusted"], 1, "Hardware isolation was assumed — speculation leaked through a side channel."),
    ],
  },
  {
    id: "meltdown",
    title: "Meltdown in 5 steps 🫠",
    caption: "Side channel: speculative execution + cache timing.",
    tags: ["side channel", "meltdown", "speculation", "flush+reload", "KPTI"],
    frames: [
      T("Side-channel attack", "Learn secrets through **non-functional** effects — timing, cache state, power — rather than the program's intended outputs."),
      C("Meltdown", "1. Flush probe array (256 pages) from cache\n2. Load secret byte from KERNEL address\n      → faults, but CPU speculatively continues…\n3. Speculatively load probe[secret * 4096]\n      → brings that line into the cache\n4. Exception retires; registers rolled back\n      (but cache state is NOT rolled back!)\n5. Time access to probe[i*4096] for i=0..255\n      → the fast one reveals the secret byte", ""),
      L("Why it worked", [
        "Kernel memory was **mapped in every user page table** (PTE_U clear) for fast syscalls",
        "Permission check happened late, after dependent speculative loads",
      ]),
      L("Mitigation", ["**KPTI**: separate page tables; user page table maps almost no kernel memory (like xv6's design!)", "Hardware fixes in newer CPUs"]),
      Q("Which part of microarchitectural state carries the leaked information in Meltdown?", ["Registers", "Cache (which line is cached)", "TLB permissions", "Page table"], 1, "Speculative results are discarded from registers, but cache footprints remain."),
    ],
  },
  {
    id: "design-principles",
    title: "Saltzer & Schroeder principles 🏛️",
    caption: "How they show up in OSes.",
    tags: ["fail-safe defaults", "least privilege", "complete mediation", "economy of mechanism"],
    frames: [
      L("Principles + OS examples", [
        "**Economy of mechanism**: keep it small & simple → small kernels / small TCB",
        "**Fail-safe defaults**: deny unless explicitly allowed → new files not world-writable; unmapped pages fault",
        "**Complete mediation**: check **every** access → kernel validates every syscall arg/pointer",
        "**Open design**: security shouldn't rely on secret design (only keys/passwords secret)",
        "**Separation of privilege**: require multiple conditions (2FA, sudo + password)",
        "**Least privilege**: give only what's needed → drop root after binding port, capabilities",
        "**Least common mechanism**: minimize shared state between users (shared /tmp is risky)",
        "**Psychological acceptability**: usable, or people bypass it",
      ]),
      Q("UNIX checks permissions at open() but not at each read(). Which principle is (partly) relaxed?", ["Open design", "Complete mediation", "Fail-safe defaults", "Economy of mechanism"], 1, "Revoking permission after open doesn't stop the existing fd."),
    ],
  },
  {
    id: "tcb",
    title: "Trusted Computing Base 🧱",
    caption: "Everything that must be correct for security to hold.",
    tags: ["TCB", "trust"],
    frames: [
      T("TCB", "The set of hardware + software components that the security policy **depends on**. A bug in the TCB can break security; a bug outside it can't."),
      L("Typical OS TCB", ["CPU, MMU, firmware", "The entire kernel (monolithic: drivers & FS too!)", "Privileged daemons (login, sshd), setuid programs", "Config: /etc/passwd, /etc/shadow"]),
      T("Design goal", "**Minimize the TCB** — fewer lines of trusted code ⇒ fewer bugs, easier to audit/verify (microkernels, seL4)."),
      Q("Moving a device driver from kernel to a user-level server (microkernel) does what to the TCB for file confidentiality?", ["Grows it", "Can shrink it — a buggy driver no longer has full kernel privilege", "No effect", "Removes the kernel from it"], 1, "Isolated components with limited rights fall out of (or matter less to) the TCB."),
    ],
  },
  {
    id: "authentication",
    title: "Passwords done right 🔑",
    caption: "Authentication with salted hashes.",
    tags: ["authentication", "hash", "salt", "/etc/shadow"],
    frames: [
      T("Authentication", "Verify **who** a principal is: something you **know** (password), **have** (token), **are** (biometric)."),
      C("OS password storage", "/etc/shadow  (readable only by root):\n  alice:$6$<salt>$<hash(salt || password)>\n\nlogin:\n  h = hash(salt || typed_password)\n  compare h with stored hash", ""),
      L("Why hashes?", [
        "**One-way**: stealing the file doesn't directly reveal passwords",
        "**Salt** (random per user): same password → different hashes; defeats **precomputed** (rainbow) tables; attacker must crack each user separately",
        "Use a **slow** hash (bcrypt/scrypt/many rounds) → brute force is expensive",
      ]),
      Q("What does a salt NOT protect against?", ["Rainbow tables", "Identical passwords having identical hashes", "A targeted brute-force guess of one user's weak password", "Cracking all users at once with one guess list pass"], 2, "Salt is stored with the hash; an attacker can still brute-force one account — slowness helps there."),
    ],
  },
  {
    id: "authorization",
    title: "ACLs vs capabilities ⚔️",
    caption: "Two ways to slice the access control matrix.",
    tags: ["authorization", "ACL", "capability", "reference monitor", "access matrix"],
    frames: [
      L("Vocabulary", [
        "**Subjects** (users/processes) perform **operations** (read/write/exec) on **objects** (files, memory)",
        "**Policy**: the **access control matrix** M[subject][object] = rights",
        "**Reference monitor**: mediates every access, consults the policy (the kernel)",
      ]),
      C("The matrix", "            grades.txt   /bin/ls   printer\nalice       rw           x         w\nbob         r            x         -\n\nACL       = store each COLUMN with the object\nCapability = store each ROW with the subject", ""),
      C("Tradeoffs", "Operation                     ACL          Capabilities\nWho can access object X?      easy         hard (scan all)\nWhat can subject S access?    hard         easy\nRevoke a right                easy         hard (copies!)\nDelegate a right              hard         easy (pass it)\nCheck an access               search list  present the token\nLeast privilege per process   coarse       fine-grained", ""),
      T("UNIX does both", "Permission bits / ACL checked at **open()** → returns an **fd**, which acts like a **capability** for later read/write (and can be passed via fork or sockets)."),
      Q("You want to let a helper process write to just one of your files and nothing else. Best fit?", ["ACL", "Capability (pass it an fd / token for that file)", "Password", "RAID"], 1, "Capabilities make fine-grained delegation natural."),
    ],
  },
]);
