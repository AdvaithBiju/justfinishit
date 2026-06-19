from agents.band_call import call_llm


def parse_constraints(availability: dict, profile: dict) -> str:
    lines = [
        f"Profile: age {profile.get('age', 'N/A')}, gender {profile.get('gender', 'N/A')}",
        "",
        "Weekly unavailability:",
    ]
    for day, blocks in availability.items():
        if not blocks:
            lines.append(f"- {day}: no blocks — fully free all day")
            continue
        block_str = ", ".join(f"{b['start']}-{b['end']} ({b.get('label', 'busy')})" for b in blocks)
        lines.append(f"- {day}: {block_str}")

    prompt = "\n".join(lines) + (
        "\n\nYou are a scheduling constraint parser. From the unavailability blocks above, "
        "infer the FREE windows for each day. For each free window output: day, time range, "
        "duration in hours, context (what surrounds it), and expected energy level "
        "(high/medium/low). Be specific per day. End with: 'Free-time map ready.'"
    )

    return call_llm(prompt, system="You are a scheduling assistant. Be concise and structured.", agent_slot=0)
