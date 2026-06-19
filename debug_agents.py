from agents.constraint_parser import parse_constraints
from agents.task_analyzer import analyze_tasks
from agents.scheduler import build_schedule
from agents.band_call import call_llm
import json, importlib, agents.scheduler as _s

avail = {
    'Monday':    [{'start':'09:00','end':'17:00','label':'college'},{'start':'18:00','end':'19:00','label':'gym'},{'start':'23:00','end':'24:00','label':'sleep'}],
    'Tuesday':   [{'start':'00:00','end':'07:00','label':'sleep'},{'start':'09:00','end':'17:00','label':'college'},{'start':'23:00','end':'24:00','label':'sleep'}],
    'Wednesday': [{'start':'00:00','end':'07:00','label':'sleep'},{'start':'09:00','end':'17:00','label':'college'},{'start':'18:00','end':'19:00','label':'gym'},{'start':'23:00','end':'24:00','label':'sleep'}],
    'Thursday':  [{'start':'00:00','end':'07:00','label':'sleep'},{'start':'09:00','end':'17:00','label':'college'},{'start':'23:00','end':'24:00','label':'sleep'}],
    'Friday':    [{'start':'00:00','end':'07:00','label':'sleep'},{'start':'09:00','end':'17:00','label':'college'},{'start':'18:00','end':'19:00','label':'gym'},{'start':'23:00','end':'24:00','label':'sleep'}],
    'Saturday':  [{'start':'00:00','end':'07:00','label':'sleep'},{'start':'23:00','end':'24:00','label':'sleep'}],
    'Sunday':    [{'start':'00:00','end':'07:00','label':'sleep'},{'start':'23:00','end':'24:00','label':'sleep'}],
}
profile = {'age': '20', 'gender': 'male'}
tasks = [
    {'name': 'Antigravity certification course', 'effort': 'high', 'type': 'coding'},
    {'name': 'Anthropic assignment', 'effort': 'high', 'type': 'coding'},
]

SEP = "=" * 60

print(SEP)
print("AGENT 1 (constraint_parser) — RAW RESPONSE:")
print(SEP)
ftm = parse_constraints(avail, profile)
print(ftm)

print()
print(SEP)
print("AGENT 2 (task_analyzer) — RAW RESPONSE:")
print(SEP)
tm = analyze_tasks(tasks)
print(tm)

print()
print(SEP)
print("AGENT 3 (scheduler) — FULL PROMPT SENT TO LLM:")
print(SEP)
sched_prompt = f"""You are a weekly scheduler. You have two inputs:

FREE-TIME MAP:
{ftm}

TASK METADATA:
{tm}

Place every task into a specific day and time slot from the free-time map, matching task energy/time requirements to window energy/time. If a window is too small, split the task across sessions.

Respond with ONLY valid JSON (no markdown, no commentary) in this exact shape:
{{
  "days": [
    {{
      "day": "Monday",
      "blocks": [
        {{"task": "Task name", "start": "08:00", "end": "09:30", "reason": "one sentence why"}}
      ]
    }}
  ],
  "summary": "2-3 sentence overview of the week."
}}

All 7 days (Mon-Sun) must appear. Times are 24h HH:MM strings."""
print(sched_prompt)

print()
print(SEP)
print("AGENT 3 (scheduler) — RAW LLM RESPONSE (before JSON parse):")
print(SEP)
raw_sched = call_llm(sched_prompt, system="You are a weekly scheduler. Respond with valid JSON only.", max_tokens=2000)
print(raw_sched)

print()
print(SEP)
print("PARSED SCHEDULE — with session labels:")
print(SEP)
sched = build_schedule(ftm, tm)
for d in sched['days']:
    blocks = d.get('blocks', [])
    if blocks:
        for b in blocks:
            label = f"  [{b['session_label']}]" if b.get('session_label') else ""
            print(f"  {d['day']:12s}  {b['start']}–{b['end']}  {b['task']}{label}")
    else:
        print(f"  {d['day']:12s}  free")
print()
if sched.get('unschedulable'):
    print("UNSCHEDULABLE:", sched['unschedulable'])
print("SUMMARY:", sched.get('summary', ''))
