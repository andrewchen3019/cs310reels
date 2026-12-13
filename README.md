# KernelReels

Short-form, swipeable OS study reels covering the final-exam review list: kernel/traps, processes & threads, the syscall API, virtual memory, synchronization, scheduling, device I/O, file systems, power, VMs, security, OS architectures, and the labs. Content follows the CPS 310 lecture slides, and every reel is tagged with the lecture(s) it comes from.

Plain HTML/CSS/JS with no build step. Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

## Using it
- **Reels**: swipe or scroll for the next reel. Tap the right side of a reel for the next slide and the left side for the previous one. Hold to pause, double-tap to like.
- **Keyboard**: ↑/↓ change reel, ←/→ change slide, Space pauses, `L` likes, `M` toggles music, `N` toggles narration, `S` saves, `C` opens the deep dive, and `1`–`4` answer a quiz.
- **💬 Deep dive**: the pinned exam tip, the full transcript of the reel, and your own notes.
- **Explore**: search every reel, or browse them by topic.
- **Quiz**: every "Exam check" question in one place, with Random, Unanswered and Review-missed modes.
- **📚 Lecture tags**: each reel shows which lecture deck it comes from, and Explore tiles show `L<n>`. Search "lecture 15" or "L15" to find a lecture's reels.
- **Profile**: watched progress for each topic, plus your saved and liked reels.
- **Pictures**: 31 reels include an animated diagram, such as the trap loop, a page walk, copy-on-write, RAID-5 parity or the MLFQ demotion. Tiles marked 🖼 have one.
- **Sound**: 🔇/🔊 in the top bar (or `M`, or tap the ♪ line on a reel) plays a generated lofi beat. Each topic has its own key and tempo, and likes, saves and quiz answers get sound effects. 🗣 (or `N`) turns on narration: the slides are read aloud, and each slide waits for the voice to finish. All audio is generated in the browser, so there are no audio files.

Progress, likes, saves, notes and quiz history are kept in `localStorage`.

## Adding content
Reels live in `js/data/<topic>.js`. Each reel is a list of frames built with these helpers:
`T(head, body)`, `L(head, items)`, `C(head, code, caption)` and `Q(question, options, answerIndex, why)`.
Pictures are animated SVGs in `js/pictures.js`. `REEL_PICS` at the bottom of that file decides which reel gets which picture and where.
In text, `**bold**`, `` `code` `` and `==highlight==` are supported.

`js/data/lectures.js` maps each reel to its lecture(s) and holds the reels written directly from the slides. New reels there use `after: "<reel id>"` to sit next to a related reel. Extra frames for an existing reel are appended to the end, so the quiz history keys (`<reel id>#<frame index>`) don't change.

The slides give details for Labs Alarm, Memory and CoW. They don't give the Sync and Scheduling lab specs, so those reels are marked as general reasoning.
