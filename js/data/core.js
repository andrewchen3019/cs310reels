// Core data model + helpers for writing reels compactly.
//
// A reel = { id, title, caption, tags, frames, tip }
// A frame is one "slide" of the reel:
//   T(head, body)             big statement
//   L(head, items)            bullet list
//   C(head, code, caption)    code / ASCII diagram
//   Q(question, options, answerIndex, why)   quiz (does not auto-advance)
// Inline markup in text: **bold**, `code`, ==highlight==

window.TOPICS = [
  { id: "kernel",   name: "OS & Kernel",     handle: "the.kernel",        emoji: "🛡️", c1: "#ff3d6e", c2: "#7a1cff", glyphs: ["ecall", "sret", "stvec", "U→S", "trap"] },
  { id: "procs",    name: "Processes & Threads", handle: "fork.bomb",     emoji: "🧵", c1: "#ff8a00", c2: "#e52e71", glyphs: ["pid", "RUNNABLE", "swtch", "ZOMBIE", "ctx"] },
  { id: "syscalls", name: "Syscall API",     handle: "ecall.me",          emoji: "📞", c1: "#00c6ff", c2: "#0047ff", glyphs: ["fork()", "exec", "pipe", "dup", "fd 0 1 2"] },
  { id: "vm",       name: "Virtual Memory",  handle: "page.fault",        emoji: "🗺️", c1: "#11998e", c2: "#38ef7d", glyphs: ["VPN", "PPN", "PTE_V", "TLB", "satp"] },
  { id: "sync",     name: "Concurrency & Sync", handle: "spin.doctor",    emoji: "🔒", c1: "#f7971e", c2: "#c0392b", glyphs: ["acquire", "release", "CAS", "fence", "cv"] },
  { id: "sched",    name: "Scheduling",      handle: "time.slice",        emoji: "⏱️", c1: "#8e2de2", c2: "#4a00e0", glyphs: ["MLFQ", "RR", "vruntime", "SJF", "EEVDF"] },
  { id: "devio",    name: "Device I/O",      handle: "plic.picker",       emoji: "🔌", c1: "#f953c6", c2: "#b91d73", glyphs: ["MMIO", "IRQ", "DMA", "PLIC", "UART"] },
  { id: "fs",       name: "File Systems",    handle: "inode.influencer",  emoji: "💾", c1: "#2193b0", c2: "#6dd5ed", glyphs: ["inode", "bmap", "fsck", "log", "RAID"] },
  { id: "power",    name: "Power Mgmt",      handle: "dvfs.daily",        emoji: "🔋", c1: "#a8e063", c2: "#2f7336", glyphs: ["P-state", "C6", "V²f", "S3", "S4"] },
  { id: "virt",     name: "Virtual Machines", handle: "hyper.visor",      emoji: "🪆", c1: "#ee0979", c2: "#ff6a00", glyphs: ["VMM", "VM exit", "gPA", "virtio", "EPT"] },
  { id: "security", name: "Security",        handle: "ref.monitor",       emoji: "🔐", c1: "#232526", c2: "#d31027", glyphs: ["CIA", "ACL", "cap", "TCB", "salt"] },
  { id: "arch",     name: "OS Architectures", handle: "micro.kernel",     emoji: "🏛️", c1: "#614385", c2: "#516395", glyphs: ["IPC", "libOS", "μ", "server", "uni"] },
  { id: "labs",     name: "Labs",            handle: "xv6.labrat",        emoji: "🧪", c1: "#43cea2", c2: "#185a9d", glyphs: ["make qemu", "usertests", "panic", "gdb", "grade"] },
  { id: "gpu",      name: "GPUs (just for fun)", handle: "paged.attention", emoji: "🎮", c1: "#00f260", c2: "#0575e6", glyphs: ["KV$", "UVM", "SM", "warp", "pin"] },
  { id: "exam",     name: "Exam Practice",   handle: "final.boss",        emoji: "📝", c1: "#fc466b", c2: "#3f5efb", glyphs: ["Q1", "2 pts", "select all", "Part 2", "why?"] },
];

window.REELS = [];

window.T = (head, body) => ({ type: "text", head, body });
window.L = (head, items) => ({ type: "list", head, items });
window.C = (head, code, caption) => ({ type: "code", head, code, caption });
window.Q = (q, options, answer, why) => ({ type: "quiz", q, options, answer, why });

window.addReels = function (topic, reels) {
  for (const r of reels) {
    r.topic = topic;
    window.REELS.push(r);
  }
};
