DEPARTMENT_SYMPTOM_MAP = {
    "Cardiology": [
        "chest pain", "chest tightness", "heart palpitations", "palpitations",
        "shortness of breath", "irregular heartbeat", "racing heart", "heart attack",
        "angina", "hypertension", "high blood pressure", "edema", "swollen legs",
        "fainting", "dizziness", "fatigue", "breathlessness",
    ],
    "Gastroenterology": [
        "stomach pain", "abdominal pain", "nausea", "vomiting", "diarrhea",
        "constipation", "bloating", "indigestion", "acid reflux", "heartburn",
        "blood in stool", "black stool", "jaundice", "loss of appetite",
        "stomach cramps", "irritable bowel", "ulcer", "gastritis",
    ],
    "Neurology": [
        "headache", "migraine", "seizure", "epilepsy", "memory loss",
        "confusion", "numbness", "tingling", "weakness", "tremors",
        "stroke", "vertigo", "balance problems", "dizziness", "fainting",
        "vision problems", "speech problems", "coordination issues",
    ],
    "Orthopedic": [
        "joint pain", "back pain", "knee pain", "hip pain", "shoulder pain",
        "bone pain", "fracture", "sprain", "muscle pain", "arthritis",
        "sports injury", "neck pain", "wrist pain", "ankle pain",
        "foot pain", "osteoporosis", "disc problem", "sciatica",
    ],
    "General Physician": [
        "fever", "cold", "cough", "flu", "fatigue", "weakness",
        "general checkup", "body ache", "sore throat", "runny nose",
        "congestion", "allergy", "skin rash", "infection", "diabetes",
        "blood sugar", "cholesterol", "weight", "thyroid",
    ],
}

URGENCY_SYMPTOMS = {
    "high": [
        "chest pain", "heart attack", "stroke", "severe bleeding",
        "difficulty breathing", "shortness of breath", "seizure",
        "unconscious", "paralysis", "severe headache", "anaphylaxis",
    ],
    "medium": [
        "vomiting blood", "black stool", "high fever", "severe pain",
        "sudden vision loss", "severe dizziness", "confusion",
    ],
}


def map_symptoms_to_department(symptoms: list[str]) -> list[str]:
    """Map detected symptoms to possible departments."""
    department_scores: dict[str, int] = {}
    symptoms_lower = [s.lower() for s in symptoms]

    for department, dept_symptoms in DEPARTMENT_SYMPTOM_MAP.items():
        score = 0
        for symptom in symptoms_lower:
            for dept_symptom in dept_symptoms:
                if dept_symptom in symptom or symptom in dept_symptom:
                    score += 1
        if score > 0:
            department_scores[department] = score

    if not department_scores:
        return ["General Physician"]

    sorted_depts = sorted(department_scores.items(), key=lambda x: x[1], reverse=True)
    return [dept for dept, _ in sorted_depts[:3]]


def assess_urgency(symptoms: list[str]) -> str:
    """Assess urgency level based on symptoms."""
    symptoms_lower = " ".join(symptoms).lower()
    for symptom in URGENCY_SYMPTOMS["high"]:
        if symptom in symptoms_lower:
            return "high"
    for symptom in URGENCY_SYMPTOMS["medium"]:
        if symptom in symptoms_lower:
            return "medium"
    return "low"
