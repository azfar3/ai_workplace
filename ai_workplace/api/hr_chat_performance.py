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
    end = getdate(to_date or today())
    start = getdate(from_date or add_days(end, -29))
    if start > end:
        frappe.throw("Start date must be on or before end date.")
    period_days = (end - start).days + 1
    group_by = "day" if period_days <= 45 else "month" if period_days <= 400 else "year"

    filters = {"opened_at": ["between", [f"{start} 00:00:00", f"{end} 23:59:59"]]}
    if user:
        filters["assigned_to"] = user
    sessions = frappe.get_all(
        "HR Live Chat Session", filters=filters,
        fields=["name", "assigned_to", "status", "opened_at", "closed_at", "last_user_message_at", "last_hr_reply_at"],
        limit_page_length=10000,
    )
    live_filters = {"status": ["not in", ["Closed", "Expired"]]}
    if user:
        live_filters["assigned_to"] = user
    live_sessions = frappe.get_all(
        "HR Live Chat Session", filters=live_filters,
        fields=["name", "assigned_to", "status", "opened_at", "closed_at", "last_user_message_at", "last_hr_reply_at"],
        limit_page_length=10000,
    )
    user_names = {}
    for row in sessions:
        assignee = row.get("assigned_to")
        if assignee and assignee not in user_names:
            user_names[assignee] = frappe.db.get_value("User", assignee, "full_name") or assignee
    for row in live_sessions:
        assignee = row.get("assigned_to")
        if assignee and assignee not in user_names:
            user_names[assignee] = frappe.db.get_value("User", assignee, "full_name") or assignee

    # Track the first genuine HR response after the first employee message.
    session_names = list({row.name for row in sessions} | {row.name for row in live_sessions})
    events = defaultdict(lambda: {"first_in": None, "first_out": None})
    if session_names:
        logs = frappe.get_all(
            "WhatsApp Message Log",
            filters={"hr_live_chat_session": ["in", session_names], "direction": ["in", ["Inbound", "Outbound"]]},
            fields=["hr_live_chat_session", "direction", "sender_type", "timestamp"],
            order_by="timestamp asc", limit_page_length=50000,
        )
        for log in logs:
            entry = events[log.hr_live_chat_session]
            if not log.timestamp:
                continue
            timestamp = get_datetime(log.timestamp)
            if log.direction == "Inbound" and not entry["first_in"]:
                entry["first_in"] = timestamp
            elif log.direction == "Outbound" and log.sender_type == "HR Agent" and entry["first_in"] and not entry["first_out"] and timestamp >= entry["first_in"]:
                entry["first_out"] = timestamp

    buckets = defaultdict(lambda: {"user": "", "period": "", "chats": 0, "replied": 0, "resolved": 0, "reply_seconds": [], "resolution_seconds": []})
    user_buckets = defaultdict(lambda: {"user": "", "chats": 0, "replied": 0, "resolved": 0, "reply_seconds": [], "resolution_seconds": [], "waiting": 0, "delayed": 0})
    rows = []
    now = get_datetime(now_datetime())
    delayed = 0
    waiting = []
    late_replies = []
    unreplied = []
    for s in sessions:
        opened = get_datetime(s.opened_at)
        period = opened.strftime("%Y-%m-%d" if group_by == "day" else "%Y-%m" if group_by == "month" else "%Y")
        assignee = s.assigned_to or "Unassigned"
        key = (period, assignee)
        item = buckets[key]
        item.update({"user": user_names.get(assignee, assignee), "period": period})
        item["chats"] += 1
        person = user_buckets[assignee]
        person["user"] = user_names.get(assignee, assignee)
        person["chats"] += 1
        if s.status in ("Closed", "Expired"):
            item["resolved"] += 1
            person["resolved"] += 1
            if s.closed_at:
                elapsed_resolution = max(0, (get_datetime(s.closed_at) - opened).total_seconds())
                item["resolution_seconds"].append(elapsed_resolution)
                person["resolution_seconds"].append(elapsed_resolution)
        first = events[s.name]
        first_in = first["first_in"]
        first_out = first["first_out"]
        if first_in and first_out and first_out >= first_in:
            reply_minutes = round((first_out - first_in).total_seconds() / 60, 1)
            if reply_minutes >= 30:
                late_replies.append({"session": s.name, "user": user_names.get(assignee, assignee), "period": period, "status": s.status, "first_message_at": str(first_in), "first_reply_at": str(first_out), "reply_minutes": reply_minutes})
        elif first_in and not s.last_hr_reply_at:
            end_at = get_datetime(s.closed_at) if s.closed_at else now
            unreplied.append({"session": s.name, "user": user_names.get(assignee, assignee), "period": period, "status": s.status, "first_message_at": str(first_in), "age_minutes": max(0, round((end_at - first_in).total_seconds() / 60, 1))})
        if first["first_in"] and first["first_out"] and first["first_out"] >= first["first_in"]:
            item["replied"] += 1
            person["replied"] += 1
            elapsed = max(0, (first["first_out"] - first["first_in"]).total_seconds())
            item["reply_seconds"].append(elapsed)
            person["reply_seconds"].append(elapsed)

    for s in live_sessions:
        assignee = s.assigned_to or "Unassigned"
        person = user_buckets[assignee]
        person["user"] = user_names.get(assignee, assignee)
        last_in = get_datetime(s.last_user_message_at) if s.last_user_message_at else None
        last_out = get_datetime(s.last_hr_reply_at) if s.last_hr_reply_at else None
        if last_in and (not last_out or last_in > last_out):
            age = max(0, int((now - last_in).total_seconds() / 60))
            waiting.append({"session": s.name, "user": user_names.get(assignee, assignee), "wait_minutes": age, "status": s.status})
            person["waiting"] += 1
            if age >= 30:
                delayed += 1
                person["delayed"] += 1

    def summarize_seconds(values):
        if not values:
            return None, None
        ordered = sorted(values)
        middle = len(ordered) // 2
        median = ordered[middle] if len(ordered) % 2 else (ordered[middle - 1] + ordered[middle]) / 2
        return round(sum(ordered) / len(ordered) / 60, 1), round(median / 60, 1)

    trends = defaultdict(lambda: {"period": "", "chats": 0, "replied": 0, "resolved": 0})
    for b in buckets.values():
        avg, median = summarize_seconds(b["reply_seconds"])
        resolution_avg, _ = summarize_seconds(b["resolution_seconds"])
        rows.append({"period": b["period"], "user": b["user"], "chats": b["chats"], "replied": b["replied"], "resolved": b["resolved"], "reply_rate": round(100 * b["replied"] / b["chats"]) if b["chats"] else 0, "avg_first_reply_minutes": avg, "median_first_reply_minutes": median, "avg_resolution_minutes": resolution_avg})
        trends[b["period"]]["period"] = b["period"]
        trends[b["period"]]["chats"] += b["chats"]
        trends[b["period"]]["replied"] += b["replied"]
        trends[b["period"]]["resolved"] += b["resolved"]
    users = []
    for b in user_buckets.values():
        avg, median = summarize_seconds(b["reply_seconds"])
        resolution_avg, _ = summarize_seconds(b["resolution_seconds"])
        users.append({"user": b["user"], "chats": b["chats"], "replied": b["replied"], "reply_rate": round(100 * b["replied"] / b["chats"]) if b["chats"] else 0, "avg_first_reply_minutes": avg, "median_first_reply_minutes": median, "resolved": b["resolved"], "avg_resolution_minutes": resolution_avg, "open_waiting": b["waiting"], "delayed": b["delayed"]})
    rows.sort(key=lambda x: (x["period"], x["user"]))
    waiting.sort(key=lambda x: x["wait_minutes"], reverse=True)
    late_replies.sort(key=lambda x: x["reply_minutes"], reverse=True)
    unreplied.sort(key=lambda x: x["age_minutes"], reverse=True)
    users.sort(key=lambda x: (-x["chats"], x["user"]))
    bands = {"Under 15 min": 0, "15–29 min": 0, "30–59 min": 0, "60+ min": 0}
    for item in waiting:
        age = item["wait_minutes"]
        bands["Under 15 min" if age < 15 else "15–29 min" if age < 30 else "30–59 min" if age < 60 else "60+ min"] += 1
    return {"summary": {"chats": len(sessions), "replied": sum(x["replied"] for x in rows), "resolved": sum(x["resolved"] for x in rows), "delayed_open": delayed, "open_waiting": len(waiting), "open_backlog": len(live_sessions), "late_replies": len(late_replies), "unreplied": len(unreplied)}, "rows": rows, "trends": sorted(trends.values(), key=lambda x: x["period"]), "users": users, "waiting": waiting[:100], "late_replies": late_replies[:100], "unreplied": unreplied[:100], "wait_bands": bands, "from_date": str(start), "to_date": str(end), "group_by": group_by}
