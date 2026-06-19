from agents.constraint_parser import parse_constraints
from agents.task_analyzer import analyze_tasks
from agents.scheduler import build_schedule


def run_pipeline(availability: dict, profile: dict, tasks: list) -> dict:
    """
    Orchestrates the 3-agent pipeline:
    1. ConstraintParser -> free-time map
    2. TaskAnalyzer     -> enriched task metadata
    3. SchedulerAgent   -> final weekly schedule
    """
    print("[Orchestrator] Step 1: Running ConstraintParser...")
    free_time_map = parse_constraints(availability, profile)
    print("[Orchestrator] Free-time map complete.")

    print("[Orchestrator] Step 2: Running TaskAnalyzer...")
    task_metadata = analyze_tasks(tasks)
    print("[Orchestrator] Task metadata complete.")

    print("[Orchestrator] Step 3: Running SchedulerAgent...")
    schedule = build_schedule(free_time_map, task_metadata)
    print("[Orchestrator] Schedule generated.")

    return {
        "free_time_map": free_time_map,
        "task_metadata": task_metadata,
        "schedule": schedule,
    }
