addReels("vm", [
  {
    id: "alloc-fragmentation",
    title: "Fragmentation: internal vs external 🧩",
    caption: "Free-space management mechanisms & policies.",
    tags: ["malloc", "fragmentation", "best fit", "first fit", "buddy"],
    frames: [
      L("Two flavors", [
        "**External**: total free memory is enough, but it's split into **non-contiguous holes** too small for the request",
        "**Internal**: allocated chunk is **bigger than requested**; waste is *inside* the allocation (rounding, fixed pages, size classes)",
      ]),
      L("Mechanisms", [
        "**Free list** of chunks; a **header** before each block stores size (+ magic)",
        "**Splitting**: carve a request out of a bigger free chunk",
        "**Coalescing**: merge adjacent free chunks on free",
        "Buddy allocator (power-of-2, easy coalescing → internal frag), slab / segregated lists",
      ]),
      L("Policies", [
        "**Best fit**: smallest chunk that fits — search everything, leaves tiny slivers",
        "**Worst fit**: largest chunk — leaves big leftovers, usually worse",
        "**First fit**: first chunk that fits — fast; pollutes front of list",
        "**Next fit**: first fit starting from last position",
      ]),
      C("Try it: free list [10, 30, 20]  request 15", "Best fit  → 20  ⇒ [10, 30, 5]\nWorst fit → 30  ⇒ [10, 15, 20]\nFirst fit → 30  ⇒ [10, 15, 20]", ""),
      Q("Paging (fixed 4 KB pages) eliminates which kind of fragmentation?", ["Internal", "External", "Both", "Neither"], 1, "Any free frame can satisfy any page → no external fragmentation. Last page of a region may be partly unused → internal fragmentation."),
    ],
  },
  {
    id: "base-bounds",
    title: "Base & Bounds in 20 seconds 📏",
    caption: "The simplest address translation.",
    tags: ["base and bounds", "relocation"],
    frames: [
      C("Translation", "if (vaddr >= bounds) → exception (kill)\npaddr = vaddr + base\n\nbase/bounds are privileged registers;\nreloaded on every context switch", ""),
      L("Pros", ["Simple, fast hardware (an add + compare)", "Isolation + relocation", "Tiny per-process state"]),
      L("Cons", [
        "Whole address space must be **contiguous** in physical memory → **external fragmentation**",
        "Unused gap between heap and stack still occupies physical memory → **internal fragmentation**/waste",
        "No sharing, no per-region permissions, hard to grow",
      ]),
      Q("Base = 16 KB, bounds = 4 KB. Virtual address 5000 →", ["Physical 21384", "Physical 5000", "Fault (out of bounds)", "Physical 16384"], 2, "5000 ≥ 4096 → out of bounds → exception."),
    ],
  },
  {
    id: "segmentation",
    title: "Segmentation: base & bounds, but per region",
    caption: "Code, heap, stack each get their own base/bounds.",
    tags: ["segmentation", "segment"],
    frames: [
      C("Translation", "VA = [ seg# (top bits) | offset ]\nif offset >= bounds[seg] → segfault\nPA = base[seg] + offset\n(stack segment grows negative → hardware has a direction bit)", ""),
      L("Pros", [
        "**Sparse** address spaces OK — no physical memory for the heap/stack gap",
        "**Sharing** (e.g., code segment shared read-only) with per-segment **protection bits**",
      ]),
      L("Cons", [
        "Variable-size segments → **external fragmentation** (need compaction)",
        "Still coarse: a sparsely used heap segment still wastes space",
      ]),
      Q("Where does the term 'segmentation fault' come from?", ["Paging", "Accessing an address outside a segment's bounds", "Disk sectors", "TLB misses"], 1, "Historic name — today it's usually a page fault on an unmapped page."),
    ],
  },
  {
    id: "paging",
    title: "Paging: fixed-size everything 📄",
    caption: "VPN → PPN. Clean, but the page table is big and slow.",
    tags: ["paging", "page table", "VPN", "PPN"],
    frames: [
      C("Translation", "VA = [  VPN  | offset ]\n          │\n     page table[VPN] → PTE { PPN, V, R, W, X, U, ... }\n          │\nPA = [  PPN  | offset ]   (offset unchanged)", ""),
      L("Pros", ["**No external fragmentation**", "Simple free-space management (free list of frames)", "Flexible: sparse address spaces, sharing, per-page permissions"]),
      L("Cons", [
        "Every access needs an **extra memory access** for the PTE → slow ⇒ **TLB**",
        "Linear page tables are **huge** ⇒ **multi-level page tables**",
        "Internal fragmentation in the last page",
      ]),
      Q("32-bit VA, 4 KB pages, 4-byte PTEs. Size of a linear page table per process?", ["4 KB", "1 MB", "4 MB", "4 GB"], 2, "2^32 / 2^12 = 2^20 entries × 4 B = 4 MB — per process! That's the motivation for multi-level tables."),
    ],
  },
  {
    id: "tlb",
    title: "The TLB makes paging fast ⚡",
    caption: "A tiny cache of translations. Locality is why it works.",
    tags: ["TLB", "ASID", "sfence.vma"],
    frames: [
      T("Problem", "Paging doubles (or worse) memory accesses: one for the PTE(s), one for the data."),
      T("Solution: TLB", "**Translation Lookaside Buffer** — small, fast, fully/highly associative cache in the MMU: `VPN → (PPN, perms)`."),
      L("How it works", [
        "**Hit**: translation in ~1 cycle",
        "**Miss**: walk the page table (hardware walker on RISC-V/x86; software handler on MIPS), insert entry, retry",
        "High hit rate thanks to **spatial & temporal locality** (one entry covers a whole 4 KB page)",
      ]),
      L("Context switches", [
        "Entries belong to one address space → **flush** on switch, or tag with **ASID**",
        "Changing PTEs ⇒ stale TLB entries ⇒ xv6 executes **`sfence.vma`** after writing `satp`/changing mappings",
      ]),
      Q("An array of 4-byte ints, 4 KB pages, accessed sequentially for the first time: TLB hit rate (ignoring other accesses)?", ["0%", "~50%", "1023/1024 ≈ 99.9%", "100%"], 2, "1 miss per page (1024 ints), the rest hit."),
    ],
  },
  {
    id: "multilevel-pt",
    title: "Multi-level page tables 🌳",
    caption: "Don't allocate page-table pages for unused regions.",
    tags: ["multi-level", "sv39", "page directory"],
    frames: [
      T("Problem", "Linear page tables waste memory on entries for **unmapped** VA space (most of it!)."),
      T("Idea", "Make the page table a **tree**. Split the VPN into indices; only allocate inner tables that are actually needed. Invalid top-level entry ⇒ whole subtree absent."),
      C("RISC-V Sv39", "VA (39 bits) = [ L2 (9) | L1 (9) | L0 (9) | offset (12) ]\n\nsatp → L2 table[L2] → L1 table[L1] → L0 table[L0] → PPN\n\n512 PTEs × 8 B = 4 KB per page-table page", "Exact PTE bit positions are not required."),
      L("Tradeoff", [
        "✅ Memory proportional to **used** address space",
        "✅ Each table fits in a page → easy allocation",
        "❌ TLB miss now costs **one memory access per level** (3 for Sv39)",
      ]),
      Q("A process maps only 1 page in Sv39. How many page-table pages are needed?", ["1", "3", "512", "2^27"], 1, "One page at each level: L2, L1, L0 = 3 pages (12 KB) instead of a massive linear table."),
    ],
  },
  {
    id: "va-end-to-end",
    title: "A load instruction, end to end 🔍",
    caption: "TLB → page walk → fault? → cache → DRAM.",
    tags: ["TLB", "cache", "page fault", "end-to-end"],
    frames: [
      C("ld a0, 0(a1)", "1. CPU issues virtual address VA\n2. TLB lookup(VPN)\n   ├─ hit  → PA (check perms!) ─────────────┐\n   └─ miss → page walk: satp → L2 → L1 → L0 │\n        (PTE reads go through the caches!)  │\n        PTE invalid / perms wrong?          │\n          → PAGE FAULT trap → kernel        │\n            (fix mapping & retry, or kill)  │\n        else insert into TLB ──────────────▶│\n3. Access data cache with PA ◀──────────────┘\n   L1 → L2 → L3 → DRAM on misses", ""),
      L("Key points", [
        "Permission checks (R/W/X/U) happen on hits too",
        "Page-table entries are just memory → can hit in the data caches",
        "After the kernel fixes a fault, the **same instruction re-executes** (sepc unchanged)",
      ]),
      Q("Worst case memory references for one load on Sv39 with a TLB miss and all cache misses (no fault)?", ["1", "2", "3", "4"], 3, "3 page-table levels + 1 for the data = 4 DRAM accesses."),
    ],
  },
  {
    id: "vm-tricks",
    title: "4 VM tricks every OS uses 🪄",
    caption: "Memory mappings + page-fault handlers = superpowers.",
    tags: ["demand paging", "copy-on-write", "shared memory", "null pointer"],
    frames: [
      T("Key enablers", "1️⃣ **Memory mappings** (choose what each VA maps to, with what permissions)\n2️⃣ **Page-fault handlers** (run kernel code when an access hits a missing/protected page)"),
      L("NULL pointer debugging", ["Leave **page 0 unmapped**", "`*NULL` → page fault → kill with a clear error instead of silently reading garbage"]),
      L("Demand paging (lazy allocation)", [
        "Don't allocate/load pages until **first touch**",
        "Fault handler: allocate frame (or read from disk/swap/executable), map it, **retry**",
        "Fast startup, less memory; too little RAM → **thrashing**",
      ]),
      L("Copy-on-write fork", [
        "Parent & child **share** frames, mapped **read-only**",
        "Write → store page fault → copy the page, map writable, retry",
        "fork+exec becomes cheap (most pages never copied)",
      ]),
      L("Shared memory", ["Map the **same physical frame** into two page tables", "IPC with no copying (also: shared libraries, mmap'd files)"]),
      Q("Which trick also makes xv6's user stack guard page work?", ["COW", "An unmapped (or non-PTE_U) page below the stack → overflow faults instead of corrupting data", "Shared memory", "DMA"], 1, "Same idea as NULL pointer protection: a deliberately inaccessible page."),
    ],
  },
]);
