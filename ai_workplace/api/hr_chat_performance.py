"""Manager-only performance summaries for HR live chat."""

from __future__ import annotations

from collections import defaultdict

import frappe
from frappe.utils import add_days, get_datetime, getdate, now_datetime, today


def _require_manager():
    roles = set(frappe.get_roles(frappe.session.user) or [])
    if not roles.intersection({"HR Manager", "System Manager"}):
        frappe.throw("You do not have permission to view HR chat performance.", frappe.PermissionError)


@frappe.whitelist()
def get_performance(from_date=None, to_date=None, group_by="day", user=None):
    _require_manager()
    group_by = group_by if group_by in {"day", "month", "year"} else "day"
    end = getdate(to_date or today())
    start = getdate(from_date or add_days(end, -29))
    if start > end:
        frappe.throw("Start date must be on or before end date.")

    filters = {"opened_at": ["between", [f"{start} 00:00:00", f"{end} 23:59:59"]]}
    if user:
        filters["assigned_to"] = user
    sessions = frappe.get_all(
        "HR Live Chat Session", filters=filters,
        fields=["name", "assigned_to", "status", "opened_at", "closed_at", "last_user_message_at", "last_hr_reply_at"],
        limit_page_length=10000,
    )
    user_names = {}
    for row in sessions:
        assignee = row.get("assigned_to")
        if assignee and assignee not in user_names:
            user_names[assignee] = frappe.db.get_value("User", assignee, "full_name") or assignee

    # Use the first outbound message after the first inbound message for each session.
    session_names = [row.name for row in sessions]
    events = defaultdict(lambda: {"first_in": None, "first_out": None})
    if session_names:
        logs = frappe.get_all(
            "WhatsApp Message Log",
            filters={"hr_live_chat_session": ["in", session_names], "direction": ["in", ["Inbound", "Outbound"]]},
            fields=["hr_live_chat_session", "direction", "timestamp"],
            order_by="timestamp asc", limit_page_length=50000,
        )
        for log in logs:
            entry = events[log.hr_live_chat_session]
            key = "first_in" if log.direction == "Inbound" else "first_out"
            if not entry[key] and log.timestamp:
                entry[key] = get_datetime(log.timestamp)

    buckets = defaultdict(lambda: {"user": "", "period": "", "chats": 0, "replied": 0, "resolved": 0, "reply_seconds": 0, "reply_count": 0})
    rows = []
    now = get_datetime(now_datetime())
    delayed = 0
    waiting = []
    for s in sessions:
        opened = get_datetime(s.opened_at)
        period = opened.strftime("%Y-%m-%d" if group_by == "day" else "%Y-%m" if group_by == "month" else "%Y")
        assignee = s.assigned_to or "Unassigned"
        key = (period, assignee)
        item = buckets[key]
        item.update({"user": user_names.get(assignee, assignee), "period": period})
        item["chats"] += 1
        if s.status in ("Closed", "Expired"):
            item["resolved"] += 1
        first = events[s.name]
        if first["first_in"] and first["first_out"] and first["first_out"] >= first["first_in"]:
            item["replied"] += 1
            item["reply_seconds"] += (first["first_out"] - first["first_in"]).total_seconds()
            item["reply_count"] += 1
        last_in = get_datetime(s.last_user_message_at) if s.last_user_message_at else None
        last_out = get_datetime(s.last_hr_reply_at) if s.last_hr_reply_at else None
        if s.status not in ("Closed", "Expired") and last_in and (not last_out or last_in > last_out):
            age = max(0, int((now - last_in).total_seconds() / 60))
            waiting.append({"session": s.name, "user": user_names.get(assignee, assignee), "wait_minutes": age, "status": s.status})
            if age >= 30:
                delayed += 1

    for b in buckets.values():
        avg = int(b["reply_seconds"] / b["reply_count"]) if b["reply_count"] else None
        rows.append({"period": b["period"], "user": b["user"], "chats": b["chats"], "replied": b["replied"], "resolved": b["resolved"], "reply_rate": round(100 * b["replied"] / b["chats"]) if b["chats"] else 0, "avg_first_reply_minutes": round(avg / 60, 1) if avg is not None else None})
    rows.sort(key=lambda x: (x["period"], x["user"]))
    waiting.sort(key=lambda x: x["wait_minutes"], reverse=True)
    return {"summary": {"chats": len(sessions), "replied": sum(x["replied"] for x in rows), "resolved": sum(x["resolved"] for x in rows), "delayed_open": delayed, "open_waiting": len(waiting)}, "rows": rows, "waiting": waiting[:100], "from_date": str(start), "to_date": str(end)}
