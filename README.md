# KernelReels

Short-form, swipeable OS study reels covering the final-exam review list: kernel/traps, processes & threads, the syscall API, virtual memory, synchronization, scheduling, device I/O, file systems, power, VMs, security, OS architectures, and the labs.

Plain HTML/CSS/JS with no build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Using it
- **Reels**: swipe or scroll for the next reel. Tap the right side of a reel for the next slide and the left side for the previous one. Hold to pause, double-tap to like.
- **Keyboard**: ↑/↓ change reel, ←/→ change slide, Space pauses, `L` likes, `S` saves, `C` opens the deep dive, and `1`–`4` answer a quiz.
- **💬 Deep dive**: the pinned exam tip, the full transcript of the reel, and your own notes.
- **Explore**: search every reel, or browse them by topic.
- **Quiz**: every "Exam check" question in one place, with Random, Unanswered and Review-missed modes.
- **Profile**: watched progress for each topic, plus your saved and liked reels.

Progress, likes, saves, notes and quiz history are kept in `localStorage`.

## Adding content
Reels live in `js/data/<topic>.js`. Each reel is a list of frames built with these helpers:
`T(head, body)`, `L(head, items)`, `C(head, code, caption)` and `Q(question, options, answerIndex, why)`.
In text, `**bold**`, `` `code` `` and `==highlight==` are supported.

The lab reels describe the standard xv6-style versions of the labs. Check them against your own handouts.
