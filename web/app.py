import sys
import os
import json
from datetime import datetime

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from flask import Flask, render_template, request, Response, stream_with_context, send_from_directory
from agents.constraint_parser import parse_constraints
from agents.task_analyzer import analyze_tasks
from agents.scheduler import build_schedule

app = Flask(__name__)
app.secret_key = "justfinishit-secret-2024"

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/landing/")
@app.route("/landing")
def landing():
    return send_from_directory("static/landing", "index.html")


@app.route("/landing/<path:filename>")
def landing_static(filename):
    return send_from_directory("static/landing", filename)


@app.route("/schedule/stream")
def schedule_stream():
    payload = json.loads(request.args.get("payload", "{}"))
    availability = payload.get("availability", {})
    profile = payload.get("profile", {})
    tasks = payload.get("tasks", [])
    energy_hints = payload.get("energy_hints", "")
    now = payload.get("now", {})

    def generate():
        try:
            yield f"data: {json.dumps({'step': 1, 'status': 'running', 'msg': 'Mapping your free time...'})}\n\n"
            free_time_map = parse_constraints(availability, profile)
            yield f"data: {json.dumps({'step': 1, 'status': 'done', 'msg': 'Free-time map built'})}\n\n"

            yield f"data: {json.dumps({'step': 2, 'status': 'running', 'msg': 'Analyzing your tasks...'})}\n\n"
            task_metadata = analyze_tasks(tasks)
            # Prepend profile so the scheduler can personalise reasons
            age_str    = f"age {profile['age']}" if profile.get('age') else ""
            gender_str = profile.get('gender', '')
            profile_parts = [p for p in [age_str, gender_str] if p]
            if profile_parts:
                task_metadata = f"USER PROFILE: {', '.join(profile_parts)}\n\n" + task_metadata
            if now:
                task_metadata = (
                    f"CURRENT MOMENT: It is {now.get('day','today')} {now.get('date','')}, {now.get('time','now')}.\n"
                    f"NEVER place any task on a day/time before this moment.\n\n"
                ) + task_metadata
            if energy_hints:
                task_metadata = task_metadata + "\n\nENERGY PREFERENCES:\n" + energy_hints
            date_locked = payload.get("date_locked_tasks", [])
            if date_locked:
                dl_lines = ["DATE-LOCKED TASKS (place ONLY in free windows on the specified day — no other day allowed):"]
                for lt in date_locked:
                    dl_lines.append(f'- "{lt["name"]}" → {lt.get("dayName","?")} ({lt.get("date","?")}) ONLY. Treat as highest urgency for that day.')
                task_metadata = task_metadata + "\n\n" + "\n".join(dl_lines)
            yield f"data: {json.dumps({'step': 2, 'status': 'done', 'msg': 'Tasks enriched'})}\n\n"

            yield f"data: {json.dumps({'step': 3, 'status': 'running', 'msg': 'Building your weekly plan...'})}\n\n"
            chronotype = profile.get("chronotype", "neutral")
            # Use client's local time so past-block filtering is timezone-correct
            try:
                _t = now.get("time", "")       # "HH:MM"
                _d = now.get("date", "")       # "Thursday, June 19"
                _d = _d.split(", ", 1)[-1]    # "June 19"
                now_dt = datetime.strptime(f"{_d} {datetime.now().year} {_t}", "%B %d %Y %H:%M")
            except Exception:
                now_dt = datetime.now()
            schedule = build_schedule(
                free_time_map,
                task_metadata,
                now_dt=now_dt,
                availability=availability,
                chronotype=chronotype,
                date_locked_tasks=date_locked,
            )
            yield f"data: {json.dumps({'step': 3, 'status': 'done', 'msg': 'Schedule ready'})}\n\n"

            yield f"data: {json.dumps({'step': 'complete', 'schedule': schedule, 'free_time_map': free_time_map, 'task_metadata': task_metadata})}\n\n"

        except Exception as e:
            yield f"data: {json.dumps({'step': 'error', 'msg': str(e)})}\n\n"

    return Response(stream_with_context(generate()), mimetype="text/event-stream",
                    headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


if __name__ == "__main__":
    port = int(os.environ.get("PORT", 5050))
    app.run(debug=False, host="0.0.0.0", port=port, threaded=True)
