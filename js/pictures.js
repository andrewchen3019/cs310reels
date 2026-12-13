// Animated SVG pictures for the reels, plus topic cover art.
// Pictures are inserted into reels as "pic" frames (see REEL_PICS at the bottom).
(() => {
  const svg = (body, vb = "0 0 320 200") =>
    `<svg class="pic" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img"><defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#fff"/></marker></defs>${body}</svg>`;
  const tx = (x, y, s, fs = 11, anchor = "middle", c = "tx") => `<text class="${c}" x="${x}" y="${y}" font-size="${fs}" text-anchor="${anchor}">${s}</text>`;
  const box = (x, y, w, h, label, c = "bx", fs = 11) => `<rect class="${c}" x="${x}" y="${y}" width="${w}" height="${h}" rx="6"/>` + (label ? tx(x + w / 2, y + h / 2 + fs * 0.36, label, fs) : "");
  const ar = (x1, y1, x2, y2, c = "ln") => `<line class="${c}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#ah)"/>`;
  const pa = (d, c = "ln", arrow = true) => `<path class="${c}" d="${d}" ${arrow ? 'marker-end="url(#ah)"' : ""}/>`;
  const mover = (d, dur = 3, c = "dot", r = 5, begin = 0) => `<circle class="${c}" r="${r}"><animateMotion dur="${dur}s" begin="${begin}s" repeatCount="indefinite" path="${d}"/></circle>`;
  // reveal step i (0-based) of n over a T-second loop; stays visible until the loop restarts
  const reveal = (i, n, T, inner) => {
    const b = Math.min(0.96, i / n + 0.04), a = Math.min(i / n, b);
    return `<g opacity="0">${inner}<animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;${a.toFixed(3)};${b.toFixed(3)};0.97;1" dur="${T}s" repeatCount="indefinite"/></g>`;
  };
  // visible only during window [a,b] of the loop
  const during = (a, b, T, inner) => {
    const anim = b >= 1
      ? `values="0;0;1;1" keyTimes="0;${a};${a + 0.01};1"`
      : `values="0;0;1;1;0;0" keyTimes="0;${a};${a + 0.01};${b};${b + 0.01};1"`;
    return `<g opacity="0">${inner}<animate attributeName="opacity" ${anim} dur="${T}s" repeatCount="indefinite"/></g>`;
  };

  const P = {};

  P.modes = svg(`
    ${box(70, 14, 180, 40, "U-mode · user programs", "b1", 12)}
    ${box(70, 80, 180, 40, "S-mode · kernel", "b2", 12)}
    ${box(70, 146, 180, 40, "M-mode · firmware", "bx", 12)}
    ${ar(110, 56, 110, 78)}${ar(210, 78, 210, 56)}
    ${tx(60, 70, "trap", 10, "end")}${tx(260, 70, "sret", 10, "start")}
    ${mover("M110 34 L110 100", 2.2, "dot", 5)}
    ${mover("M210 100 L210 34", 2.2, "dot2", 5, 1.1)}
    ${tx(30, 40, "🔒", 14)}${tx(30, 106, "🔑", 14)}
  `);

  P.trapflow = svg(`
    ${box(10, 30, 90, 26, "user code", "b1")}${box(115, 30, 90, 26, "uservec")}${box(220, 30, 90, 26, "usertrap()", "b2")}
    ${box(220, 140, 90, 26, "syscall()", "b2")}${box(115, 140, 90, 26, "usertrapret()")}${box(10, 140, 90, 26, "userret")}
    ${ar(100, 43, 113, 43)}${ar(205, 43, 218, 43)}${ar(265, 56, 265, 138)}${ar(220, 153, 207, 153)}${ar(115, 153, 102, 153)}${ar(55, 140, 55, 58)}
    ${tx(160, 72, "save regs → trapframe", 9)}${tx(160, 84, "satp → kernel PT", 9)}
    ${tx(160, 126, "sepc = epc (+4)", 9)}${tx(55, 182, "satp → user PT; sret", 9)}
    ${tx(28, 100, "ecall", 9, "start")}
    ${mover("M55 43 L160 43 L265 43 L265 153 L160 153 L55 153 Z", 6, "dot", 6)}
  `);

  P.states = svg(`
    ${box(5, 26, 70, 28, "NEW")}${box(95, 26, 70, 28, "READY", "b1")}${box(200, 26, 70, 28, "RUNNING", "b2")}
    ${box(150, 136, 70, 28, "BLOCKED", "b1")}${box(245, 136, 70, 28, "ZOMBIE")}
    ${ar(75, 40, 93, 40)}
    ${pa("M165 32 Q182 6 200 32")}${tx(182, 14, "dispatch", 9)}
    ${pa("M200 48 Q182 74 165 48")}${tx(182, 76, "preempt", 9)}
    ${pa("M228 54 L196 134")}${tx(232, 98, "wait I/O", 9, "start")}
    ${pa("M160 134 L132 56")}${tx(126, 102, "wakeup", 9, "end")}
    ${pa("M258 54 L276 134")}${tx(290, 98, "exit", 9, "start")}
    ${mover("M130 40 Q182 2 235 40 L185 150 L130 40", 5, "dot", 6)}
  `);

  P.forktree = svg(`
    ${reveal(0, 3, 6, box(135, 10, 50, 24, "P", "b1") )}
    ${reveal(1, 3, 6, `${pa("M150 34 L95 68")}${pa("M170 34 L225 68")}${box(70, 70, 50, 24, "P", "b1")}${box(200, 70, 50, 24, "C1", "b2")}${tx(290, 86, "fork #1", 10)}`)}
    ${reveal(2, 3, 6, `${pa("M85 94 L60 128")}${pa("M105 94 L130 128")}${pa("M215 94 L195 128")}${pa("M235 94 L260 128")}
      ${box(35, 130, 50, 24, "P", "b1")}${box(105, 130, 50, 24, "C2", "b2")}${box(170, 130, 50, 24, "C1", "b2")}${box(240, 130, 50, 24, "C3", "b2")}
      ${tx(160, 182, "4 processes → printf(\"hi\") ×4", 11)}`)}
  `);

  P.fdtable = svg(`
    ${tx(30, 22, "proc A", 10)}${tx(160, 22, "struct file", 10)}${tx(275, 22, "object", 10)}
    ${box(10, 30, 40, 22, "0")}${box(10, 56, 40, 22, "1")}${box(10, 82, 40, 22, "3")}
    ${tx(30, 128, "child (fork)", 10)}
    ${box(10, 136, 40, 22, "1", "b2")}${box(10, 162, 40, 22, "3", "b2")}
    ${box(110, 36, 100, 26, "R  off=–", "b1", 10)}${box(110, 76, 100, 26, "W  off=120", "b1", 10)}${box(110, 116, 100, 26, "R  pipe", "b1", 10)}
    ${box(240, 36, 70, 26, "console", "bx", 10)}${box(240, 76, 70, 26, "inode 23", "bx", 10)}${box(240, 116, 70, 26, "pipe buf", "bx", 10)}
    ${ar(50, 41, 108, 49)}${ar(50, 67, 108, 89)}${ar(50, 93, 108, 127)}
    ${pa("M50 147 Q80 120 108 92", "ln dash")}${pa("M50 173 Q90 160 108 133", "ln dash")}
    ${ar(210, 49, 238, 49)}${ar(210, 89, 238, 89)}${ar(210, 129, 238, 129)}
    ${tx(160, 175, "shared struct file ⇒ shared offset", 10)}
  `);

  P.pipe = svg(`
    ${box(8, 70, 70, 50, "writer", "b1")}${box(242, 70, 70, 50, "reader", "b2")}
    <rect class="tube" x="84" y="80" width="152" height="30" rx="15"/>
    ${tx(92, 72, "p[1]", 10, "start")}${tx(228, 72, "p[0]", 10, "end")}
    ${[0, 0.6, 1.2, 1.8, 2.4].map((b) => `<rect class="byte" x="-6" y="-6" width="12" height="12" rx="2"><animateMotion dur="3s" begin="${b}s" repeatCount="indefinite" path="M88 95 L232 95"/></rect>`).join("")}
    ${tx(160, 150, "read() blocks while empty", 10)}
    ${tx(160, 166, "read() = 0 (EOF) only when ALL write ends closed", 10)}
    ${tx(160, 40, "kernel buffer", 10)}
  `);

  P.pagewalk = svg(`
    ${box(20, 8, 60, 22, "L2", "b1", 10)}${box(80, 8, 60, 22, "L1", "b2", 10)}${box(140, 8, 60, 22, "L0", "b1", 10)}${box(200, 8, 100, 22, "offset", "bx", 10)}
    ${tx(10, 23, "VA", 10, "end")}
    ${box(20, 60, 55, 112, "", "bx")}${box(105, 60, 55, 112, "", "bx")}${box(190, 60, 55, 112, "", "bx")}${box(265, 92, 50, 50, "page", "b2", 10)}
    ${tx(47, 52, "satp→", 9)}${tx(132, 52, "L1 table", 9)}${tx(217, 52, "L0 table", 9)}
    ${reveal(0, 4, 6, `<rect class="hit" x="22" y="80" width="51" height="10"/>${pa("M50 30 L47 78", "ln dash")}`)}
    ${reveal(1, 4, 6, `${ar(73, 85, 103, 66)}<rect class="hit" x="107" y="130" width="51" height="10"/>${pa("M110 30 L132 128", "ln dash")}`)}
    ${reveal(2, 4, 6, `${ar(158, 135, 188, 66)}<rect class="hit" x="192" y="100" width="51" height="10"/>${pa("M170 30 L217 98", "ln dash")}`)}
    ${reveal(3, 4, 6, `${ar(243, 105, 263, 112)}${tx(160, 192, "3 memory reads per TLB miss (Sv39)", 10)}`)}
  `);

  P.tlb = svg(`
    ${box(10, 80, 60, 36, "CPU", "b1")}${box(110, 80, 70, 36, "TLB", "b2")}${box(240, 80, 70, 36, "cache/RAM", "bx", 10)}
    ${box(110, 150, 70, 36, "page walk", "bx", 10)}
    ${ar(70, 98, 108, 98)}${ar(180, 92, 238, 92)}${tx(206, 74, "hit ~1 cycle", 9)}
    ${pa("M145 116 L145 148")}${tx(155, 136, "miss", 9, "start")}
    ${pa("M180 168 Q215 168 230 118")}${tx(215, 186, "fill TLB", 9)}
    ${mover("M40 98 L145 98 L275 92", 1.6, "dot", 5)}
    ${mover("M40 98 L145 98 L145 168 Q215 168 275 98", 4, "dot2", 5, 0.5)}
    ${tx(160, 40, "VPN → PPN cache", 12)}
  `);

  P.cow = svg(`
    ${box(10, 20, 90, 30, "parent PT", "b1")}${box(220, 20, 90, 30, "child PT", "b2")}
    ${box(110, 130, 100, 40, "frame A", "bx")}
    ${ar(55, 50, 140, 128)}
    ${during(0, 0.5, 8, `${ar(265, 50, 180, 128)}${tx(160, 100, "both R/O · refcnt 2", 10)}`)}
    ${during(0.5, 1, 8, `${box(230, 130, 80, 40, "frame B", "b2")}${ar(265, 50, 268, 128)}${tx(160, 100, "store fault → copy", 10)}${tx(270, 188, "W", 11)}${tx(160, 188, "refcnt 1", 10)}`)}
    ${during(0.45, 0.6, 8, tx(250, 80, "💥 write!", 13))}
  `);

  P.frag = svg(`
    ${tx(10, 22, "external: 3 holes of 10 free, but need 15", 10, "start")}
    ${[[20, 50, "u"], [70, 15, "f"], [85, 45, "u"], [130, 15, "f"], [145, 50, "u"], [195, 15, "f"], [210, 30, "u"]].map(([x, w, k]) => `<rect class="${k === "u" ? "b1" : "free"}" x="${x}" y="32" width="${w}" height="34"/>`).join("")}
    ${box(250, 32, 60, 34, "need 15 ✗", "bad", 10)}
    ${tx(10, 112, "internal: asked 5 KB, got two 4 KB pages", 10, "start")}
    <rect class="b2" x="20" y="124" width="140" height="40"/><rect class="b2" x="160" y="124" width="140" height="40"/>
    <rect class="waste" x="195" y="124" width="105" height="40"/>
    ${tx(110, 148, "used", 11)}${tx(248, 148, "wasted", 11)}
  `);

  P.race = svg(`
    ${tx(60, 18, "T1", 12)}${tx(200, 18, "T2", 12)}${tx(290, 18, "count", 11)}
    ${[["ld 5", 0, 0], ["ld 5", 1, 1], ["add 6", 0, 2], ["add 6", 1, 3], ["st 6", 0, 4], ["st 6", 1, 5]].map(([s, t, i]) =>
      reveal(i, 7, 9, box(t ? 160 : 20, 28 + i * 24, 80, 20, s, t ? "b2" : "b1", 10))).join("")}
    ${[["5", 0], ["5", 1], ["5", 2], ["5", 3], ["6", 4], ["6 ✗", 5]].map(([v, i]) => reveal(i, 7, 9, tx(290, 42 + i * 24, v, 11))).join("")}
    ${reveal(6, 7, 9, tx(160, 196, "two increments, one lost", 11))}
  `);

  P.pingpong = svg(`
    ${[0, 1, 2, 3].map((i) => `${box(12 + i * 78, 20, 64, 30, "core " + i, "bx", 10)}${box(12 + i * 78, 70, 64, 30, "L1$", "b1", 10)}`).join("")}
    <line class="ln" x1="10" y1="140" x2="310" y2="140"/>${tx(160, 160, "interconnect · invalidations", 10)}
    ${[0, 1, 2, 3].map((i) => `<line class="ln dash" x1="${44 + i * 78}" y1="100" x2="${44 + i * 78}" y2="140"/>`).join("")}
    <rect class="byte" x="-14" y="-8" width="28" height="16" rx="3"><animateMotion dur="2.4s" repeatCount="indefinite" path="M44 85 L44 140 L200 140 L200 85 L200 140 L122 140 L122 85 L122 140 L278 140 L278 85 L278 140 L44 140 Z"/></rect>
    ${tx(160, 190, "every test_and_set steals the lock line", 10)}
  `);

  P.mcs = svg(`
    ${box(10, 20, 70, 26, "tail", "bx", 10)}
    ${box(20, 90, 80, 50, "", "b2")}${tx(60, 110, "holder", 10)}${tx(60, 128, "in CS", 9)}
    ${box(120, 90, 80, 50, "", "b1")}${tx(160, 110, "waiter", 10)}
    ${box(220, 90, 80, 50, "", "b1")}${tx(260, 110, "waiter", 10)}
    ${ar(100, 115, 118, 115)}${ar(200, 115, 218, 115)}${tx(110, 106, "next", 8)}${tx(210, 106, "next", 8)}
    ${pa("M80 33 Q250 33 260 88")}
    ${[160, 260].map((x) => `<g transform="translate(${x} 128)"><circle class="spin" r="6"/><animateTransform attributeName="transform" type="rotate" additive="sum" from="0" to="360" dur="1s" repeatCount="indefinite"/></g>`).join("")}
    ${tx(160, 170, "each waiter spins on ITS OWN flag", 10)}
    ${tx(160, 186, "release = write one successor's flag", 10)}
  `);

  P.deadlock = svg(`
    <circle class="b1" cx="70" cy="60" r="28"/>${tx(70, 64, "T1", 12)}
    <circle class="b2" cx="250" cy="140" r="28"/>${tx(250, 144, "T2", 12)}
    ${box(220, 40, 60, 40, "lock A", "bx", 10)}${box(40, 120, 60, 40, "lock B", "bx", 10)}
    ${pa("M218 60 L100 60", "ln flow")}${tx(160, 52, "A held by T1", 9)}
    ${pa("M250 82 L250 110", "ln flow")}${tx(256, 98, "T2 wants A", 9, "start")}
    ${pa("M102 140 L220 140", "ln flow")}${tx(160, 132, "B held by T2", 9)}
    ${pa("M70 90 L70 118", "ln flow")}${tx(64, 106, "T1 wants B", 9, "end")}
    ${tx(160, 190, "cycle ⇒ deadlock · fix: always lock A before B", 10)}
  `);

  P.rcu = svg(`
    ${box(10, 80, 50, 30, "head", "bx", 10)}
    ${box(140, 30, 80, 40, "v1 (old)", "b1", 10)}${box(140, 120, 80, 40, "v2 (copy)", "b2", 10)}
    <line class="ln" x1="60" y1="95" x2="138" y2="50" marker-end="url(#ah)">
      <animate attributeName="y2" values="50;50;140;140" keyTimes="0;.4;.45;1" dur="8s" repeatCount="indefinite"/></line>
    ${tx(100, 190, "publish = one atomic pointer store", 10)}
    ${[0, 0.5].map((b) => mover("M260 50 L225 50", 1.2, "dot", 4, b)).join("")}
    ${tx(268, 54, "readers", 9, "start")}
    ${during(0.75, 1, 8, `<line class="ln bad-ln" x1="140" y1="30" x2="220" y2="70"/><line class="ln bad-ln" x1="220" y1="30" x2="140" y2="70"/>${tx(280, 100, "grace period", 9)}${tx(280, 112, "→ free v1", 9)}`)}
  `);

  P.gantt = svg(`
    ${tx(10, 30, "FIFO", 11, "start")}${tx(10, 100, "SJF", 11, "start")}
    ${[["A", 0, 100, "b1"], ["B", 100, 10, "b2"], ["C", 110, 10, "b2"]].map(([n, s, d, c]) => `<rect class="${c}" x="${50 + s * 2.2}" y="16" height="24" width="0"><animate attributeName="width" from="0" to="${d * 2.2}" begin="${s * 0.02}s" dur="${d * 0.02}s" fill="freeze"/></rect>${tx(50 + (s + d / 2) * 2.2, 33, n, 10)}`).join("")}
    ${[["B", 0, 10, "b2"], ["C", 10, 10, "b2"], ["A", 20, 100, "b1"]].map(([n, s, d, c]) => `<rect class="${c}" x="${50 + s * 2.2}" y="86" height="24" width="0"><animate attributeName="width" from="0" to="${d * 2.2}" begin="${s * 0.02}s" dur="${d * 0.02}s" fill="freeze"/></rect>${tx(50 + (s + d / 2) * 2.2, 103, n, 10)}`).join("")}
    ${tx(160, 60, "avg turnaround (100+110+120)/3 = 110", 10)}
    ${tx(160, 130, "avg turnaround (10+20+120)/3 = 50", 10)}
    <line class="ln" x1="50" y1="160" x2="314" y2="160"/>${[0, 40, 80, 120].map((t) => tx(50 + t * 2.2, 176, t, 9)).join("")}
  `);

  P.mlfq = svg(`
    ${box(60, 20, 240, 36, "", "b2")}${box(60, 80, 240, 36, "", "b1")}${box(60, 140, 240, 36, "", "bx")}
    ${tx(30, 42, "Q2", 11)}${tx(30, 102, "Q1", 11)}${tx(30, 162, "Q0", 11)}
    ${tx(250, 42, "interactive", 9)}
    <circle class="dot2" cx="200" cy="38" r="8"/>
    <g><circle class="dot" r="9"/><animateMotion dur="9s" repeatCount="indefinite" keyPoints="0;0.33;0.33;0.66;0.66;1" keyTimes="0;0.15;0.3;0.45;0.85;1" calcMode="linear" path="M110 38 L110 98 L110 158 L110 38"/></g>
    ${tx(140, 102, "CPU hog uses allotment ↓", 9, "start")}
    ${during(0.85, 1, 9, tx(180, 162, "⬆ priority boost!", 11))}
  `);

  P.bus = svg(`
    ${box(10, 10, 70, 34, "CPU", "b1")}${box(240, 10, 70, 34, "DRAM", "bx")}
    <line class="ln" x1="80" y1="27" x2="240" y2="27"/>${tx(160, 20, "memory bus", 9)}
    ${box(120, 60, 80, 28, "bridge", "b2", 10)}<line class="ln" x1="160" y1="27" x2="160" y2="60"/>
    <line class="ln" x1="20" y1="118" x2="300" y2="118"/>${tx(160, 112, "peripheral bus (PCIe)", 9)}<line class="ln" x1="160" y1="88" x2="160" y2="118"/>
    ${box(14, 140, 64, 30, "UART", "bx", 10)}${box(92, 140, 64, 30, "disk", "bx", 10)}${box(170, 140, 64, 30, "NIC", "bx", 10)}${box(248, 140, 64, 30, "PLIC", "b2", 10)}
    ${[46, 124, 202, 280].map((x) => `<line class="ln" x1="${x}" y1="118" x2="${x}" y2="140"/>`).join("")}
    ${pa("M46 172 Q160 200 280 172", "ln dash", true)}${tx(160, 196, "IRQ", 9)}
    ${pa("M290 140 Q300 70 82 34", "ln dash", true)}
    ${mover("M46 172 Q160 200 280 172 Q300 70 82 34", 2.5, "dot2", 4)}
    ${mover("M124 140 L124 118 L160 118 L160 27 L240 27", 2, "dot", 4, 0.8)}${tx(100, 128, "DMA", 9)}
  `);

  P.hdd = svg(`
    <g transform="translate(110 100)"><g>
      <circle class="platter" r="82"/><circle class="track" r="62"/><circle class="track" r="42"/><circle class="hub" r="14"/>
      ${Array.from({ length: 12 }, (_, i) => `<line class="sector" x1="0" y1="-16" x2="0" y2="-82" transform="rotate(${i * 30})"/>`).join("")}
      <rect class="hit" x="-6" y="-80" width="12" height="18" rx="2"/>
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="2s" repeatCount="indefinite"/></g></g>
    <g transform="translate(270 170)"><g>
      <line class="arm" x1="0" y1="0" x2="-150" y2="-50"/><circle class="b2" r="8"/><rect class="b2" x="-156" y="-56" width="12" height="12"/>
      <animateTransform attributeName="transform" type="rotate" values="0;8;8;0;0" keyTimes="0;.2;.6;.8;1" dur="5s" repeatCount="indefinite"/></g></g>
    ${tx(240, 30, "seek (arm)", 10, "start")}${tx(240, 44, "+ rotation", 10, "start")}${tx(240, 58, "+ transfer", 10, "start")}
  `);

  P.inode = svg(`
    ${box(10, 10, 90, 180, "", "b1")}${tx(55, 26, "inode", 11)}${tx(55, 196, "12 direct + 1 indirect", 8)}
    ${Array.from({ length: 12 }, (_, i) => `<rect class="bx" x="20" y="${34 + i * 11}" width="70" height="10"/>`).join("")}
    <rect class="b2" x="20" y="168" width="70" height="14"/>${tx(55, 179, "indirect", 9)}
    ${[0, 3, 7, 11].map((i, k) => `${ar(90, 39 + i * 11, 128, 30 + k * 22)}<rect class="data" x="130" y="${22 + k * 22}" width="30" height="16"/>`).join("")}
    ${box(180, 120, 50, 70, "", "b2")}${tx(205, 136, "256", 9)}${tx(205, 148, "ptrs", 9)}
    ${ar(90, 175, 178, 160)}
    ${[0, 1, 2].map((k) => `${ar(230, 150 + k * 14, 262, 120 + k * 24)}<rect class="data" x="264" y="${112 + k * 24}" width="30" height="16"/>`).join("")}
    ${tx(250, 40, "max = 12 + 256", 10)}${tx(250, 54, "= 268 blocks", 10)}
  `);

  P.raid5 = svg(`
    ${[0, 1, 2, 3].map((d) => tx(60 + d * 66, 22, "disk " + d, 10)).join("")}
    ${[0, 1, 2, 3].map((s) => [0, 1, 2, 3].map((d) => {
      const p = d === 3 - s;
      return `<rect class="${p ? "b2" : "bx"}" x="${30 + d * 66}" y="${32 + s * 36}" width="60" height="30" rx="4"/>` + tx(60 + d * 66, 51 + s * 36, p ? "P" + s : "D" + (s * 3 + (d > 3 - s ? d - 1 : d)), 10);
    }).join("")).join("")}
    ${during(0, 0.5, 6, `<rect class="ring" x="30" y="32" width="60" height="30" rx="4"/><rect class="ring" x="228" y="32" width="60" height="30" rx="4"/>`)}
    ${tx(160, 190, "small write = read D+P, write D+P (4 I/Os)", 10)}
  `);

  P.journal = svg(`
    ${tx(10, 22, "log", 10, "start")}
    ${[["TxB", 30], ["I", 80], ["B", 120], ["Db", 160]].map(([s, x], i) => reveal(i, 7, 9, box(x, 30, s === "TxB" ? 46 : 36, 28, s, "b1", 10))).join("")}
    ${reveal(4, 7, 9, `<line class="ln dash" x1="206" y1="24" x2="206" y2="64"/>${tx(206, 76, "barrier", 9)}${box(214, 30, 46, 28, "TxE", "b2", 10)}${tx(237, 20, "commit!", 9)}`)}
    ${tx(10, 112, "home", 10, "start")}
    ${reveal(5, 7, 9, `${box(80, 120, 36, 28, "I", "bx", 10)}${box(140, 120, 36, 28, "B", "bx", 10)}${box(200, 120, 36, 28, "Db", "bx", 10)}${tx(160, 168, "checkpoint", 10)}`)}
    ${reveal(6, 7, 9, tx(160, 190, "free log space", 10))}
  `);

  P.cstates = svg(`
    ${tx(10, 18, "power", 10, "start")}${tx(310, 18, "wake latency", 10, "end")}
    ${[["C0", 100, 0], ["C1", 70, 6], ["C3", 40, 30], ["C6", 12, 100]].map(([n, p, l], i) => `
      ${tx(160, 48 + i * 40, n, 12)}
      <rect class="b1" x="${140 - p * 1.2}" y="${32 + i * 40}" width="${p * 1.2}" height="24" rx="4"/>
      <rect class="b2" x="180" y="${32 + i * 40}" width="${Math.max(2, l * 1.2)}" height="24" rx="4"/>`).join("")}
  `);

  P.dvfs = svg(`
    ${tx(10, 22, "high f, high V  → fast, P ∝ V²f big", 10, "start")}
    <path class="ln wave" d="M10 80 ${Array.from({ length: 15 }, (_, i) => `h10 v-40 h10 v40`).join(" ")}"/>
    ${tx(10, 122, "low f, low V  → slower, much less power", 10, "start")}
    <path class="ln wave2" d="M10 180 ${Array.from({ length: 7 }, () => `h21 v-24 h21 v24`).join(" ")}"/>
  `);

  P.vmlayers = svg(`
    ${box(10, 10, 70, 28, "app", "bx", 10)}${box(90, 10, 60, 28, "app", "bx", 10)}${box(170, 10, 60, 28, "app", "bx", 10)}${box(240, 10, 70, 28, "app", "bx", 10)}
    ${box(10, 50, 140, 36, "guest OS A", "b1")}${box(170, 50, 140, 36, "guest OS B", "b1")}
    ${box(10, 104, 300, 36, "hypervisor (VMM)", "b2")}
    ${box(10, 156, 300, 34, "hardware", "bx")}
    ${mover("M80 86 L80 104 L80 86", 1.6, "dot", 5)}${tx(92, 98, "VM exit / trap", 9, "start")}
  `);

  P.nested = svg(`
    ${tx(10, 16, "guest level ↓ / host walk →", 10, "start")}
    ${["gL2", "gL1", "gL0", "data"].map((r, i) => tx(30, 48 + i * 38, r, 10)).join("")}
    ${["hL2", "hL1", "hL0", "PA"].map((c, j) => tx(90 + j * 60, 26, c, 10)).join("")}
    ${(() => { let out = "", k = 0; const n = 16; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { out += `<rect class="bx" x="${62 + j * 60}" y="${32 + i * 38}" width="56" height="30" rx="4"/>`; if (!(i === 3 && j === 3)) out += reveal(k, n, 10, `<rect class="${j === 3 ? "b2" : "b1"}" x="${62 + j * 60}" y="${32 + i * 38}" width="56" height="30" rx="4"/>${tx(90 + j * 60, 51 + i * 38, ++k, 10)}`); } return out; })()}
    ${reveal(15, 16, 10, tx(270, 194, "= 15 refs (3×3)", 10))}
  `);

  P.matrix = svg(`
    ${["grades", "/bin/ls", "printer"].map((o, j) => tx(130 + j * 70, 24, o, 10)).join("")}
    ${["alice", "bob", "carol"].map((s, i) => tx(40, 56 + i * 40, s, 11)).join("")}
    ${[["rw", "x", "w"], ["r", "x", "–"], ["–", "x", "w"]].map((row, i) => row.map((c, j) => box(100 + j * 70, 36 + i * 40, 60, 30, c, "bx", 11)).join("")).join("")}
    ${during(0, 0.5, 8, `<rect class="ring" x="96" y="32" width="68" height="118" rx="8"/>${tx(160, 180, "ACL = column, stored with the object", 10)}`)}
    ${during(0.5, 1, 8, `<rect class="ring" x="96" y="72" width="208" height="38" rx="8"/>${tx(160, 180, "capability list = row, held by the subject", 10)}`)}
  `);

  P.meltdown = svg(`
    ${tx(160, 18, "time to read probe[i·4096]", 10)}
    ${Array.from({ length: 16 }, (_, i) => {
      const fast = i === 11;
      return `<rect class="${fast ? "b2" : "b1"}" x="${14 + i * 18.5}" y="${fast ? 140 : 50}" width="14" height="${fast ? 20 : 110}" rx="2"/>`;
    }).join("")}
    <line class="ln" x1="10" y1="160" x2="310" y2="160"/>
    ${tx(14 + 11 * 18.5 + 7, 176, "i=11", 9)}
    ${tx(160, 194, "cache hit ⇒ secret byte = 11", 11)}
  `);

  P.monomicro = svg(`
    ${tx(80, 16, "monolithic", 11)}${tx(240, 16, "microkernel", 11)}
    ${box(40, 24, 80, 26, "app", "bx", 10)}${box(10, 70, 140, 110, "", "b1")}${tx(80, 88, "kernel", 10)}
    ${box(24, 98, 112, 20, "FS", "bx", 9)}${box(24, 124, 112, 20, "bcache", "bx", 9)}${box(24, 150, 112, 20, "driver", "bx", 9)}
    ${mover("M80 37 L80 108 L80 134 L80 160 L80 37", 2.4, "dot", 4)}
    ${box(170, 24, 44, 26, "app", "bx", 9)}${box(220, 24, 44, 26, "FS", "b1", 9)}${box(270, 24, 44, 26, "drv", "b1", 9)}
    <line class="ln dash" x1="165" y1="62" x2="318" y2="62"/>${box(190, 150, 110, 30, "μkernel IPC", "b2", 10)}
    ${mover("M192 37 L245 165 L242 37 L245 165 L292 37 L245 165 L242 37 L245 165 L192 37", 4.8, "dot2", 4)}
    ${tx(80, 196, "1 trap", 10)}${tx(245, 196, "many IPC hops", 10)}
  `);

  P.paged = svg(`
    ${tx(10, 18, "contiguous: reserve max length per request", 10, "start")}
    <rect class="b1" x="10" y="26" width="90" height="26"/><rect class="waste" x="100" y="26" width="120" height="26"/>
    <rect class="b2" x="220" y="26" width="50" height="26"/><rect class="waste" x="270" y="26" width="40" height="26"/>
    ${tx(10, 92, "paged: fixed blocks + block table", 10, "start")}
    ${Array.from({ length: 12 }, (_, i) => `<rect class="${[0, 3, 4, 8].includes(i) ? "b1" : [1, 6, 9].includes(i) ? "b2" : "free"}" x="${10 + i * 25}" y="104" width="22" height="22" rx="3"/>`).join("")}
    ${tx(160, 150, "waste only in each request's last block", 10)}
    ${tx(160, 166, "blocks shareable (copy-on-write)", 10)}
  `);

  // ---------- topic cover art (faint line art behind reels & on tiles) ----------
  const cv = (body) => `<svg class="cover" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  const COVERS = {
    kernel: cv(`<path d="M100 20 L160 45 V100 C160 140 130 168 100 180 C70 168 40 140 40 100 V45 Z"/><circle cx="100" cy="95" r="22"/><path d="M100 117 V145"/>`),
    procs: cv(`<rect x="40" y="40" width="40" height="120" rx="8"/><rect x="120" y="40" width="40" height="120" rx="8"/><path d="M60 50 C 70 80 50 110 60 150 M140 50 C150 80 130 110 140 150"/><path d="M80 100 H120"/>`),
    syscalls: cv(`<rect x="55" y="25" width="90" height="150" rx="14"/><circle cx="100" cy="155" r="7"/><path d="M75 60 H125 M75 80 H125 M75 100 H110"/>`),
    vm: cv(`<path d="M30 50 L80 30 L120 50 L170 30 V150 L120 170 L80 150 L30 170 Z M80 30 V150 M120 50 V170"/>`),
    sync: cv(`<rect x="50" y="90" width="100" height="80" rx="10"/><path d="M70 90 V65 A30 30 0 0 1 130 65 V90"/><circle cx="100" cy="125" r="9"/>`),
    sched: cv(`<circle cx="100" cy="100" r="70"/><path d="M100 50 V100 L135 120"/>`),
    devio: cv(`<rect x="60" y="60" width="80" height="80" rx="6"/>${[70, 90, 110, 130].map((v) => `<path d="M${v} 60 V40 M${v} 140 V160 M60 ${v} H40 M140 ${v} H160"/>`).join("")}`),
    fs: cv(`<circle cx="100" cy="100" r="70"/><circle cx="100" cy="100" r="45"/><circle cx="100" cy="100" r="10"/><path d="M150 160 L110 105"/>`),
    power: cv(`<rect x="45" y="65" width="100" height="70" rx="10"/><rect x="145" y="88" width="12" height="24" rx="3"/><path d="M95 75 L80 102 H100 L88 126"/>`),
    virt: cv(`<rect x="30" y="30" width="140" height="140" rx="12"/><rect x="55" y="55" width="90" height="90" rx="10"/><rect x="80" y="80" width="40" height="40" rx="8"/>`),
    security: cv(`<circle cx="75" cy="100" r="30"/><circle cx="75" cy="100" r="10"/><path d="M105 100 H170 M150 100 V120 M165 100 V115"/>`),
    arch: cv(`<path d="M30 60 L100 25 L170 60 Z M40 170 H160 M55 70 V160 M85 70 V160 M115 70 V160 M145 70 V160"/>`),
    labs: cv(`<path d="M80 30 H120 M88 30 V80 L50 160 H150 L112 80 V30"/><path d="M65 130 H135"/>`),
    exam: cv(`<rect x="50" y="30" width="100" height="140" rx="8"/><path d="M70 60 H130 M70 85 H130 M70 110 H110"/><path d="M120 150 L165 105 L175 115 L130 160 Z"/>`),
    gpu: cv(`<rect x="30" y="50" width="140" height="100" rx="8"/>${[0, 1, 2, 3].map((i) => [0, 1].map((j) => `<rect x="${45 + i * 30}" y="${65 + j * 38}" width="20" height="28" rx="3"/>`).join("")).join("")}`),
  };

  window.PICS = P;
  window.COVERS = COVERS;

  // ---------- insert picture frames into reels ----------
  const REEL_PICS = {
    "hw-primitives": [[1, "modes", "Two worlds, one door", "Traps go down to S-mode at stvec; sret comes back up."]],
    "xv6-user-trap-path": [[1, "trapflow", "The trap loop, animated", "Follow the dot: one full round trip of a syscall."]],
    "state-machine": [[1, "states", "Watch a process live its life", "READY → RUNNING → BLOCKED → READY …"]],
    "fork": [[2, "forktree", "fork(); fork(); → 4 processes", "Each fork doubles every existing process."]],
    "file-descriptors": [[1, "fdtable", "fd → struct file → object", "After fork, both fd tables point at the same struct files."]],
    "pipe": [[1, "pipe", "Bytes flowing through a pipe", ""]],
    "alloc-fragmentation": [[1, "frag", "Fragmentation, visualized", ""]],
    "multilevel-pt": [[3, "pagewalk", "A Sv39 page walk", "Each VPN chunk indexes one level."]],
    "tlb": [[2, "tlb", "Hit vs miss", "Fast dot = TLB hit. Slow dot = miss + walk."]],
    "vm-tricks": [[4, "cow", "Copy-on-write in action", ""]],
    "data-race": [[2, "race", "The lost update, step by step", ""]],
    "multicore-locks": [[2, "pingpong", "Cache-line ping-pong", ""]],
    "mcs-lock": [[1, "mcs", "MCS queue", ""]],
    "deadlock": [[1, "deadlock", "The deadly cycle", ""]],
    "rcu": [[3, "rcu", "Publish, then wait", "Readers keep using v1 until the grace period ends."]],
    "sched-metrics": [[2, "gantt", "FIFO vs SJF timelines", ""]],
    "mlfq": [[1, "mlfq", "A CPU hog sinking", "…until the periodic boost lifts everyone up."]],
    "device-big-picture": [[1, "bus", "Buses, IRQs and DMA", "Pink dot: interrupt via PLIC. White dot: DMA into DRAM."]],
    "hdd": [[1, "hdd", "Seek, rotate, transfer", ""]],
    "ffs-index": [[1, "inode", "xv6's inode index", ""]],
    "raid": [[2, "raid5", "RAID-5: rotated parity", "Parity moves to a different disk each stripe."]],
    "journaling": [[1, "journal", "Journal write order", ""]],
    "idle-states": [[1, "cstates", "Deeper = less power, slower wake", ""]],
    "dvfs": [[1, "dvfs", "Frequency & voltage", ""]],
    "vm-abstraction": [[1, "vmlayers", "The stack", ""]],
    "nested-paging": [[2, "nested", "The 2-D page walk", "Every guest PT access is itself translated by the host."]],
    "authorization": [[2, "matrix", "Columns vs rows", ""]],
    "meltdown": [[2, "meltdown", "Reading the secret from the cache", ""]],
    "read-across-archs": [[0, "monomicro", "Same read(), different trips", ""]],
    "gpu-fun": [[3, "paged", "PagedAttention = paging for KV cache", ""]],
    "lab-cow": [[1, "cow", "What your page-fault handler does", ""]],
  };
  for (const r of window.REELS) {
    // keep quiz-history keys stable even though frames get inserted
    r.frames.forEach((f, k) => { if (!f.key) f.key = `${r.id}#${k}`; });
    const adds = REEL_PICS[r.id];
    if (!adds) continue;
    adds.slice().sort((a, b) => b[0] - a[0]).forEach(([at, pic, head, caption]) => {
      r.frames.splice(at, 0, { type: "pic", pic, head, caption });
    });
  }
})();
