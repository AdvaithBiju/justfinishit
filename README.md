# JustFinishIt

A smart to-do scheduler that turns your weekly availability and task list into a beautifully laid-out weekly plan, using a 3-agent AI pipeline.

## Deployment

https://jfi-landing.vercel.app/

## How It Works

```
Availability + Profile → [ConstraintParser] ─┐
                                              ├→ [SchedulerAgent] → Weekly Plan
Task List               → [TaskAnalyzer]   ──┘
```

1. **ConstraintParser** — turns your weekly unavailable blocks + profile into a structured free-time map with context (energy level, time-of-day, what just happened before/after)
2. **TaskAnalyzer** — enriches each task with optimal-time metadata (reading → morning focus, creative → evening, admin → anytime, etc.)
3. **SchedulerAgent** — combines both outputs into a day-by-day schedule, with reasoning for why each task lands where it does

## Project Structure

```
justfinishit/
  .env                     # Anthropic API key
  agents/
    constraint_parser.py   # Agent 1
    task_analyzer.py        # Agent 2
    scheduler.py             # Agent 3
  orchestrator.py           # Drives the 3-agent pipeline
  web/
    app.py                   # Flask web server
    templates/
      index.html              # 3-step wizard (availability -> tasks -> schedule)
  requirements.txt
```

## Setup

```bash
pip install -r requirements.txt
```

Edit `.env` and add your Anthropic API key:

```
ANTHROPIC_API_KEY=sk-ant-...
```

## Running

```bash
cd web
python app.py
```

Open [http://localhost:5050](http://localhost:5050).

## Tech Stack

| Layer | Tech |
|---|---|
| Agents | Anthropic API (Claude), sequential pipeline |
| LLM | Claude Sonnet |
| Web | Flask |
| Language | Python 3.10+ |
