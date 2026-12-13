addReels("gpu", [
  {
    id: "gpu-fun",
    title: "GPUs meet OS concepts (just for fun) 🎮",
    caption: "Not on the exam — but it deepens the VM ideas.",
    tags: ["GPU", "thrashing", "pinning", "PagedAttention"],
    frames: [
      L("Demand paging on GPUs (unified memory)", [
        "GPU touches a page not resident in GPU memory → fault → migrate the page",
        "Working set > GPU memory → pages ping-pong → **thrashing** (same as CPU demand paging, but the faults are far more expensive)",
      ]),
      L("DMA + demand paging", [
        "Devices DMA to **physical** pages; they can't easily handle a page fault mid-transfer",
        "So buffers get **pinned** (can't be swapped/moved) during DMA",
      ]),
      L("PagedAttention (LLM serving)", [
        "Old way: reserve one big **contiguous** KV-cache region per request at max length → **internal + external fragmentation**",
        "Paged: KV cache split into fixed-size **blocks** + a per-request **block table** (a page table!)",
        "Waste limited to the **last** block; blocks can be **shared** (copy-on-write for beams/prefixes)",
      ]),
      Q("PagedAttention's block table is most analogous to…", ["A TLB", "A page table mapping logical blocks to physical blocks", "A RAID stripe", "A file descriptor"], 1, "Same indirection trick as virtual memory."),
    ],
  },
]);
