addReels("virt", [
  {
    id: "vm-abstraction",
    title: "What is a VM? Where's the hypervisor? 🪆",
    caption: "Virtualize the whole machine.",
    tags: ["hypervisor", "VMM", "type 1"],
    frames: [
      C("Picture (type 1 / bare-metal)", "[ app ][ app ]   [ app ]\n[ guest OS A ]   [ guest OS B ]\n[        hypervisor (VMM)        ]\n[           hardware             ]", ""),
      L("The abstraction", [
        "Each VM sees a complete **virtual machine**: CPUs, memory, devices",
        "Unmodified guest OS believes it owns the hardware",
        "Hypervisor **multiplexes** & **isolates** VMs — like an OS whose 'processes' are OSes",
        "Goals: fidelity, performance (most instructions run natively), isolation",
      ]),
      Q("Which resource does the hypervisor need to virtualize that a normal OS doesn't expose to processes?", ["Registers", "Privileged state: page-table base, trap vectors, interrupt controls, devices", "Integer ALU", "Stack"], 1, "Guests expect to manage the privileged machine state themselves."),
    ],
  },
  {
    id: "trap-and-emulate",
    title: "Trap-and-emulate 🎭",
    caption: "Run the guest kernel deprivileged; catch & fake privileged ops.",
    tags: ["trap and emulate", "deprivilege", "Popek Goldberg"],
    frames: [
      L("How it works", [
        "Guest kernel runs in **user mode** (deprivileged)",
        "Normal instructions run **natively** at full speed",
        "A **privileged** instruction (write satp, sret, disable interrupts) → **traps** to the hypervisor",
        "Hypervisor **emulates** its effect on the **virtual CPU state** (virtual mode bit, virtual CSRs), then resumes the guest",
      ]),
      C("Guest app makes a syscall", "app: ecall ──trap──▶ hypervisor\n   hypervisor: 'vCPU was in virtual U-mode'\n   → set virtual sepc/scause, virtual mode = S\n   → jump to guest kernel's stvec handler\nguest kernel handles it ... sret ──trap──▶ hypervisor\n   → virtual mode = U, resume app", "Every transition costs extra traps!"),
      L("Requirements & costs", [
        "Every **sensitive** instruction must be **privileged** (trap) — Popek & Goldberg. Old x86 violated this (e.g., `popf` silently ignored) → binary translation / paravirtualization",
        "Heavy overhead: syscalls, interrupts, page-table updates all bounce through the hypervisor",
      ]),
      Q("Why did classic x86 break pure trap-and-emulate?", ["No user mode", "Some sensitive instructions behaved differently in user mode without trapping", "It had no MMU", "It had too many registers"], 1, "Silent failure means the hypervisor never gets a chance to emulate."),
    ],
  },
  {
    id: "hw-virt-extensions",
    title: "Hardware virtualization extensions 🏎️",
    caption: "A new privilege mode for guests (VT-x, AMD-V, RISC-V H).",
    tags: ["VT-x", "H extension", "VS-mode", "VM exit"],
    frames: [
      L("What they add", [
        "A new mode/level: guest kernel runs in a real **guest-privileged** mode (RISC-V **VS-mode**, x86 non-root ring 0)",
        "Separate copies of supervisor CSRs for the guest (vsstatus, vsatp…)",
        "Guest syscalls & traps go **straight to the guest kernel** — no hypervisor involvement",
        "**VM exits** only for events the hypervisor configured (certain instructions, device access, external interrupts)",
        "Hardware support for **nested paging**",
      ]),
      L("Why faster than trap-and-emulate", [
        "Fewer traps: the common transitions (syscall, sret, CSR access) stay inside the guest",
        "Simpler hypervisor (no binary translation)",
        "Remaining cost: each VM exit is still expensive",
      ]),
      Q("With hardware extensions, a guest app's syscall is handled…", ["By the hypervisor then forwarded", "Directly by the guest kernel without a VM exit", "By the host OS", "Via binary translation"], 1, "That's the main win."),
    ],
  },
  {
    id: "shadow-page-tables",
    title: "Shadow page tables 👥",
    caption: "Build GVA→HPA mappings the real MMU can use.",
    tags: ["shadow page table", "GVA", "GPA", "HPA"],
    frames: [
      C("Three address spaces", "GVA  guest virtual    ─guest PT──▶  GPA  guest 'physical'\nGPA                   ─hypervisor─▶ HPA  host physical\n\nShadow PT (built by hypervisor): GVA ──▶ HPA directly\nReal satp points at the SHADOW table", ""),
      L("Building up to it", [
        "Guest writes its satp → traps → hypervisor switches to the matching shadow table",
        "Hypervisor **write-protects** guest page-table pages → guest PTE update traps → update shadow",
        "Or lazily: on a 'hidden' page fault, walk guest PT, compose with GPA→HPA, fill shadow",
        "Real guest page faults are reflected into the guest kernel",
      ]),
      L("Costs", ["Many traps on page-table updates & context switches", "Memory for shadow tables per guest process", "Complex"]),
      Q("Why does the hypervisor mark the guest's page-table pages read-only?", ["To save memory", "So it traps on guest PTE writes and can keep the shadow table in sync", "So guests can't read them", "For DMA"], 1, "Otherwise the shadow would silently become stale."),
    ],
  },
  {
    id: "nested-paging",
    title: "Two-level (nested) translation 🪜🪜",
    caption: "Hardware walks both tables. Cheaper updates, costlier TLB misses.",
    tags: ["nested paging", "EPT", "two-dimensional walk", "G-stage"],
    frames: [
      L("How it works", [
        "Guest manages its own PT (GVA→GPA) **without traps**",
        "Hypervisor manages a second PT (GPA→HPA): EPT/NPT, RISC-V **G-stage**",
        "Hardware walks **both**; TLB caches the final GVA→HPA",
      ]),
      C("Cost of a TLB miss", "Each guest PT level is a GPA → must itself be\ntranslated through the host PT.\n\nrefs = (n+1)(m+1) − 1\n  x86 4-level × 4-level: 5·5 − 1 = 24\n  Sv39 3-level × 3-level: 4·4 − 1 = 15\n(vs 4 / 3 natively)", ""),
      L("Tradeoff vs shadow", ["✅ No traps on guest PT updates or context switches", "✅ Much simpler hypervisor", "❌ TLB misses are much more expensive → huge pages help"]),
      Q("Guest uses 2-level PT, host uses 2-level PT. Worst-case memory refs for a TLB miss (to get the final HPA)?", ["4", "8", "9", "16"], 1, "(2+1)(2+1) − 1 = 8."),
    ],
  },
  {
    id: "device-virt",
    title: "Virtual devices: emulate, paravirt, passthrough 🔌",
    caption: "Three ways to give a VM a NIC or disk.",
    tags: ["emulation", "paravirtualization", "virtio", "passthrough", "SR-IOV"],
    frames: [
      L("Emulation", [
        "Guest uses an unmodified driver for a real device model (e.g., e1000)",
        "Every MMIO access traps → hypervisor emulates the device",
        "✅ Works with any guest  ❌ **Slow** (many traps per I/O)",
      ]),
      L("Paravirtualization", [
        "Guest knows it's virtualized; uses a special driver (**virtio**)",
        "Shared-memory **ring buffers** + batched notifications",
        "✅ **Fast**, few exits  ❌ Needs guest drivers",
      ]),
      L("Direct access (passthrough)", [
        "Assign a physical device (or an SR-IOV virtual function) to the VM",
        "**IOMMU** restricts its DMA to the VM's memory",
        "✅ Near-native  ❌ Hard to share among VMs, hard to live-migrate, needs hardware support",
      ]),
      Q("xv6's virtio_disk driver is an example of…", ["Emulation", "Paravirtualization (on QEMU)", "Passthrough", "None"], 1, "virtio is the canonical paravirtual device interface."),
    ],
  },
]);
