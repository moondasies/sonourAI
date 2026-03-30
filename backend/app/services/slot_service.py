from datetime import datetime, timedelta, date
from typing import List, Optional
from app.database import get_collection


def _generate_time_slots(start: str, end: str, duration_minutes: int) -> List[str]:
    """Generate list of time slot strings between start and end."""
    slots = []
    fmt = "%H:%M"
    current = datetime.strptime(start, fmt)
    end_time = datetime.strptime(end, fmt)

    while current + timedelta(minutes=duration_minutes) <= end_time:
        slots.append(current.strftime(fmt))
        current += timedelta(minutes=duration_minutes)

    return slots


async def get_available_slots(
    doctor_id: str,
    target_date: Optional[str] = None,
    days_ahead: int = 7,
) -> List[dict]:
    """
    Returns available slots for a doctor for the next N days.
    Each slot: { date, time_slot, doctor_id }
    """
    doctors_col = get_collection("doctors")
    appointments_col = get_collection("appointments")

    doctor = await doctors_col.find_one({"_id": __import__("bson").ObjectId(doctor_id)})
    if not doctor:
        return []

    working_days = doctor.get("working_days", [])
    time_range = doctor.get("time_range", {})
    slot_duration = doctor.get("slot_duration", 30)

    all_slots = _generate_time_slots(
        time_range.get("start", "09:00"),
        time_range.get("end", "17:00"),
        slot_duration,
    )

    # Get existing bookings for this doctor
    existing_appointments = await appointments_col.find(
        {"doctor_id": doctor_id, "status": "scheduled"}
    ).to_list(1000)

    booked_set = {
        (appt["date"], appt["time_slot"]) for appt in existing_appointments
    }

    available = []
    today = date.today()

    day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    if target_date:
        dates_to_check = [datetime.strptime(target_date, "%Y-%m-%d").date()]
    else:
        dates_to_check = [today + timedelta(days=i) for i in range(1, days_ahead + 1)]

    for check_date in dates_to_check:
        day_name = day_names[check_date.weekday()]
        if day_name not in working_days:
            continue

        date_str = check_date.strftime("%Y-%m-%d")
        for slot in all_slots:
            if (date_str, slot) not in booked_set:
                available.append({
                    "date": date_str,
                    "time_slot": slot,
                    "doctor_id": doctor_id,
                    "doctor_name": doctor.get("name", ""),
                    "department": doctor.get("department", ""),
                })

    return available[:10]  # Return max 10 slots


async def book_slot(
    doctor_id: str,
    date_str: str,
    time_slot: str,
    patient_name: str,
    patient_phone: str,
    symptoms: List[str],
    department: str,
    conversation_id: Optional[str] = None,
) -> Optional[dict]:
    """
    Book a slot for a doctor. Returns the appointment dict or None if slot taken.
    """
    appointments_col = get_collection("appointments")
    doctors_col = get_collection("doctors")

    doctor = await doctors_col.find_one({"_id": __import__("bson").ObjectId(doctor_id)})
    if not doctor:
        return None

    # Check if slot is still available
    existing = await appointments_col.find_one({
        "doctor_id": doctor_id,
        "date": date_str,
        "time_slot": time_slot,
        "status": "scheduled",
    })

    if existing:
        return None  # Slot taken

    appointment = {
        "patient_name": patient_name,
        "patient_phone": patient_phone,
        "doctor_id": doctor_id,
        "doctor_name": doctor.get("name", ""),
        "department": department,
        "date": date_str,
        "time_slot": time_slot,
        "symptoms": symptoms,
        "conversation_id": conversation_id,
        "status": "scheduled",
        "created_at": datetime.utcnow(),
    }

    result = await appointments_col.insert_one(appointment)
    appointment["id"] = str(appointment.pop("_id"))
    return appointment
