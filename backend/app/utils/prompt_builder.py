from app.database import get_collection


async def build_system_prompt(base_prompt: str, hospital_name: str, departments: list) -> str:
    """Build the final system prompt incorporating hospital config and KB."""
    # Format base prompt with hospital details
    formatted_prompt = base_prompt.format(
        hospital_name=hospital_name,
        departments=", ".join(departments),
    )

    # Append active knowledge base entries
    kb_col = get_collection("knowledge_base")
    kb_entries = await kb_col.find({"active": True}).to_list(50)

    if kb_entries:
        kb_context = "\n\n## Hospital Knowledge Base\n"
        for entry in kb_entries:
            kb_context += f"\n### {entry['title']}\n{entry['content']}\n"
        formatted_prompt += kb_context

    return formatted_prompt
