from agents.band_call import call_llm


def analyze_tasks(tasks: list) -> str:
    lines = ["Task list (one-time tasks to complete and clear — NOT recurring habits, listed in priority order):"]
    for t in tasks:
        estimated = t.get('estimatedTime', '')
        priority  = t.get('priority', '')
        est_str   = f" | estimated: {estimated}" if estimated else ""
        pri_str   = f" | priority: {priority}" if priority else ""
        lines.append(f"- {t['name']} | type: {t.get('type', 'work')}{est_str}{pri_str}")

    prompt = "\n".join(lines) + """

You are a task scheduling analyst. For each task, output EXACTLY this structure (no extra prose):

Task: <name>
category: <work|study|creative|reading|personal|fixed>
total_hours: <number>
session_length: <number>
num_sessions: <number>
energy_window: <morning|afternoon|evening|anytime>
priority: <number>

Category definitions and their cognitive profiles:
- work        → highest focus needed; demanding, goal-oriented. Best in morning peak (8–11).
- study       → needs alertness and memory retention. Best mid-morning (9–11) or early evening (19–21).
- creative    → relaxed, associative thinking. Best mid-morning or just after meals (13–15).
- reading     → calmer, lighter focus. Best in evenings (19–22) or post-meal lulls.
- personal    → low intensity, life admin, errands. Fits low-energy / wind-down windows (18–22).
- fixed       → locked time, never moved by the scheduler.

Infer category from the task name if the user's type field is generic. Use the user's type field as a strong hint.

Session length and energy window defaults per category:
- work:     session_length=2,   energy_window=morning
- study:    session_length=1.5, energy_window=morning
- creative: session_length=1.5, energy_window=afternoon
- reading:  session_length=1,   energy_window=evening
- personal: session_length=1,   energy_window=evening
- fixed:    session_length=use estimated time, energy_window=anytime

Rules:
- These are one-time tasks. num_sessions is the TOTAL times this task appears in the whole week — not per day.
- Default num_sessions=1 for almost everything. Only use >1 if total_hours > session_length. MAX 3 sessions ever.
- If estimatedTime is given (e.g. "30m", "1h", "2h", "1.5h", "5h+"), use it as total_hours (30m=0.5, 5h+=5).
- Never output num_sessions > 3.
- PRIORITY ORDER: Tasks with lower priority numbers are more important. The scheduler will place them first.

End with: Task metadata ready."""

    return call_llm(prompt, system="You are a task scheduling analyst. Follow the output format exactly.", agent_slot=1)
