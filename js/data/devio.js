addReels("devio", [
  {
    id: "device-big-picture",
    title: "App → driver → bus → device 🗺️",
    caption: "The end-to-end picture of device I/O.",
    tags: ["bus", "bus controller", "PCIe", "driver"],
    frames: [
      C("The stack", "  app          read(fd, buf, n)\n   │ syscall\n  kernel       FS / net stack → device DRIVER\n   │ loads/stores to device registers (MMIO)\n  CPU ── memory bus ── DRAM\n   │\n  bus controller / bridge (e.g., PCIe root complex)\n   │ peripheral bus\n  device controller: [status][command][data] regs\n   │                  + internal logic, buffers\n  device (disk, NIC, UART…)", ""),
      L("Peripheral bus (e.g., PCIe)", [
        "Standard, shared interconnect → plug in many devices from many vendors",
        "Decouples device speed/protocol from the CPU–memory path",
      ]),
      L("Bus controller / bridge", [
        "Translates CPU loads/stores at certain **physical addresses** into bus transactions to the right device",
        "Routes device **interrupts** and **DMA** requests to memory",
        "Software configures it: enumerate devices, assign address ranges (e.g., PCI config space / BARs)",
      ]),
      Q("Who decides which physical address range a PCI device's registers appear at?", ["The app", "Firmware/OS configures the device's BARs via the bus controller during enumeration", "The device chooses randomly", "The TLB"], 1, "Configuration space lets software discover devices and program their address windows."),
    ],
  },
  {
    id: "mmio",
    title: "MMIO: device registers are just addresses 📍",
    caption: "Loads and stores that talk to hardware.",
    tags: ["MMIO", "volatile", "kvmmake", "UART"],
    frames: [
      T("Memory-mapped I/O", "Device registers occupy **physical addresses**. A load/store to them goes over the bus to the device instead of DRAM."),
      C("xv6 maps them in the kernel page table (vm.c)", "kvmmap(kpgtbl, UART0,   UART0,   PGSIZE, PTE_R | PTE_W);\nkvmmap(kpgtbl, VIRTIO0, VIRTIO0, PGSIZE, PTE_R | PTE_W);\nkvmmap(kpgtbl, PLIC,    PLIC,    0x400000,  PTE_R | PTE_W);", "Direct-mapped (VA == PA), no PTE_X, no PTE_U."),
      C("Driver access (uart.c)", "#define Reg(r) ((volatile unsigned char *)(UART0 + r))\n#define ReadReg(r)    (*(Reg(r)))\n#define WriteReg(r,v) (*(Reg(r)) = (v))\n\nwhile((ReadReg(LSR) & LSR_TX_IDLE) == 0) ;\nWriteReg(THR, c);", ""),
      L("Gotchas", [
        "**volatile**: compiler must not cache/elide/reorder device accesses",
        "Device regions must be **uncached** — a read has side effects and values change on their own",
        "Not mapped PTE_U → user code can't touch devices (isolation!)",
        "Alternative on x86: port I/O (`in`/`out` instructions)",
      ]),
      Q("Why must the MMIO pointer be `volatile`?", ["To make it faster", "So the compiler performs every read/write exactly as written (no caching in a register or removing 'redundant' accesses)", "So it's mapped PTE_U", "To enable DMA"], 1, "Polling a status register in a loop would otherwise become an infinite loop on a stale register value."),
    ],
  },
  {
    id: "polling-vs-interrupts",
    title: "Polling vs interrupts 🔔",
    caption: "Who waits: the CPU, or the device?",
    tags: ["polling", "interrupts", "livelock", "coalescing"],
    frames: [
      L("Polling", [
        "CPU repeatedly reads a **status register** until ready",
        "✅ Lowest latency for **fast** devices; no interrupt overhead",
        "❌ **Wastes CPU** for slow devices — the CPU can't run other threads",
      ]),
      L("Interrupts", [
        "Issue the request, **block** the thread, schedule others; device interrupts when done",
        "✅ Overlap computation with I/O → better **utilization**",
        "❌ Per-interrupt overhead (trap, context switch, cache pollution)",
        "❌ **Livelock** under very high interrupt rates (e.g., packet floods): only handling interrupts, no progress",
      ]),
      L("Hybrids", [
        "Interrupt first, then **poll** while busy (e.g., Linux NAPI)",
        "**Interrupt coalescing**: one interrupt per batch",
        "Poll if the device is expected to be ready very soon",
      ]),
      Q("A device finishes requests in 100 ns; a context switch costs 2 µs. Best strategy?", ["Interrupts", "Polling", "DMA only", "Sleep for 1 s"], 1, "Waiting 100 ns beats paying microseconds of interrupt + scheduling overhead."),
    ],
  },
  {
    id: "plic-interrupts",
    title: "How xv6 finds WHICH device interrupted 🔎",
    caption: "PLIC claim → driver handler → complete.",
    tags: ["PLIC", "devintr", "uartintr", "claim", "IRQ"],
    frames: [
      C("Path", "device raises IRQ line → PLIC\nPLIC → hart: supervisor EXTERNAL interrupt\n  scause = 0x8000000000000009 (intr bit | 9)\n→ usertrap()/kerneltrap() → devintr()", ""),
      C("devintr() (trap.c)", "if (scause == 0x8000000000000009L) {\n  int irq = plic_claim();          // which device?\n  if (irq == UART0_IRQ)       uartintr();\n  else if (irq == VIRTIO0_IRQ) virtio_disk_intr();\n  else if (irq) printf(\"unexpected interrupt irq=%d\\n\", irq);\n  if (irq) plic_complete(irq);     // allow it again\n  return 1;\n}", ""),
      L("PLIC interaction (all MMIO)", [
        "**Init**: set per-IRQ **priority**, per-hart **enable** bits, hart **threshold**",
        "**Claim**: read the hart's claim register → highest-priority pending IRQ number",
        "**Complete**: write the IRQ number back → PLIC may deliver that source again",
      ]),
      T("Top half / bottom half", "`uartintr()` reads received chars (→ `consoleintr`) and pushes pending output; it **wakes** threads sleeping in `uartputc`/`consoleread`. Drivers are split into a part run by processes and a part run in interrupt context."),
      Q("What does `plic_claim()` return?", ["The scause value", "The IRQ number of the highest-priority pending device interrupt for this hart", "The address of the device", "The PID to wake"], 1, "That number selects the driver handler."),
    ],
  },
  {
    id: "dma",
    title: "DMA: let the device do the copying 🚚",
    caption: "Direct Memory Access — when and why.",
    tags: ["DMA", "IOMMU", "pinning", "descriptor"],
    frames: [
      L("Without DMA (programmed I/O)", ["CPU copies every word between device data register and memory", "Wastes CPU cycles on large transfers"]),
      L("With DMA", [
        "CPU writes a **descriptor**: physical address, length, direction",
        "Device's DMA engine transfers data **directly to/from memory** over the bus",
        "Device **interrupts** when done; CPU runs other work meanwhile",
      ]),
      L("When useful", ["Large/bulk transfers: disk blocks, network packets, GPU", "Not worth it for a few bytes (setup overhead) — e.g., UART chars"]),
      L("Gotchas", [
        "Devices use **physical** (or IOMMU-translated) addresses — not the process's VAs",
        "Buffer pages must be **pinned** (no paging out / remapping mid-transfer)",
        "**Cache coherence** between device writes and CPU caches",
        "Security: a device could DMA anywhere → **IOMMU** restricts it",
      ]),
      Q("xv6's virtio disk driver gives the device which kind of address for a buffer?", ["User virtual address", "Physical address (kernel VA == PA in xv6)", "Disk block number only", "A file descriptor"], 1, "Devices don't use the CPU's page tables."),
    ],
  },
]);
