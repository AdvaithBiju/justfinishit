import re
from datetime import datetime

DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


# ── UNCHANGED POST-PROCESSING HELPERS ─────────────────────────────────────────

def _label_sessions(schedule: dict) -> dict:
    """Post-processing: group blocks by task, sort, assign 'Part N of M' labels."""
    all_blocks = []
    for day_entry in schedule.get("days", []):
        for block in day_entry.get("blocks", []):
            all_blocks.append((day_entry["day"], block))

    task_counts: dict[str, int] = {}
    for _, block in all_blocks:
        task = block.get("task", "")
        if task:
            task_counts[task] = task_counts.get(task, 0) + 1

    task_blocks: dict[str, list] = {}
    for day, block in all_blocks:
        task = block.get("task", "")
        if task:
            task_blocks.setdefault(task, []).append((day, block))

    for task, entries in task_blocks.items():
        entries.sort(key=lambda x: (DAY_ORDER.index(x[0]) if x[0] in DAY_ORDER else 99, x[1].get("start", "")))
        total = task_counts[task]
        for i, (_, block) in enumerate(entries, 1):
            if total > 1:
                block["session_label"] = f"Part {i} of {total}"
            else:
                block.pop("session_label", None)

    return schedule


def _t2m(t: str) -> int:
    """Parse HH:MM, stripping any extra text the LLM may have leaked into the field."""
    match = re.match(r'(\d{1,2}):(\d{2})', str(t).strip())
    if not match:
        return 0
    return int(match.group(1)) * 60 + int(match.group(2))

def _m2t(m: int) -> str:
    return f"{m // 60:02d}:{m % 60:02d}"

def _inject_breaks(schedule: dict) -> dict:
    """Split blocks ≥90 min into two segments with a break block in between."""
    for day_entry in schedule.get("days", []):
        new_blocks = []
        for block in day_entry.get("blocks", []):
            start = _t2m(block.get("start", "00:00"))
            end   = _t2m(block.get("end",   "00:00"))
            dur   = end - start
            if dur >= 120:
                brk_after, brk_dur = 60, 15
            elif dur >= 90:
                brk_after, brk_dur = 50, 10
            else:
                new_blocks.append(block)
                continue
            gid = f"{block['task']}-{day_entry['day']}-{start}".replace(" ", "_")
            seg1_end   = start + brk_after
            brk_start  = seg1_end
            brk_end    = brk_start + brk_dur
            seg2_start = brk_end
            seg1 = dict(block, end=_m2t(seg1_end), break_group_id=gid)
            brk  = {
                "task": "Break", "start": _m2t(brk_start), "end": _m2t(brk_end),
                "is_break": True, "break_id": gid + "-brk",
                "linked_task": block["task"], "break_group_id": gid,
                "reason": "Suggested break — tap ✕ to remove and merge segments.",
            }
            # seg2 keeps session_label — it is a continuation of the same session
            seg2 = dict(block, start=_m2t(seg2_start), break_group_id=gid)
            new_blocks.extend([seg1, brk, seg2])
        day_entry["blocks"] = new_blocks
    return schedule


def _strip_commitment_overlaps(schedule: dict, availability: dict) -> dict:
    """Hard-remove any scheduled block that overlaps a fixed commitment."""
    for day_entry in schedule.get("days", []):
        day = day_entry["day"]
        commitments = availability.get(day, [])
        if not commitments:
            continue
        kept = []
        for block in day_entry.get("blocks", []):
            b_start = _t2m(block.get("start", "00:00"))
            b_end   = _t2m(block.get("end",   "00:00"))
            overlaps = any(
                b_start < _t2m(c.get("end", "00:00")) and b_end > _t2m(c.get("start", "00:00"))
                for c in commitments
            )
            if not overlaps:
                kept.append(block)
        day_entry["blocks"] = kept
    return schedule


def _fix_consecutive_breaks(schedule: dict) -> dict:
    """Remove break blocks that appear within 90 minutes of a previous break."""
    for day_entry in schedule.get("days", []):
        blocks = sorted(day_entry.get("blocks", []), key=lambda b: _t2m(b.get("start", "00:00")))
        kept = []
        last_break_end = -999
        for block in blocks:
            if block.get("is_break"):
                start = _t2m(block.get("start", "00:00"))
                if start - last_break_end < 90:
                    continue
                last_break_end = _t2m(block.get("end", "00:00"))
            kept.append(block)
        day_entry["blocks"] = kept
    return schedule


def _drop_past_blocks(schedule: dict, now_dt: datetime) -> dict:
    """Drop blocks on past days entirely; drop today's blocks that have already started."""
    today_name = now_dt.strftime("%A")
    today_idx  = DAY_ORDER.index(today_name) if today_name in DAY_ORDER else -1
    now_mins   = now_dt.hour * 60 + now_dt.minute
    for day_entry in schedule.get("days", []):
        day     = day_entry["day"]
        day_idx = DAY_ORDER.index(day) if day in DAY_ORDER else 7
        if day_idx < today_idx:
            day_entry["blocks"] = []
        elif day_idx == today_idx:
            day_entry["blocks"] = [
                b for b in day_entry.get("blocks", [])
                if _t2m(b.get("start", "00:00")) >= now_mins
            ]
    return schedule


# ── GREEDY PLACER HELPERS ──────────────────────────────────────────────────────

_CHRON_SHIFTS = {"early": -90, "neutral": 0, "late": 120}

_ENERGY_SCORES: dict[tuple[str, str], int] = {
    ("work",     "morning"):    20,
    ("work",     "post_lunch"): -10,
    ("work",     "afternoon"):  5,
    ("study",    "morning"):    20,
    ("study",    "afternoon"):  10,
    ("study",    "evening"):    10,
    ("creative", "post_lunch"): 20,
    ("creative", "morning"):    5,
    ("creative", "afternoon"):  10,
    ("reading",  "evening"):    20,
    ("reading",  "post_lunch"): 10,
    ("reading",  "afternoon"):  5,
    ("personal", "evening"):    20,
    ("personal", "afternoon"):  10,
    ("personal", "post_lunch"): 5,
}

_REASONS: dict[tuple[str, str], str] = {
    ("work",     "morning"):    "Put this at {time} — your mind's freshest in the morning, so it's the best time to tackle focused work.",
    ("work",     "afternoon"):  "Set for {time} — a solid block while you still have steady afternoon focus.",
    ("work",     "post_lunch"): "Slotted at {time} — not ideal for deep work, but the best window available.",
    ("work",     "evening"):    "Placed at {time} — evening's quieter and lets you chip away at this without interruptions.",
    ("study",    "morning"):    "Scheduled at {time} while you're still sharp and alert — ideal for absorbing new material.",
    ("study",    "afternoon"):  "Set for {time} — steady afternoon focus works well for studying.",
    ("study",    "evening"):    "Placed at {time} — a calm evening block for consolidating what you've learned.",
    ("creative", "post_lunch"): "Slotted for {time}, just after lunch when your brain's relaxed and ideas flow more freely.",
    ("creative", "morning"):    "Set at {time} — morning clarity works well for creative thinking too.",
    ("creative", "afternoon"):  "Placed at {time} — a relaxed afternoon stretch is good for creative work.",
    ("reading",  "evening"):    "Saved this for {time} — reading sits well in the evening when you're winding down.",
    ("reading",  "post_lunch"): "Placed at {time} — a post-lunch lull is a natural time to read.",
    ("reading",  "afternoon"):  "Set for {time} — a quiet afternoon block is a good time to read.",
    ("personal", "evening"):    "Placed at {time} in your wind-down time — light personal stuff doesn't need peak energy.",
    ("personal", "afternoon"):  "Set for {time} — personal tasks fit well in the afternoon lull.",
}
_REASON_FALLBACK = "Scheduled at {time} — this was the best available window given your commitments."

_BUFFER_MINS = 10
_SLOT_STEP   = 15


def _bucket(start_min: int, shift: int) -> str:
    t = start_min - shift
    if 480 <= t < 660:
        return "morning"
    if 780 <= t < 900:
        return "post_lunch"
    if 900 <= t < 1080:
        return "afternoon"
    if 1140 <= t < 1320:
        return "evening"
    return "other"


def _fmt_time(total_min: int) -> str:
    h   = (total_min // 60) % 24
    m   = total_min % 60
    h12 = h % 12 or 12
    ampm = "AM" if h < 12 else "PM"
    return f"{h12}:{m:02d} {ampm}" if m else f"{h12} {ampm}"


def _reason_str(task: dict, start_min: int, chronotype: str) -> str:
    if task["category"] == "fixed":
        return "This one's locked to the time you set — fixed, no flexibility."
    shift    = _CHRON_SHIFTS.get(chronotype, 0)
    bucket   = _bucket(start_min, shift)
    template = _REASONS.get((task["category"], bucket), _REASON_FALLBACK)
    return template.format(time=_fmt_time(start_min))


def _score_slot(task: dict, day_idx: int, start_min: int,
                now_day_idx: int, chronotype: str, max_priority: int) -> float:
    shift           = _CHRON_SHIFTS.get(chronotype, 0)
    bucket          = _bucket(start_min, shift)
    priority_term   = (max_priority - task["priority"] + 1) * 100
    energy_fit_term = _ENERGY_SCORES.get((task["category"], bucket), 0)
    packing_penalty = (day_idx - now_day_idx) * 5 + (start_min / 1440) * 0.5
    return priority_term + energy_fit_term - packing_penalty


def _parse_task_metadata(text: str) -> list[dict]:
    tasks = []
    for block in re.split(r'(?=^Task:)', text, flags=re.MULTILINE):
        m = re.match(r'Task:\s*(.+)', block.strip())
        if not m:
            continue
        name   = m.group(1).strip()
        fields = dict(re.findall(r'^(\w+):\s*(.+)$', block, re.MULTILINE))
        try:
            tasks.append({
                "name":           name,
                "category":       fields.get("category", "personal").strip().lower(),
                "total_hours":    float(fields.get("total_hours", 1)),
                "session_length": float(fields.get("session_length", 1)),
                "num_sessions":   min(int(float(fields.get("num_sessions", 1))), 3),
                "energy_window":  fields.get("energy_window", "anytime").strip().lower(),
                "priority":       int(float(fields.get("priority", 5))),
            })
        except (ValueError, KeyError):
            continue
    return tasks


def _compute_free_windows(availability: dict) -> dict[str, list[tuple[int, int]]]:
    result: dict[str, list[tuple[int, int]]] = {}
    for day in DAY_ORDER:
        blocks        = availability.get(day, [])
        day_start_min = 420   # 07:00 default
        day_end_min   = 1380  # 23:00 default

        busy: list[tuple[int, int]] = []
        for b in blocks:
            s     = _t2m(b.get("start", "00:00"))
            e     = _t2m(b.get("end",   "00:00"))
            label = b.get("label", "").lower()

            if label == "sleep":
                if e < s:
                    # wraps midnight: e.g. 23:00→07:00
                    day_end_min   = min(day_end_min,   s)
                    day_start_min = max(day_start_min, e)
                    busy.append((s, 1440))
                    busy.append((0, e))
                elif e < 720:
                    # ends before noon → wake time
                    day_start_min = max(day_start_min, e)
                    busy.append((0, e))
                else:
                    # starts after noon → bedtime
                    day_end_min = min(day_end_min, s)
                    busy.append((s, 1440))
            else:
                if e < s:
                    busy.append((s, 1440))
                    busy.append((0, e))
                else:
                    busy.append((s, e))

        # Sort and merge busy segments
        busy.sort()
        merged: list[list[int]] = []
        for s, e in busy:
            if merged and s < merged[-1][1]:
                merged[-1][1] = max(merged[-1][1], e)
            else:
                merged.append([s, e])

        # Invert within [day_start_min, day_end_min]
        free: list[tuple[int, int]] = []
        cursor = day_start_min
        for s, e in merged:
            if s > cursor:
                free.append((cursor, s))
            cursor = max(cursor, e)
        if cursor < day_end_min:
            free.append((cursor, day_end_min))

        result[day] = free
    return result


def _greedy_place(
    tasks: list[dict],
    free_windows: dict[str, list[tuple[int, int]]],
    availability: dict,
    now_dt: datetime | None,
    chronotype: str,
    date_locked_map: dict[str, str],
) -> dict:
    today_name  = now_dt.strftime("%A") if now_dt else "Monday"
    now_day_idx = DAY_ORDER.index(today_name) if today_name in DAY_ORDER else 0
    now_mins    = (now_dt.hour * 60 + now_dt.minute) if now_dt else 0
    tasks = [t for t in tasks if t.get("category") != "fixed"]
    max_priority = max((t["priority"] for t in tasks), default=1)

    # Pre-build busy minute-pairs per day from availability
    busy_segs: dict[str, list[tuple[int, int]]] = {d: [] for d in DAY_ORDER}
    for day in DAY_ORDER:
        for b in availability.get(day, []):
            s = _t2m(b.get("start", "00:00"))
            e = _t2m(b.get("end",   "00:00"))
            if e < s:
                busy_segs[day].append((s, 1440))
                busy_segs[day].append((0, e))
            else:
                busy_segs[day].append((s, e))

    placed:              dict[str, list[tuple[int, int]]] = {d: [] for d in DAY_ORDER}
    schedule_blocks:     dict[str, list]                  = {d: [] for d in DAY_ORDER}
    unschedulable:       list[dict]                       = []
    _unschedulable_seen: set[str]                         = set()

    # Expand sessions in priority order (lower number = first)
    sessions: list[dict] = []
    for task in sorted(tasks, key=lambda t: t["priority"]):
        dur_mins = max(15, round(task["session_length"] * 60))
        for i in range(task["num_sessions"]):
            sessions.append({"task": task, "dur_mins": dur_mins, "session_idx": i})

    for session in sessions:
        task   = session["task"]
        dur    = session["dur_mins"]
        locked = date_locked_map.get(task["name"].lower())

        best_score: float | None = None
        best: tuple | None = None  # (day_idx, start_min, day_name)

        for day_idx, day in enumerate(DAY_ORDER):
            if day_idx < now_day_idx:
                continue
            if locked and day != locked:
                continue

            for w_start, w_end in free_windows.get(day, []):
                # Start no earlier than now (for today), rounded up to slot grid
                cand_start = w_start
                if day_idx == now_day_idx:
                    cand_start = max(cand_start, now_mins)
                rem = cand_start % _SLOT_STEP
                if rem:
                    cand_start += _SLOT_STEP - rem

                for start in range(cand_start, w_end - dur + 1, _SLOT_STEP):
                    end = start + dur

                    # Hard constraint: no overlap with any busy/commitment block
                    if any(start < be and end > bs for bs, be in busy_segs[day]):
                        continue

                    # Soft constraint: respect 10-min buffer around already-placed blocks
                    if any(
                        start < pe + _BUFFER_MINS and end > ps - _BUFFER_MINS
                        for ps, pe in placed[day]
                    ):
                        continue

                    s = _score_slot(task, day_idx, start, now_day_idx, chronotype, max_priority)
                    # Higher score wins; tie-break on earlier (day_idx, start_min)
                    if best_score is None or s > best_score or (
                        s == best_score and best is not None and (day_idx, start) < (best[0], best[1])
                    ):
                        best_score = s
                        best = (day_idx, start, day)

        if best is not None:
            _, start_min, day = best
            end_min = start_min + dur
            schedule_blocks[day].append({
                "task":   task["name"],
                "start":  _m2t(start_min),
                "end":    _m2t(end_min),
                "reason": _reason_str(task, start_min, chronotype),
            })
            placed[day].append((start_min, end_min))
        else:
            # Decide why it failed
            has_long_enough_window = any(
                w_end - w_start >= dur
                for di, d in enumerate(DAY_ORDER)
                if di >= now_day_idx and (not locked or d == locked)
                for w_start, w_end in free_windows.get(d, [])
            )
            reason = (
                "no free window long enough to fit this session"
                if has_long_enough_window
                else "all available windows are blocked by fixed commitments"
            )
            if task["name"] not in _unschedulable_seen:
                unschedulable.append({"task": task["name"], "reason": reason})
                _unschedulable_seen.add(task["name"])

    # Build summary from placement results
    total_placed   = sum(len(v) for v in schedule_blocks.values())
    days_with_work = sum(1 for v in schedule_blocks.values() if v)
    top_task       = tasks[0]["name"] if tasks else "Your tasks"
    summary = (
        f"{total_placed} session{'s' if total_placed != 1 else ''} placed across "
        f"{days_with_work} day{'s' if days_with_work != 1 else ''}. "
        f"{top_task} is scheduled first to make the most of your peak hours."
    )
    if unschedulable:
        n = len(unschedulable)
        summary += f" {n} task{'s' if n != 1 else ''} could not be placed — check the unschedulable list."

    return {
        "days":          [{"day": d, "blocks": schedule_blocks[d]} for d in DAY_ORDER],
        "unschedulable": unschedulable,
        "summary":       summary,
    }


# ── PUBLIC ENTRY POINT ─────────────────────────────────────────────────────────

def build_schedule(
    free_time_map: str,
    task_metadata: str,
    now_dt: datetime | None = None,
    availability: dict | None = None,
    chronotype: str = "neutral",
    date_locked_tasks: list | None = None,
) -> dict:
    tasks = _parse_task_metadata(task_metadata)
    free_windows = _compute_free_windows(availability or {})
    date_locked_map = {
        t["name"].lower(): t.get("dayName")
        for t in (date_locked_tasks or [])
        if t.get("dayName")
    }

    schedule = _greedy_place(
        tasks, free_windows, availability or {}, now_dt, chronotype, date_locked_map
    )

    if now_dt is not None:
        _drop_past_blocks(schedule, now_dt)

    if availability:
        _strip_commitment_overlaps(schedule, availability)

    _label_sessions(schedule)
    _inject_breaks(schedule)
    _fix_consecutive_breaks(schedule)
    return schedule
