"""
ai_workplace/services/hr_chat.py
────────────────────────────────
HR Live Chat session lifecycle, 24-hour window enforcement, and messaging.
"""

from __future__ import annotations

import os
import json
from datetime import timedelta
from typing import Any, Optional

import frappe
from frappe import _
from frappe.utils import get_datetime

from ai_workplace.conversation.manager import update_conversation
from ai_workplace.conversation.state import ConversationState
from ai_workplace.services.office_hours import (
    build_off_hours_message,
    build_session_open_message,
    get_office_hours_info,
    is_hr_available,
    is_hr_live_chat_enabled,
)
from ai_workplace.whatsapp.media import read_frappe_file_bytes
from ai_workplace.whatsapp.outbound import OutboundMessage
from ai_workplace.whatsapp.sender import (
    send_document_message,
    send_image_message,
    send_text_message,
    upload_media_bytes,
)

SESSION_WINDOW_HOURS = 24
SESSION_PERSON_TYPES = frozenset({"Employee", "Consultant", "Guest", "Former Employee"})
OPEN_STATUSES = ("Queued", "Assigned", "Active")
INBOX_STATUSES = OPEN_STATUSES + ("Closed", "Expired")
HR_AGENT_ROLES = ("HR Workplace Agent", "HR Manager", "System Manager")
MAIN_HR_ACCESS = "Main HR User (View & Reply All)"
ASSIGNED_HR_ACCESS = "Assigned HR User (View & Reply Assigned Only)"
REALTIME_EVENT = "hr_chat_update"
CONTACT_HR_SERVICE_KEYS = ("contact_hr", "guest_contact")
IMAGE_EXTENSIONS = frozenset({".jpg", ".jpeg", ".png", ".gif", ".webp"})
DOCUMENT_EXTENSIONS = frozenset(
    {".pdf", ".doc", ".docx", ".xls", ".xlsx", ".txt", ".csv", ".zip", ".mp3", ".wav", ".ogg", ".mp4", ".mov", ".webm"}
)


def _clean_logged_interactive_text(message: str) -> str:
    """Render legacy interactive log entries as the plain text sent to Baileys."""
    text = (message or "").strip()
    marker = "<!-- _WEB_BUTTONS_:"
    marker_start = text.find(marker)
    if marker_start < 0:
        return text

    metadata = text[marker_start + len(marker):].split("-->", 1)[0].strip()
    try:
        options = json.loads(metadata)
    except (TypeError, ValueError):
        return text[:marker_start].strip()

    body = text[:marker_start].rstrip()
    is_list = "[list menu]" in body
    body = body.replace("[list menu]", "").replace("[button menu]", "").rstrip()
    if is_list and options:
        body += "\n\nServices"
    for index, option in enumerate(options, 1):
        title = (option.get("title") or "").strip()
        if title:
            body += f"\n{index}. {title}"
    return body
MAX_ATTACHMENT_BYTES = 16 * 1024 * 1024


def normalize_session_person_type(person_type: str = "") -> str:
    """Map WhatsApp context person_type to HR Live Chat Session select options."""
    clean = (person_type or "").strip()
    if clean in SESSION_PERSON_TYPES:
        return clean
    if clean in ("Former Employee", "Inactive"):
        return "Former Employee"
    return "Employee"


def get_configured_hr_chat_agents(active_only: bool = True) -> list[str]:
    """Return users configured in AI Workplace Settings → HR Chat Agents."""
    try:
        settings = frappe.get_single("AI Workplace Settings")
    except Exception:
        return []

    agents: list[str] = []
    for row in settings.get("hr_chat_agents") or []:
        if not row.user:
            continue
        if active_only and not row.is_active:
            continue
        if not frappe.db.get_value("User", row.user, "enabled"):
            continue
        agents.append(row.user)
    return agents


def user_is_hr_agent(user: Optional[str] = None) -> bool:
    user = user or frappe.session.user
    if user == "Administrator":
        return True
    if user_is_hr_manager(user):
        return True

    configured = get_configured_hr_chat_agents()
    if configured:
        return user in configured

    roles = frappe.get_roles(user)
    return any(role in roles for role in HR_AGENT_ROLES)


def _now() -> Any:
    return frappe.utils.now_datetime()


def _compute_window_expires(last_user_message_at: Any) -> Any:
    return last_user_message_at + timedelta(hours=SESSION_WINDOW_HOURS)


def get_employee_image(employee: Optional[str] = None, erp_user: Optional[str] = None) -> Optional[str]:
    """Return profile image URL for employee or ERP user if available."""
    image_url = None
    if employee and getattr(frappe, "db", None) and frappe.db.exists("Employee", employee):
        try:
            image_url = frappe.db.get_value("Employee", employee, "image")
        except Exception:
            image_url = None
        if not image_url:
            try:
                user_id = frappe.db.get_value("Employee", employee, "user_id")
                if user_id and frappe.db.exists("User", user_id):
                    image_url = frappe.db.get_value("User", user_id, "user_image")
            except Exception:
                image_url = None

    if not image_url and erp_user and getattr(frappe, "db", None) and frappe.db.exists("User", erp_user):
        try:
            image_url = frappe.db.get_value("User", erp_user, "user_image")
        except Exception:
            image_url = None

    return image_url or None


def _session_payload(
    session: Any, *, include_tab_counts: bool = True, include_unread_count: bool = True,
    include_last_message: bool = True, include_office_hours: bool = True,
    include_reply_permission: bool = True,
) -> dict[str, Any]:
    can_reply, reason = evaluate_reply_permission(session) if include_reply_permission else (False, "")
    office = get_office_hours_info() if include_office_hours else {}

    display_title = session.display_name or ""
    if not display_title and session.employee:
        display_title = frappe.db.get_value("Employee", session.employee, "employee_name") or ""
    if not display_title:
        display_title = session.wa_id or session.name

    assigned_to_name = ""
    if session.assigned_to:
        assigned_to_name = frappe.db.get_value("User", session.assigned_to, "full_name") or session.assigned_to

    last_user = get_datetime(session.last_user_message_at)
    last_hr = get_datetime(session.last_hr_reply_at)
    unread_count = 0
    if include_unread_count and last_user and (not last_hr or last_user > last_hr):
        cnt_filters = {"hr_live_chat_session": session.name, "direction": "Inbound"}
        if last_hr:
            cnt_filters["timestamp"] = [">", last_hr]
        unread_count = frappe.db.count("WhatsApp Message Log", cnt_filters)

    last_message = session.initial_query or ""
    last_logs = frappe.get_all(
        "WhatsApp Message Log",
        filters={"hr_live_chat_session": session.name},
        fields=["message", "media_file", "message_type"],
        order_by="timestamp desc, creation desc",
        limit_page_length=1,
    ) if include_last_message else []
    if last_logs:
        msg_obj = last_logs[0]
        if msg_obj.get("message"):
            last_message = _clean_logged_interactive_text(msg_obj["message"])
        elif msg_obj.get("media_file"):
            last_message = f"📎 Media ({msg_obj.get('message_type') or 'file'})"

    tab_counts = get_inbox_tab_counts() if include_tab_counts else None
    emp_image = get_employee_image(session.employee, session.erp_user)

    closed_by = getattr(session, "closed_by", None)
    closed_by_name = ""
    if closed_by:
        if closed_by in ("System", "Timeout", "Automatic", "Scheduler"):
            closed_by_name = "System (Inactive Session)"
        elif closed_by in ("User", "Guest", "Employee", "Self") or closed_by == session.erp_user or closed_by == session.whatsapp_identity:
            closed_by_name = "User"
        elif getattr(frappe, "db", None) and frappe.db.exists("User", closed_by):
            closed_by_name = frappe.db.get_value("User", closed_by, "full_name") or closed_by
        else:
            closed_by_name = closed_by

    return {
        "name": session.name,
        "session_name": session.name,
        "status": session.status,
        "assigned_to": session.assigned_to,
        "assigned_to_name": assigned_to_name,
        "display_name": session.display_name or "",
        "display_title": display_title,
        "employee": session.employee,
        "employee_name": frappe.db.get_value("Employee", session.employee, "employee_name") if session.employee else None,
        "employee_image": emp_image,
        "image": emp_image,
        "erp_user": session.erp_user,
        "wa_id": session.wa_id,
        "phone": session.wa_id or "",
        "whatsapp_identity": session.whatsapp_identity,
        "last_user_message_at": str(session.last_user_message_at) if session.last_user_message_at else None,
        "last_hr_reply_at": str(session.last_hr_reply_at) if session.last_hr_reply_at else None,
        "session_window_expires_at": str(session.session_window_expires_at) if session.session_window_expires_at else None,
        "closed_at": str(session.closed_at) if getattr(session, "closed_at", None) else None,
        "closed_by": closed_by,
        "closed_by_name": closed_by_name,
        "last_message": last_message,
        "last_message_preview": last_message,
        "unread_count": unread_count,
        "unread": bool(unread_count > 0),
        **({"tab_counts": tab_counts} if tab_counts is not None else {}),
        "can_reply": can_reply,
        "can_reply_reason": reason,
        "is_office_hours": office.get("is_office_hours", False),
        "hr_support_status": office.get("hr_support_status"),
        "is_holiday": office.get("is_holiday"),
        "closed_reason": office.get("closed_reason"),
        "office_timezone": office.get("timezone", ""),
        "office_local_time": office.get("local_time", ""),
        "office_local_date": office.get("local_date", ""),
    }



def publish_session_update(
    session: Any, extra: Optional[dict[str, Any]] = None
) -> None:
    payload = _session_payload(session, include_tab_counts=False)
    if extra:
        payload.update(extra)

    event = payload.get("event")
    if event in ("inbound_message", "session_opened", "queued"):
        is_queue = session.status == "Queued" and not session.assigned_to
        payload["notification_kind"] = "queue" if is_queue else "message"
        # Shared by realtime and Web Push so the browser plays one tone per log entry.
        payload["notification_id"] = (
            payload.get("meta_message_id")
            or f"{event}:{session.name}:{payload.get('timestamp') or frappe.utils.now()}"
        )
        
    try:
        users = set()
        users.add("Administrator")
        
        # Add configured HR agents
        configured = get_configured_hr_chat_agents(active_only=True)
        users.update(configured)
        
        # Add HR Managers and System Managers
        roles = ("HR Manager", "System Manager")
        has_role = frappe.get_all("Has Role", filters={"role": ["in", roles]}, pluck="parent")
        users.update(has_role)
        
        # Verify enabled
        enabled_users = frappe.get_all("User", filters={"enabled": 1, "name": ["in", list(users)]}, pluck="name")
        
        # Determine push notification target users
        push_target_users = set()
        if extra and extra.get("event") in ("inbound_message", "session_opened", "queued"):
            if session.assigned_to and session.status in ("Assigned", "Active"):
                # Active / Assigned chat: send push ONLY to assigned user
                if session.assigned_to in enabled_users:
                    push_target_users.add(session.assigned_to)
            else:
                # Queued / Unassigned chat: send push to all Main HR users
                for u in enabled_users:
                    if get_hr_agent_role_access(u) == MAIN_HR_ACCESS:
                        push_target_users.add(u)

        # Publish privately & send notifications
        for u in enabled_users:
            user_payload = payload
            if event in ("inbound_message", "session_opened", "queued"):
                user_payload = {
                    **payload,
                    "should_play_sound": u in push_target_users,
                }
            frappe.publish_realtime(REALTIME_EVENT, user_payload, user=u, after_commit=False)
            
            # Send Web Push & Desk Notification Log for target users
            if u in push_target_users:
                try:
                    from ai_workplace.api.notifications import send_push_notification
                    msg_preview = extra.get("message") if extra else None
                    if not msg_preview:
                        msg_preview = "New chat queued" if extra and extra.get("event") in ("session_opened", "queued") else "📎 Media"

                    push_payload = {
                        "conversation": session.name,
                        "notification_kind": payload.get("notification_kind", "message"),
                        "notification_id": payload.get("notification_id"),
                        "sender_name": session.display_name or session.wa_id,
                        "message_preview": msg_preview,
                        "message_type": extra.get("message_type") if extra else "text",
                        "timestamp": str((extra.get("timestamp") if extra else None) or frappe.utils.now()),
                        "url": f"/app/whatsapp-hr-inbox?conversation={session.name}"
                    }
                    send_push_notification(u, push_payload)

                    if extra and extra.get("event") in ("inbound_message", "session_opened", "queued"):
                        sender_title = session.display_name or session.wa_id or "HR Chat"
                        notif = frappe.new_doc("Notification Log")
                        notif.subject = f"HR Live Chat ({sender_title}): {msg_preview[:60]}"
                        notif.for_user = u
                        notif.type = "Alert"
                        notif.open_in_workspace = 0
                        notif.link = f"/app/whatsapp-hr-inbox?conversation={session.name}"
                        notif.insert(ignore_permissions=True)
                except Exception as push_err:
                    frappe.logger("ai_workplace").warning(f"Failed to send notification to {u}: {push_err}")
                    
    except Exception as exc:
        frappe.logger("ai_workplace").warning(
            f"AI Workplace: Failed to publish hr_chat_update: {exc}"
        )


def user_is_hr_manager(user: Optional[str] = None) -> bool:
    user = user or frappe.session.user
    if user == "Administrator":
        return True
    roles = frappe.get_roles(user)
    return "HR Manager" in roles or "System Manager" in roles


def get_active_session_for_identity(
    whatsapp_identity: str = "",
    employee: str = "",
    wa_id: str = "",
    channel: Optional[str] = None,
) -> Optional[str]:
    filters_or = []
    if whatsapp_identity:
        filters_or.append({"whatsapp_identity": whatsapp_identity})
    if employee:
        filters_or.append({"employee": employee})
    if wa_id:
        filters_or.append({"wa_id": wa_id})

    if not filters_or:
        return None

    main_filters = {"status": ["in", list(OPEN_STATUSES)]}
    if channel:
        main_filters["channel"] = channel

    active = frappe.get_all(
        "HR Live Chat Session",
        or_filters=filters_or,
        filters=main_filters,
        fields=["name"],
        order_by="modified desc",
        limit=1,
    )
    if active:
        return active[0]["name"]
    return None


def get_session_doc(session_name: str) -> Any:
    if not frappe.db.exists("HR Live Chat Session", session_name):
        frappe.throw(_("HR Live Chat Session {0} not found.").format(session_name))
    return frappe.get_doc("HR Live Chat Session", session_name)


def ensure_session_view_access(session: Any, user: Optional[str] = None) -> None:
    """Enforce the same assignment scope for inbox and session action APIs."""
    user = user or frappe.session.user
    access_role = get_hr_agent_role_access(user)
    if is_system_manager(user) or is_main_hr_user(user):
        return
    if access_role == ASSIGNED_HR_ACCESS:
        allowed = session.assigned_to == user
    else:
        allowed = not session.assigned_to or session.assigned_to == user
    if not allowed:
        frappe.throw(
            _("Access Restricted: You can only access chats assigned to you."),
            frappe.PermissionError,
        )


def refresh_session_window(session: Any, now: Optional[Any] = None) -> None:
    now = now or _now()
    session.last_user_message_at = now
    session.session_window_expires_at = _compute_window_expires(now)
    if session.status == "Expired":
        session.status = "Active" if session.assigned_to else "Queued"


def get_hr_agent_role_access(user: Optional[str] = None) -> str:
    """Return the canonical access role for a configured HR chat agent."""
    user = user or frappe.session.user
    if user == "Administrator":
        return MAIN_HR_ACCESS

    try:
        settings = frappe.get_single("AI Workplace Settings")
        for row in settings.get("hr_chat_agents") or []:
            if row.user == user and row.is_active:
                role = (getattr(row, "agent_role", None) or "").strip()
                if role in ("Assigned HR User", ASSIGNED_HR_ACCESS):
                    return ASSIGNED_HR_ACCESS
                if role in ("Main HR User", MAIN_HR_ACCESS, ""):
                    return MAIN_HR_ACCESS
                # Unknown configured roles must not inherit Main HR privileges.
                return ASSIGNED_HR_ACCESS
    except Exception:
        pass

    return MAIN_HR_ACCESS


def is_main_hr_user(user: Optional[str] = None) -> bool:
    """Return whether this user has an explicit Main HR configuration."""
    user = user or frappe.session.user
    if user == "Administrator":
        return True
    try:
        settings = frappe.get_single("AI Workplace Settings")
        for row in settings.get("hr_chat_agents") or []:
            if row.user == user and row.is_active:
                role = (getattr(row, "agent_role", None) or "").strip()
                return role in ("Main HR User", MAIN_HR_ACCESS, "")
    except Exception:
        pass
    return False


def evaluate_reply_permission(
    session: Any,
    user: Optional[str] = None,
) -> tuple[bool, str]:
    user = user or frappe.session.user
    now = _now()

    if session.status == "Queued":
        access_role = get_hr_agent_role_access(user)
        if access_role == ASSIGNED_HR_ACCESS:
            return False, _(
                "Access Restricted: Assigned HR users can only respond to chats assigned to them."
            )
        return False, _("Please click *Take Chat* to start responding.")

    if session.status not in ("Assigned", "Active"):
        return False, _("Session is not active.")

    if not session.assigned_to:
        return False, _("No HR agent assigned to this chat.")

    if session.assigned_to != user:
        access_role = get_hr_agent_role_access(user)
        if access_role == ASSIGNED_HR_ACCESS:
            return False, _(
                "Access Restricted: You can only view and reply to chats assigned to you."
            )
        if not is_main_hr_user(user) and not user_is_hr_manager(user):
            return False, _("This chat is assigned to another HR agent.")

    is_custom_api = False
    try:
        settings = frappe.get_single("AI Workplace Settings")
        is_custom_api = settings.custom_whatsapp_api_enabled
    except Exception:
        pass

    if getattr(session, "channel", "WhatsApp") != "Web Chat" and not is_custom_api:
        if not session.last_user_message_at or not session.session_window_expires_at:
            return False, _("Waiting for an employee message on WhatsApp.")

        if now > session.session_window_expires_at:
            return False, _(
                "WhatsApp 24-hour window expired. The employee must send a new message on WhatsApp before you can reply."
            )

    return True, ""


def resolve_display_name(
    *,
    context: Optional[dict[str, Any]] = None,
    employee: str = "",
    erp_user: str = "",
    explicit_name: str = "",
) -> str:
    if explicit_name:
        return explicit_name
    if context:
        if context.get("full_name"):
            return context["full_name"]
        employee = employee or context.get("employee") or ""
    if employee and frappe.db.exists("Employee", employee):
        name = frappe.db.get_value("Employee", employee, "employee_name")
        if name:
            return name
    if erp_user and frappe.db.exists("User", erp_user):
        name = frappe.db.get_value("User", erp_user, "full_name")
        if name:
            return name
    return ""


def get_existing_session_for_identity(
    whatsapp_identity: str = "",
    employee: str = "",
    wa_id: str = "",
    channel: Optional[str] = None,
) -> Optional[str]:
    """Return active session first, or falling back to the most recent closed/expired session."""
    filters_or = []
    if whatsapp_identity:
        filters_or.append({"whatsapp_identity": whatsapp_identity})
    if employee:
        filters_or.append({"employee": employee})
    if wa_id:
        filters_or.append({"wa_id": wa_id})

    if not filters_or:
        return None

    main_filters = {"status": ["in", list(OPEN_STATUSES)]}
    if channel:
        main_filters["channel"] = channel

    active = frappe.get_all(
        "HR Live Chat Session",
        or_filters=filters_or,
        filters=main_filters,
        fields=["name"],
        order_by="modified desc",
        limit=1,
    )
    if active:
        return active[0]["name"]

    any_filters = {}
    if channel:
        any_filters["channel"] = channel

    any_session = frappe.get_all(
        "HR Live Chat Session",
        or_filters=filters_or,
        filters=any_filters,
        fields=["name"],
        order_by="modified desc",
        limit=1,
    )
    if any_session:
        return any_session[0]["name"]

    return None


def open_session(
    *,
    whatsapp_identity: str,
    whatsapp_conversation: str,
    wa_id: str = "",
    employee: str = "",
    erp_user: str = "",
    display_name: str = "",
    guest_email: str = "",
    initial_query: str = "",
    person_type: str = "",
    contact_hr_selected: bool = False,
    ready_for_hr: bool = False,
    channel: Optional[str] = None,
    context: Optional[dict[str, Any]] = None,
) -> Any:
    """Create or resume an HR live chat session, merging/reusing existing session for the same employee."""
    if not channel or channel == "WhatsApp":
        if context and context.get("channel"):
            channel = context.get("channel")
        elif (wa_id or "").startswith("WEB-") or (whatsapp_identity or "").startswith("WAID-WEB"):
            channel = "Web Chat"
        else:
            channel = channel or "WhatsApp"

    existing_name = get_existing_session_for_identity(
        whatsapp_identity, employee=employee, wa_id=wa_id, channel=channel
    )
    now = _now()
    resolved_name = resolve_display_name(
        context=context,
        employee=employee,
        erp_user=erp_user,
        explicit_name=display_name,
    )

    if existing_name:
        session = frappe.get_doc("HR Live Chat Session", existing_name)
        was_closed_or_expired = session.status in ("Closed", "Expired")
        if whatsapp_identity and not session.whatsapp_identity:
            session.whatsapp_identity = whatsapp_identity
        session.whatsapp_conversation = whatsapp_conversation
        if wa_id:
            session.wa_id = wa_id
        if employee:
            session.employee = employee
        if erp_user:
            session.erp_user = erp_user
        if resolved_name:
            session.display_name = resolved_name
        if guest_email:
            session.guest_email = guest_email
        if initial_query and not session.initial_query:
            session.initial_query = initial_query
        if person_type:
            session.person_type = normalize_session_person_type(person_type)
        if contact_hr_selected:
            session.contact_hr_selected = 1
        if ready_for_hr:
            session.ready_for_hr = 1
            if session.status in ("Pending Intake", "Closed", "Expired"):
                session.status = "Queued"
                session.assigned_to = None
        session.off_hours_notice_sent = 0
        session.last_user_message_at = now
        session.session_window_expires_at = _compute_window_expires(now)
        if channel:
            session.channel = channel
        if was_closed_or_expired:
            session.closed_at = None
            session.closed_by = None
            session.opened_at = now
            session.assigned_to = None

        session.flags.ignore_links = True
        session.save(ignore_permissions=True)
        frappe.db.commit()
        if ready_for_hr:
            publish_session_update(session, {"event": "session_opened"})
        return session

    session = frappe.new_doc("HR Live Chat Session")
    session.whatsapp_identity = whatsapp_identity
    session.whatsapp_conversation = whatsapp_conversation
    session.wa_id = wa_id
    session.channel = channel
    session.employee = employee or None
    session.erp_user = erp_user or None
    session.display_name = resolved_name or None
    session.guest_email = guest_email or None
    session.initial_query = initial_query or None
    session.person_type = (
        normalize_session_person_type(person_type) if person_type else None
    )
    session.contact_hr_selected = 1 if contact_hr_selected else 0
    session.ready_for_hr = 1 if ready_for_hr else 0
    session.status = "Queued" if ready_for_hr else "Pending Intake"
    session.assigned_to = None
    session.opened_at = now
    session.last_user_message_at = now
    session.session_window_expires_at = _compute_window_expires(now)
    session.flags.ignore_links = True
    session.insert(ignore_permissions=True)
    frappe.db.commit()
    if ready_for_hr:
        publish_session_update(session, {"event": "session_opened"})
    return session


def link_message_to_session(
    session_name: str,
    *,
    meta_message_id: str = "",
    sender_type: str = "Employee",
) -> None:
    if not meta_message_id:
        return
    log_name = frappe.db.get_value(
        "WhatsApp Message Log",
        {"meta_message_id": meta_message_id},
        "name",
    )
    if not log_name:
        return
    frappe.db.set_value(
        "WhatsApp Message Log",
        log_name,
        {
            "hr_live_chat_session": session_name,
            "sender_type": sender_type,
        },
    )
    frappe.db.commit()


def append_inbound_message(
    session: Any,
    message_text: str,
    *,
    meta_message_id: str = "",
    message_type: str = "text",
    media_file: str = "",
    channel: str = "WhatsApp",
) -> None:
    from ai_workplace.security.credential_redaction import (
        redact_message_for_log,
        is_pin_shaped_text,
    )

    safe_text = redact_message_for_log(
        message_text, force=is_pin_shaped_text(message_text)
    )
    now = _now()
    refresh_session_window(session, now=now)
    if channel:
        session.channel = channel
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)
    frappe.db.commit()
    link_message_to_session(
        session.name, meta_message_id=meta_message_id, sender_type="Employee"
    )
    frappe.db.commit()
    publish_session_update(
        session,
        {
            "event": "inbound_message",
            "message": safe_text,
            "meta_message_id": meta_message_id,
            "direction": "Inbound",
            "sender_type": "Employee",
            "timestamp": frappe.utils.now(),
            "message_type": message_type or "text",
            "media_file": media_file or "",
        },
    )


def handle_contact_hr_request(
    conv: Any,
    context: dict[str, Any],
    trace_id: str = "",
    identity: Any = None,
) -> OutboundMessage:
    """Show Contact HR options (phone, email, wait to connect)."""
    from ai_workplace.services.hr_contact_prompt import handle_contact_hr_intro

    if not is_hr_live_chat_enabled():
        from ai_workplace.services.response_helpers import label_automated_response

        return OutboundMessage(
            body_text=_(
                label_automated_response(
                    "Our HR live chat service is currently unavailable due to a system issue. "
                    "Please try again later or use the available HR menu options."
                )
            )
        )

    return handle_contact_hr_intro(conv, context)


def handle_contact_hr_connect(
    conv: Any,
    context: dict[str, Any],
    trace_id: str = "",
    identity: Any = None,
) -> OutboundMessage:
    """Start HR live chat after user chooses to wait for HR."""
    if not is_hr_live_chat_enabled():
        from ai_workplace.services.response_helpers import label_automated_response

        return OutboundMessage(
            body_text=_(
                label_automated_response(
                    "Our HR live chat service is currently unavailable due to a system issue. "
                    "Please try again later or use the available HR menu options."
                )
            )
        )

    from ai_workplace.services.hr_guest_intake import (
        is_guest_context,
        start_guest_intake,
    )

    if is_guest_context(context):
        wa_identity = conv.whatsapp_identity
        wa_doc = frappe.db.get_value("WhatsApp Identity", wa_identity, ["guest_name", "guest_email"], as_dict=True) if wa_identity else None
        if wa_doc and wa_doc.get("guest_name") and wa_doc.get("guest_email"):
            from ai_workplace.services.hr_guest_intake import _complete_guest_intake
            draft = {
                "full_name": wa_doc["guest_name"],
                "email": wa_doc["guest_email"],
                "query": "Chat requested by returning Guest user.",
            }
            return _complete_guest_intake(conv, context, draft)
        return start_guest_intake(conv, context)

    person_type = normalize_session_person_type(
        context.get("person_type") or "Employee"
    )
    display_name = resolve_display_name(
        context=context,
        employee=conv.employee or context.get("employee") or "",
        erp_user=conv.erp_user or context.get("user") or "",
    )

    session = open_session(
        whatsapp_identity=conv.whatsapp_identity,
        whatsapp_conversation=conv.name,
        wa_id=conv.wa_id or "",
        employee=conv.employee or context.get("employee") or "",
        erp_user=conv.erp_user or context.get("user") or "",
        display_name=display_name,
        person_type=person_type,
        contact_hr_selected=True,
        ready_for_hr=True,
        context=context,
    )

    update_conversation(
        conv,
        state=ConversationState.LIVE_HR_CHAT,
        current_intent="contact_hr",
        active_service=None,
        active_hr_chat_session=session.name,
    )

    available = is_hr_available()
    if not available:
        if not session.off_hours_notice_sent:
            session.off_hours_notice_sent = 1
            session.flags.ignore_links = True
            session.save(ignore_permissions=True)
            frappe.db.commit()
        publish_session_update(session, {"event": "off_hours_queue"})
    else:
        publish_session_update(session, {"event": "queued"})

    from ai_workplace.services.office_hours import build_session_open_outbound
    return build_session_open_outbound(context, is_open=available)


def handle_live_hr_inbound(
    conv: Any,
    message_text: str,
    *,
    meta_message_id: str = "",
    trace_id: str = "",
) -> OutboundMessage:
    """Route an inbound WhatsApp message during LIVE_HR_CHAT."""
    session_name = conv.active_hr_chat_session or get_active_session_for_identity(
        conv.whatsapp_identity
    )
    if not session_name:
        return OutboundMessage(
            body_text=_(
                "Please select *Contact HR* from the menu to start a chat with HR."
            ),
        )

    session = get_session_doc(session_name)
    if not session.ready_for_hr:
        return OutboundMessage(body_text="", skip_send=True)

    append_inbound_message(session, message_text, meta_message_id=meta_message_id)
    return OutboundMessage(body_text="", skip_send=True)


def close_session(
    session_name: str,
    user: Optional[str] = None,
    *,
    reset_conversation: bool = True,
    notify_user: bool = True,
    reason: str = "manual",
) -> Any:
    user_to_set = user or frappe.session.user
    if reason == "inactivity":
        user_to_set = "System"
    session = get_session_doc(session_name)
    if user_is_hr_agent(user_to_set):
        ensure_session_view_access(session, user_to_set)
    session.status = "Closed"
    session.closed_at = _now()
    session.closed_by = user_to_set
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)

    if reset_conversation and session.whatsapp_conversation:
        conv = frappe.get_doc("WhatsApp Conversation", session.whatsapp_conversation)
        
        if notify_user:
            try:
                from ai_workplace.conversation.manager import process_expired_conversation
                # Clear active session pointer before processing expiry to prevent circular checks
                from ai_workplace.conversation.manager import update_conversation
                update_conversation(conv, clear_active_hr_chat_session=True)
                process_expired_conversation(conv)
            except Exception as err:
                frappe.logger("ai_workplace").error(
                    f"Failed to process expired conversation on HR chat close for {session_name}: {err}"
                )
        else:
            from ai_workplace.conversation.manager import update_conversation
            from ai_workplace.conversation.state import ConversationState
            update_conversation(
                conv,
                state=ConversationState.AWAITING_SELECTION,
                current_intent=None,
                active_service=None,
                clear_active_hr_chat_session=True,
                clear_active_fields=False,
            )

    frappe.db.commit()
    publish_session_update(session, {"event": "session_closed"})
    return session


def mark_session_read(session_name: str, user: Optional[str] = None) -> Any:
    user = user or frappe.session.user
    if not user_is_hr_agent(user):
        frappe.throw(
            _("You do not have permission to access HR chats."), frappe.PermissionError
        )

    session = get_session_doc(session_name)
    ensure_session_view_access(session, user)
    now = _now()
    session.last_hr_reply_at = now
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)
    frappe.db.commit()

    publish_session_update(session, {"event": "session_read", "read_by": user})
    return session



def take_session(session_name: str, user: Optional[str] = None) -> Any:
    user = user or frappe.session.user
    if not user_is_hr_agent(user):
        frappe.throw(
            _("You do not have permission to take HR chats."), frappe.PermissionError
        )

    access_role = get_hr_agent_role_access(user)
    if access_role == ASSIGNED_HR_ACCESS:
        frappe.throw(
            _("Access Restricted: Assigned HR users cannot take queued chats."),
            frappe.PermissionError,
        )

    session = get_session_doc(session_name)
    if session.status != "Queued":
        frappe.throw(_("Only queued chats can be taken."))

    now = _now()
    is_custom_api = False
    try:
        settings = frappe.get_single("AI Workplace Settings")
        is_custom_api = settings.custom_whatsapp_api_enabled
    except Exception:
        pass

    if not is_custom_api and session.session_window_expires_at and now > session.session_window_expires_at:
        session.status = "Expired"
        session.flags.ignore_links = True
        session.save(ignore_permissions=True)
        frappe.db.commit()
        frappe.throw(
            _(
                "This chat window has expired. Wait for the employee to message again on WhatsApp."
            )
        )

    session.assigned_to = user
    session.status = "Active"
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)
    frappe.db.commit()
    publish_session_update(session, {"event": "session_taken"})
    return session


def assign_session(
    session_name: str, assign_to: str, user: Optional[str] = None
) -> Any:
    user = user or frappe.session.user
    if not user_is_hr_agent(user):
        frappe.throw(
            _("You do not have permission to assign HR chats."), frappe.PermissionError
        )

    access_role = get_hr_agent_role_access(user)
    if access_role == ASSIGNED_HR_ACCESS:
        frappe.throw(
            _("Access Restricted: Assigned HR users cannot assign or reassign chats."),
            frappe.PermissionError,
        )

    session = get_session_doc(session_name)
    if (
        session.assigned_to
        and session.assigned_to != user
        and not user_is_hr_manager(user)
    ):
        frappe.throw(
            _("Only HR Managers can reassign chats owned by another agent."),
            frappe.PermissionError,
        )

    if not frappe.db.exists("User", assign_to):
        frappe.throw(_("User {0} does not exist.").format(assign_to))
    if not user_is_hr_agent(assign_to):
        frappe.throw(
            _(
                "Assignee must be configured as an HR chat agent in AI Workplace Settings."
            )
        )

    session.assigned_to = assign_to
    if session.status in ("Queued", "Assigned", "Expired"):
        session.status = "Active"
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)
    frappe.db.commit()
    publish_session_update(session, {"event": "session_assigned", "assigned_by": user})
    return session


def consolidate_duplicate_sessions() -> int:
    """
    Consolidate multiple HR Live Chat Session records belonging to the same employee identity.
    Repoints all WhatsApp Message Logs from duplicate sessions to the single primary session,
    then deletes the duplicate session records from the database.
    Returns count of deleted duplicate sessions.
    """
    all_sessions = frappe.get_all(
        "HR Live Chat Session",
        fields=[
            "name",
            "status",
            "employee",
            "whatsapp_identity",
            "wa_id",
            "modified",
            "creation",
        ],
        order_by="creation desc",
    )
    if not all_sessions:
        return 0

    groups: dict[str, list[dict[str, Any]]] = {}
    for s in all_sessions:
        key = get_session_identity_key(s)
        groups.setdefault(key, []).append(s)

    deleted_count = 0
    for key, items in groups.items():
        if len(items) <= 1:
            continue

        def _sort_key(item: dict[str, Any]) -> tuple[int, str]:
            is_open = 1 if item.get("status") in OPEN_STATUSES else 0
            return (is_open, str(item.get("modified") or item.get("creation")))

        sorted_items = sorted(items, key=_sort_key, reverse=True)
        primary = sorted_items[0]
        duplicates = sorted_items[1:]

        primary_name = primary["name"]
        duplicate_names = [d["name"] for d in duplicates]

        frappe.db.sql(
            """
            UPDATE `tabWhatsApp Message Log`
            SET hr_live_chat_session = %s
            WHERE hr_live_chat_session IN %s
            """,
            (primary_name, tuple(duplicate_names)),
        )

        frappe.db.sql(
            """
            UPDATE `tabWhatsApp Conversation`
            SET active_hr_chat_session = %s
            WHERE active_hr_chat_session IN %s
            """,
            (primary_name, tuple(duplicate_names)),
        )

        for dup in duplicate_names:
            frappe.delete_doc(
                "HR Live Chat Session", dup, force=1, ignore_permissions=True
            )
            deleted_count += 1

    if deleted_count > 0:
        frappe.db.commit()

    return deleted_count


def close_inactive_hr_chat_sessions(inactivity_hours: int = 12) -> dict[str, Any]:
    """
    Auto-close active HR Live Chat Sessions ('Queued', 'Assigned', 'Active')
    where no messages have been exchanged between HR and user for `inactivity_hours` (default 12).
    """
    is_custom_api = False
    try:
        settings = frappe.get_single("AI Workplace Settings")
        is_custom_api = settings.custom_whatsapp_api_enabled
    except Exception:
        pass

    if is_custom_api:
        return {"status": "success", "closed_count": 0, "message": "Skipped for Custom API"}

    now = _now()
    threshold = now - timedelta(hours=inactivity_hours)

    active_sessions = frappe.get_all(
        "HR Live Chat Session",
        filters={"status": ["in", list(OPEN_STATUSES)]},
        fields=[
            "name",
            "opened_at",
            "last_user_message_at",
            "last_hr_reply_at",
            "creation",
        ],
    )

    closed_count = 0
    for s in active_sessions:
        msg_timestamps = [
            get_datetime(s.get("last_user_message_at")),
            get_datetime(s.get("last_hr_reply_at")),
        ]
        valid_msg = [t for t in msg_timestamps if t]
        if valid_msg:
            latest_activity = max(valid_msg)
        else:
            latest_activity = get_datetime(s.get("opened_at")) or get_datetime(s.get("creation"))

        if latest_activity and latest_activity <= threshold:
            try:
                close_session(
                    s["name"],
                    user="System",
                    reset_conversation=True,
                    notify_user=True,
                    reason="inactivity",
                )
                closed_count += 1
            except Exception as exc:
                frappe.logger("ai_workplace").error(
                    f"Failed to auto-close 12-hour inactive HR session {s['name']}: {exc}"
                )

    return {"status": "success", "closed_count": closed_count}


def expire_stale_sessions() -> None:
    """Mark open sessions as Expired when the 24-hour window has passed, and auto-close 12h inactive sessions."""
    try:
        consolidate_duplicate_sessions()
    except Exception as e:
        frappe.log_error(f"Error in consolidate_duplicate_sessions: {e}")

    try:
        close_inactive_hr_chat_sessions(inactivity_hours=12)
    except Exception as e:
        frappe.log_error(f"Error in close_inactive_hr_chat_sessions: {e}")

    is_custom_api = False
    try:
        settings = frappe.get_single("AI Workplace Settings")
        is_custom_api = settings.custom_whatsapp_api_enabled
    except Exception:
        pass

    if not is_custom_api:
        now = _now()
        stale = frappe.get_all(
            "HR Live Chat Session",
            filters={
                "status": ["in", list(OPEN_STATUSES)],
                "session_window_expires_at": ["<", now],
            },
            pluck="name",
        )
        for name in stale:
            frappe.db.set_value("HR Live Chat Session", name, "status", "Expired")
        if stale:
            frappe.db.commit()


def _create_outbound_log(
    *,
    session: Any,
    message: str,
    meta_message_id: str = "",
    user: str,
    status: str = "Sent",
    error: str = "",
    trace_id: str = "",
    message_type: str = "text",
    media_file: str = "",
) -> str:
    if not (message or "").strip() and not (media_file or "").strip():
        return ""

    session_channel = getattr(session, "channel", "WhatsApp") or "WhatsApp"
    is_web = session_channel == "Web Chat"

    doc = frappe.new_doc("WhatsApp Message Log")
    doc.meta_message_id = meta_message_id or ""
    doc.direction = "Outbound"
    doc.sender = user
    doc.recipient = session.wa_id or ""
    # For Web Chat sessions, whatsapp_id must match the whatsapp_identity docname
    # because get_chat_history filters by: whatsapp_id LIKE %wa_identity_name%
    doc.whatsapp_id = session.whatsapp_identity if is_web else (session.wa_id or "")
    doc.channel = session_channel  # Critical: lets get_chat_history polling filter find these logs
    doc.message_type = message_type or "text"
    doc.message = message
    doc.media_file = media_file or ""
    doc.erp_user = session.erp_user or ""
    doc.employee = session.employee or ""
    doc.status = status
    doc.delivery_status = "Failed" if status == "Failed" else "Sent"
    doc.trace_id = trace_id
    doc.hr_live_chat_session = session.name
    doc.sender_type = "HR Agent"
    doc.timestamp = _now()
    doc.error = error
    doc.flags.ignore_links = True
    doc.insert(ignore_permissions=True)
    frappe.db.commit()
    return doc.name


def _resolve_attachment_file(file_url: str) -> tuple[Any, bytes, str, str]:
    """Return (File doc, bytes, filename, mime type) for a Frappe file URL."""
    clean_url = (file_url or "").strip()
    if not clean_url:
        frappe.throw(_("No file was uploaded."))

    file_name = frappe.db.get_value("File", {"file_url": clean_url}, "name")
    if not file_name:
        frappe.throw(_("Uploaded file not found."))

    file_doc = frappe.get_doc("File", file_name)
    content, filename, mime_type = read_frappe_file_bytes(file_doc)

    if len(content) > MAX_ATTACHMENT_BYTES:
        frappe.throw(_("File is too large. Maximum size is 16 MB."))

    ext = os.path.splitext(filename or file_doc.file_name or "")[1].lower()
    if ext not in IMAGE_EXTENSIONS and ext not in DOCUMENT_EXTENSIONS:
        frappe.throw(
            _("Unsupported file type. Send images or common document formats.")
        )

    return file_doc, content, filename, mime_type


def send_hr_attachment(
    session_name: str,
    file_url: str,
    caption: str = "",
    user: Optional[str] = None,
    trace_id: str = "",
) -> dict[str, Any]:
    user = user or frappe.session.user
    if not user_is_hr_agent(user):
        frappe.throw(
            _("You do not have permission to reply to HR chats."),
            frappe.PermissionError,
        )

    session = get_session_doc(session_name)
    can_reply, reason = evaluate_reply_permission(session, user=user)
    if not can_reply:
        frappe.throw(reason)

    phone = frappe.db.get_value(
        "WhatsApp Identity", session.whatsapp_identity, "normalized_phone"
    )

    session_channel = getattr(session, "channel", "WhatsApp") or "WhatsApp"
    is_web = (
        session_channel == "Web Chat"
        or (session.wa_id or "").startswith("WEB-")
        or (session.whatsapp_identity or "").startswith("WAID-WEB")
    )
    if is_web and getattr(session, "channel", None) != "Web Chat":
        session.channel = "Web Chat"
        session.flags.ignore_links = True
        session.save(ignore_permissions=True)

    file_doc, content, filename, mime_type = _resolve_attachment_file(file_url)
    ext = os.path.splitext(filename or file_doc.file_name or "")[1].lower()
    fname = (filename or file_doc.file_name or "").lower()
    caption_text = (caption or "").strip()
    log_message = caption_text or file_doc.file_name or "Attachment"
    
    if fname.startswith("voice_message_"):
        message_type = "audio"
    elif ext in IMAGE_EXTENSIONS:
        message_type = "image"
    elif ext in {".mp4", ".mov", ".webm"}:
        message_type = "video"
    elif ext in {".mp3", ".wav", ".ogg", ".m4a"}:
        message_type = "audio"
    else:
        message_type = "document"

    if is_web:
        result = {"success": True, "message_id": f"WEB-{frappe.generate_hash(length=8)}"}
        frappe.publish_realtime(
            "xpert_chat_reply",
            {
                "session": session.name,
                "whatsapp_identity": session.whatsapp_identity,
                "message": log_message,
                "media_file": file_doc.file_url,
                "message_type": message_type,
                "sender_type": "HR Agent",
                "sender_name": frappe.db.get_value("User", user, "full_name") or user,
                "timestamp": str(_now()),
            },
            user=session.erp_user or "Guest",
            after_commit=True,
        )
    else:
        if not phone:
            frappe.throw(_("No WhatsApp phone number found for this session."))

        cfg = frappe.get_single("AI Workplace Settings")
        is_custom = cfg.get("custom_whatsapp_api_enabled")

        if is_custom:
            from ai_workplace.whatsapp.sender import _post_message
            media_url = frappe.utils.get_url(file_doc.file_url)
            payload = {
                "messaging_product": "whatsapp",
                "recipient_type": "individual",
                "to": phone.lstrip("+"),
                "type": "media",
                "media_url": media_url,
                "media_type": message_type,
            }
            if caption_text:
                payload["text"] = {"body": caption_text}
            result = _post_message(phone, payload)
        else:
            upload_result = upload_media_bytes(
                content, mime_type, filename or file_doc.file_name
            )
            if not upload_result.get("success"):
                frappe.throw(
                    upload_result.get("error") or _("Failed to upload file to WhatsApp.")
                )

            media_id = upload_result.get("media_id")
            if message_type == "image":
                result = send_image_message(phone, media_id, caption=caption_text)
            elif message_type == "video":
                from ai_workplace.whatsapp.sender import send_video_message
                result = send_video_message(phone, media_id, caption=caption_text)
            elif message_type == "audio":
                from ai_workplace.whatsapp.sender import send_audio_message
                result = send_audio_message(phone, media_id)
            else:
                result = send_document_message(
                    phone,
                    media_id,
                    filename=filename or file_doc.file_name or "file",
                    caption=caption_text,
                )

    now = _now()
    session.last_hr_reply_at = now
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)

    log_status = "Sent" if result.get("success") else "Failed"
    log_name = _create_outbound_log(
        session=session,
        message=log_message,
        meta_message_id=result.get("message_id") or "",
        user=user,
        status=log_status,
        error=result.get("error") or "",
        trace_id=trace_id,
        message_type=message_type,
        media_file=file_doc.file_url,
    )
    frappe.db.commit()

    publish_session_update(
        session,
        {
            "event": "outbound_message",
            "message": log_message,
            "success": result.get("success"),
            "direction": "Outbound",
            "sender_type": "HR Agent",
            "timestamp": frappe.utils.now(),
            "meta_message_id": result.get("message_id") or "",
            "log_name": log_name,
            "delivery_status": "Failed" if log_status == "Failed" else "Sent",
            "message_type": message_type,
            "media_file": file_doc.file_url,
            "sender": user,
            "sender_name": frappe.db.get_value("User", user, "full_name") or user,
        },
    )

    if not result.get("success"):
        frappe.throw(result.get("error") or _("Failed to send WhatsApp attachment."))

    return {
        "success": True,
        "message_id": result.get("message_id"),
        "session": _session_payload(session),
    }


def send_hr_reply(
    session_name: str,
    message: str,
    user: Optional[str] = None,
    trace_id: str = "",
) -> dict[str, Any]:
    user = user or frappe.session.user
    if not user_is_hr_agent(user):
        frappe.throw(
            _("You do not have permission to reply to HR chats."),
            frappe.PermissionError,
        )

    text = (message or "").strip()
    if not text:
        frappe.throw(_("Message cannot be empty."))

    session = get_session_doc(session_name)
    can_reply, reason = evaluate_reply_permission(session, user=user)
    if not can_reply:
        frappe.throw(reason)

    phone = frappe.db.get_value(
        "WhatsApp Identity", session.whatsapp_identity, "normalized_phone"
    )

    session_channel = getattr(session, "channel", "WhatsApp") or "WhatsApp"
    is_web = (
        session_channel == "Web Chat"
        or (session.wa_id or "").startswith("WEB-")
        or (session.whatsapp_identity or "").startswith("WAID-WEB")
    )
    if is_web and getattr(session, "channel", None) != "Web Chat":
        session.channel = "Web Chat"
        session.flags.ignore_links = True
        session.save(ignore_permissions=True)

    if is_web:
        result = {"success": True, "message_id": f"WEB-{frappe.generate_hash(length=8)}"}
        # Determine the correct socket target user.
        # For authenticated employees: erp_user is their email → direct socket delivery.
        # For guests: erp_user is empty; publishing to "Guest" is a no-op because guest
        # browsers aren't registered under a Frappe socket user. The polling fallback
        # in startPollingLoop() (get_chat_history) is the reliable path for guests,
        # now that _create_outbound_log correctly stamps channel & whatsapp_id.
        socket_target_user = session.erp_user or None
        realtime_payload = {
            "session": session.name,
            "whatsapp_identity": session.whatsapp_identity,
            "message": text,
            "sender_type": "HR Agent",
            "sender_name": frappe.db.get_value("User", user, "full_name") or user,
            "timestamp": str(_now()),
        }
        if socket_target_user:
            frappe.publish_realtime(
                "xpert_chat_reply",
                realtime_payload,
                user=socket_target_user,
                after_commit=True,
            )
    else:
        if not phone:
            frappe.throw(_("No WhatsApp phone number found for this session."))

        from ai_workplace.whatsapp.interactive import build_button_message
        from ai_workplace.whatsapp.sender import send_message
        from ai_workplace.whatsapp.outbound import OutboundMessage

        btn_title = "End HR Chat"
        lang = "English"
        try:
            from ai_workplace.conversation.manager import get_or_create_conversation
            conv = get_or_create_conversation(session.whatsapp_identity)
            lang = conv.preferred_language or "English"
            if lang == "Urdu":
                btn_title = "چیٹ ختم کریں"
            elif lang == "Roman Urdu":
                btn_title = "Chat Khatam Karein"
        except Exception:
            pass

        cfg = frappe.get_single("AI Workplace Settings")
        is_custom = cfg.get("custom_whatsapp_api_enabled")

        session_name = None
        if session.whatsapp_identity:
            try:
                session_name = frappe.db.get_value("WhatsApp Identity", session.whatsapp_identity, "receiver_name")
            except Exception:
                pass

        if is_custom:
            result = send_message(phone, OutboundMessage(body_text=text), session_name=session_name)
            
            end_instruction = "To end your chat with HR, type *1*"
            if lang == "Urdu":
                end_instruction = "HR کے ساتھ اپنی چیٹ ختم کرنے کے لیے *1* ٹائپ کریں"
            elif lang == "Roman Urdu":
                end_instruction = "HR ke sath apni chat khatam karne ke liye *1* type karein"
                
            send_message(phone, OutboundMessage(body_text=end_instruction), session_name=session_name)
        else:
            outbound_msg = build_button_message(
                body=text,
                buttons=[
                    {"id": "svc_end_hr_chat", "title": btn_title[:20]},
                ]
            )
            result = send_message(phone, outbound_msg, session_name=session_name)

    now = _now()
    session.last_hr_reply_at = now
    session.flags.ignore_links = True
    session.save(ignore_permissions=True)

    log_status = "Sent" if result.get("success") else "Failed"
    log_name = _create_outbound_log(
        session=session,
        message=text,
        meta_message_id=result.get("message_id") or "",
        user=user,
        status=log_status,
        error=result.get("error") or "",
        trace_id=trace_id,
    )
    frappe.db.commit()

    publish_session_update(
        session,
        {
            "event": "outbound_message",
            "message": text,
            "success": result.get("success"),
            "direction": "Outbound",
            "sender_type": "HR Agent",
            "timestamp": frappe.utils.now(),
            "meta_message_id": result.get("message_id") or "",
            "log_name": log_name,
            "delivery_status": "Failed" if log_status == "Failed" else "Sent",
            "message_type": "text",
            "sender": user,
            "sender_name": frappe.db.get_value("User", user, "full_name") or user,
        },
    )

    if not result.get("success"):
        frappe.throw(result.get("error") or _("Failed to send WhatsApp message."))

    return {
        "success": True,
        "message_id": result.get("message_id"),
        "session": _session_payload(session),
    }


def is_system_manager(user: Optional[str] = None) -> bool:
    """Return True if user has the System Manager role (or is Administrator)."""
    user = user or frappe.session.user
    if not user:
        return False
    if user == "Administrator":
        return True
    return "System Manager" in frappe.get_roles(user)


def is_admin_or_system_manager(user: Optional[str] = None) -> bool:
    """Return True if user has HR Workplace Admin or System Manager role."""
    user = user or frappe.session.user
    if not user:
        return False
    user_roles = set(frappe.get_roles(user))
    return bool(user_roles & {"HR Workplace Admin", "System Manager"})


def get_session_thread(
    session_name: str, limit: int = 15, start: int = 0
) -> list[dict[str, Any]]:
    session = get_session_doc(session_name)

    related_session_names = {session_name}
    filters_or = []
    if session.whatsapp_identity:
        filters_or.append({"whatsapp_identity": session.whatsapp_identity})
    if session.guest_email:
        filters_or.append({"guest_email": session.guest_email})
    if session.employee:
        filters_or.append({"employee": session.employee})
    if session.wa_id:
        filters_or.append({"wa_id": session.wa_id})

    if filters_or:
        all_related = frappe.get_all(
            "HR Live Chat Session",
            or_filters=filters_or,
            pluck="name",
        )
        related_session_names.update(all_related)

    show_all = is_admin_or_system_manager()

    if show_all:
        log_or_filters = [{"hr_live_chat_session": ["in", list(related_session_names)]}]
        if session.wa_id:
            log_or_filters.append({"recipient": session.wa_id})
            log_or_filters.append({"whatsapp_id": session.wa_id})
        if session.guest_email:
            log_or_filters.append({"sender": session.guest_email})
            log_or_filters.append({"recipient": session.guest_email})
        if session.employee:
            log_or_filters.append({"employee": session.employee})

        raw_rows = frappe.get_all(
            "WhatsApp Message Log",
            or_filters=log_or_filters,
            fields=[
                "name",
                "direction",
                "message",
                "timestamp",
                "creation",
                "sender_type",
                "sender",
                "status",
                "delivery_status",
                "meta_message_id",
                "message_type",
                "media_file",
            ],
            order_by="creation desc, name desc",
            start=start,
            page_length=limit,
        )
    else:
        raw_rows = frappe.get_all(
            "WhatsApp Message Log",
            filters={
                "hr_live_chat_session": ["in", list(related_session_names)],
            },
            fields=[
                "name",
                "direction",
                "message",
                "timestamp",
                "creation",
                "sender_type",
                "sender",
                "status",
                "delivery_status",
                "meta_message_id",
                "message_type",
                "media_file",
            ],
            order_by="creation desc, name desc",
            start=start,
            page_length=limit,
        )

    # Reverse to ascending chronological order for display
    raw_rows.reverse()

    seen_names = set()
    rows = []
    payload_keys = {"svc_contact_hr", "contact_hr", "hr_wait_connect", "hr_call", "guest_contact", "main_menu", "btn_menu", "menu"}
    for row in raw_rows:
        if row["name"] not in seen_names:
            msg_clean = (row.get("message") or "").strip().lower()
            media_clean = (row.get("media_file") or "").strip()
            if not msg_clean and not media_clean:
                continue
            if not show_all:
                if msg_clean in payload_keys or msg_clean.startswith("svc_") or msg_clean.startswith("btn_"):
                    continue
            seen_names.add(row["name"])
            rows.append(row)

    outbound_senders = {r.get("sender") for r in rows if r.get("direction") == "Outbound" and r.get("sender")}
    sender_name_map = {}
    if outbound_senders:
        user_names = frappe.get_all(
            "User",
            filters={"name": ["in", list(outbound_senders)]},
            fields=["name", "full_name"],
        )
        for u in user_names:
            sender_name_map[u["name"]] = u.get("full_name") or u["name"]

    for row in rows:
        if row.get("direction") == "Outbound" and row.get("message"):
            row["message"] = _clean_logged_interactive_text(row["message"])
        if row.get("direction") == "Outbound":
            row["delivery_status"] = row.get("delivery_status") or (
                "Failed" if row.get("status") == "Failed" else "Sent"
            )
            sender_id = row.get("sender")
            if sender_id and sender_id != "Guest":
                row["sender_name"] = sender_name_map.get(sender_id) or sender_id
            else:
                row["sender_name"] = "HR Agent"

    if start == 0:
        if session.initial_query and not any(
            r.get("message") == session.initial_query for r in rows
        ):
            rows.insert(
                0,
                {
                    "name": "initial-query",
                    "direction": "Inbound",
                    "message": session.initial_query,
                    "timestamp": session.opened_at,
                    "sender_type": "Employee",
                    "sender": session.display_name or "",
                    "status": "Received",
                    "meta_message_id": "",
                },
            )

        if session.guest_email:
            rows.insert(
                0,
                {
                    "name": "guest-meta",
                    "direction": "Inbound",
                    "message": _("Guest email: {0}").format(session.guest_email),
                    "timestamp": session.opened_at,
                    "sender_type": "System",
                    "sender": "",
                    "status": "Received",
                    "meta_message_id": "",
                },
            )

    return rows


def _inbox_base_filters() -> dict[str, Any]:
    """Only sessions created via Contact HR and ready for HR visibility."""
    return {
        "contact_hr_selected": 1,
        "ready_for_hr": 1,
    }


def get_session_list_title(session: Any) -> str:
    if session.display_name:
        return session.display_name
    if session.employee and frappe.db.exists("Employee", session.employee):
        name = frappe.db.get_value("Employee", session.employee, "employee_name")
        if name:
            return name
    return session.wa_id or session.name


def get_session_identity_key(session_row: dict[str, Any]) -> str:
    if session_row.get("employee"):
        return f"emp:{session_row['employee']}"
    if session_row.get("whatsapp_identity"):
        return f"wa_id:{session_row['whatsapp_identity']}"
    if session_row.get("wa_id"):
        return f"phone:{session_row['wa_id']}"
    return f"session:{session_row['name']}"


def get_inbox_sessions(
    status_filter: str = "queue", start: int = 0, limit: int = 15
) -> list[dict[str, Any]]:
    user = frappe.session.user
    filters: dict[str, Any] = _inbox_base_filters()
    or_filters: Optional[list[dict[str, Any]]] = None

    access_role = get_hr_agent_role_access(user)
    sys_manager = is_system_manager(user)
    main_hr = is_main_hr_user(user)

    if sys_manager or main_hr:
        # Main HR and System Manager can see chats assigned to any agent.
        if status_filter == "queue":
            filters["status"] = "Queued"
            or_filters = [{"assigned_to": ["is", "not set"]}]
        elif status_filter == "mine":
            filters["assigned_to"] = user
            filters["status"] = ["in", ["Assigned", "Active"]]
        elif status_filter == "closed":
            filters["status"] = "Closed"
            or_filters = None
        elif status_filter == "expired":
            filters["status"] = "Expired"
            or_filters = None
        else:
            filters["status"] = ["in", list(INBOX_STATUSES)]
            or_filters = None
    elif access_role == ASSIGNED_HR_ACCESS:
        filters["assigned_to"] = user
        if status_filter in ("queue", "mine"):
            filters["status"] = ["in", ["Assigned", "Active"]]
        elif status_filter == "closed":
            filters["status"] = "Closed"
        elif status_filter == "expired":
            filters["status"] = "Expired"
        else:
            filters["status"] = ["in", list(INBOX_STATUSES)]
    else:
        # Regular HR agents / users can only see chats that are assigned to them or not assigned
        if status_filter == "queue":
            filters["status"] = "Queued"
            or_filters = [{"assigned_to": ["is", "not set"]}]
        elif status_filter == "mine":
            filters["assigned_to"] = user
            filters["status"] = ["in", ["Assigned", "Active"]]
        elif status_filter == "closed":
            filters["status"] = "Closed"
            or_filters = [{"assigned_to": ["is", "not set"]}, {"assigned_to": user}]
        elif status_filter == "expired":
            filters["status"] = "Expired"
            or_filters = [{"assigned_to": ["is", "not set"]}, {"assigned_to": user}]
        else:
            filters["status"] = ["in", list(INBOX_STATUSES)]
            or_filters = [{"assigned_to": ["is", "not set"]}, {"assigned_to": user}]

    sessions = frappe.get_all(
        "HR Live Chat Session",
        filters=filters,
        or_filters=or_filters,
        fields=[
            "name",
            "status",
            "assigned_to",
            "employee",
            "erp_user",
            "wa_id",
            "whatsapp_identity",
            "display_name",
            "guest_email",
            "person_type",
            "initial_query",
            "last_user_message_at",
            "last_hr_reply_at",
            "session_window_expires_at",
            "modified",
        ],
        order_by="last_user_message_at desc, modified desc",
        start=start,
        page_length=limit,
    )

    # Merge / collapse multiple sessions belonging to the same employee / identity
    grouped_sessions: dict[str, dict[str, Any]] = {}
    for row in sessions:
        key = get_session_identity_key(row)
        if key not in grouped_sessions:
            grouped_sessions[key] = row
        else:
            existing = grouped_sessions[key]
            # Prefer active/queued session over closed session
            existing_open = existing.get("status") in OPEN_STATUSES
            row_open = row.get("status") in OPEN_STATUSES
            if row_open and not existing_open:
                grouped_sessions[key] = row

    merged_sessions = list(grouped_sessions.values())

    for row in merged_sessions:
        emp_image = get_employee_image(row.get("employee"), row.get("erp_user"))
        row["employee_image"] = emp_image
        row["image"] = emp_image
        row["display_title"] = (
            row.get("display_name")
            or row.get("employee")
            or row.get("wa_id")
            or row["name"]
        )
        if not row.get("display_name") and row.get("employee"):
            row["display_title"] = (
                frappe.db.get_value("Employee", row["employee"], "employee_name")
                or row["display_title"]
            )
        if row.get("assigned_to"):
            row["assigned_to_name"] = frappe.db.get_value(
                "User", row["assigned_to"], "full_name"
            )
        can_reply = False
        reason = ""
        if row["name"]:
            session = get_session_doc(row["name"])
            can_reply, reason = evaluate_reply_permission(session, user=user)
        row["can_reply"] = can_reply
        row["can_reply_reason"] = reason

        # Fetch last message text and timestamp for sidebar preview
        related_session_names = {row["name"]}
        filters_or = []
        if row.get("whatsapp_identity"):
            filters_or.append({"whatsapp_identity": row["whatsapp_identity"]})
        if row.get("employee"):
            filters_or.append({"employee": row["employee"]})
        if row.get("wa_id"):
            filters_or.append({"wa_id": row["wa_id"]})

        if filters_or:
            all_related = frappe.get_all(
                "HR Live Chat Session",
                or_filters=filters_or,
                pluck="name",
            )
            related_session_names.update(all_related)

        if is_admin_or_system_manager(user):
            log_or_filters = [{"hr_live_chat_session": ["in", list(related_session_names)]}]
            if row.get("wa_id"):
                log_or_filters.append({"recipient": row["wa_id"]})
                log_or_filters.append({"whatsapp_id": row["wa_id"]})
            if row.get("employee"):
                log_or_filters.append({"employee": row["employee"]})

            last_logs = frappe.get_all(
                "WhatsApp Message Log",
                or_filters=log_or_filters,
                fields=[
                    "message",
                    "media_file",
                    "message_type",
                    "direction",
                    "timestamp",
                    "creation",
                ],
                order_by="timestamp desc, creation desc",
                limit_page_length=1,
            )
        else:
            last_logs = frappe.get_all(
                "WhatsApp Message Log",
                filters={
                    "hr_live_chat_session": ["in", list(related_session_names)],
                },
                fields=[
                    "message",
                    "media_file",
                    "message_type",
                    "direction",
                    "timestamp",
                    "creation",
                ],
                order_by="timestamp desc, creation desc",
                limit_page_length=1,
            )
        if last_logs:
            msg_obj = last_logs[0]
            if msg_obj.get("message"):
                row["last_message"] = msg_obj["message"]
            elif msg_obj.get("media_file"):
                row["last_message"] = (
                    f"📎 Media ({msg_obj.get('message_type') or 'file'})"
                )
            else:
                row["last_message"] = row.get("initial_query") or ""
            if msg_obj.get("timestamp"):
                msg_dt = get_datetime(msg_obj["timestamp"])
                curr_dt = get_datetime(row.get("last_user_message_at"))
                if not curr_dt or (msg_dt and msg_dt > curr_dt):
                    row["last_user_message_at"] = msg_dt
        else:
            row["last_message"] = row.get("initial_query") or ""

        # Calculate unread count for outside list indicator
        last_user = get_datetime(row.get("last_user_message_at"))
        last_hr = get_datetime(row.get("last_hr_reply_at"))
        if last_user and (not last_hr or last_user > last_hr):
            cnt_filters = {
                "hr_live_chat_session": row["name"],
                "direction": "Inbound",
            }
            if last_hr:
                cnt_filters["timestamp"] = [">", last_hr]
            row["unread_count"] = frappe.db.count("WhatsApp Message Log", cnt_filters)
        else:
            row["unread_count"] = 0

    return merged_sessions


def get_inbox_tab_counts() -> dict[str, int]:
    """Return badge counts for inbox tabs (My Chats, Queue, Closed, All)."""
    user = frappe.session.user
    access_role = get_hr_agent_role_access(user)
    sys_manager = is_system_manager(user)

    # Queue count
    queue_filters = _inbox_base_filters()
    queue_filters["status"] = "Queued"
    queue_or_filters = [{"assigned_to": ["is", "not set"]}]
    queue_sessions = frappe.get_all(
        "HR Live Chat Session",
        filters=queue_filters,
        or_filters=queue_or_filters,
        fields=["name", "last_user_message_at", "last_hr_reply_at"],
    )
    queue_count = len(queue_sessions)
    if access_role == ASSIGNED_HR_ACCESS:
        queue_count = 0

    # Mine unread count
    mine_filters = _inbox_base_filters()
    mine_filters["assigned_to"] = user
    mine_filters["status"] = ["in", ["Assigned", "Active"]]
    mine_sessions = frappe.get_all(
        "HR Live Chat Session",
        filters=mine_filters,
        fields=["name", "last_user_message_at", "last_hr_reply_at"],
    )
    mine_unread = 0
    for s in mine_sessions:
        last_u = get_datetime(s.get("last_user_message_at"))
        last_h = get_datetime(s.get("last_hr_reply_at"))
        if last_u and (not last_h or last_u > last_h):
            mine_unread += 1

    # Closed count
    closed_filters = _inbox_base_filters()
    closed_filters["status"] = "Closed"
    main_hr = is_main_hr_user(user)
    if sys_manager or main_hr:
        closed_or_filters = None
    elif access_role == ASSIGNED_HR_ACCESS:
        closed_filters["assigned_to"] = user
        closed_or_filters = None
    else:
        closed_or_filters = [{"assigned_to": ["is", "not set"]}, {"assigned_to": user}]
    closed_sessions = frappe.get_all(
        "HR Live Chat Session",
        filters=closed_filters,
        or_filters=closed_or_filters,
        fields=["name"],
    )
    closed_count = len(closed_sessions)

    # All unread count
    all_filters = _inbox_base_filters()
    all_filters["status"] = ["in", list(INBOX_STATUSES)]
    if sys_manager or main_hr:
        all_or_filters = None
    elif access_role == ASSIGNED_HR_ACCESS:
        all_filters["assigned_to"] = user
        all_or_filters = None
    else:
        all_or_filters = [{"assigned_to": ["is", "not set"]}, {"assigned_to": user}]

    all_sessions = frappe.get_all(
        "HR Live Chat Session",
        filters=all_filters,
        or_filters=all_or_filters,
        fields=["name", "last_user_message_at", "last_hr_reply_at"],
    )
    all_unread = 0
    for s in all_sessions:
        last_u = get_datetime(s.get("last_user_message_at"))
        last_h = get_datetime(s.get("last_hr_reply_at"))
        if last_u and (not last_h or last_u > last_h):
            all_unread += 1

    return {
        "queue": queue_count,
        "mine_unread": mine_unread,
        "closed": closed_count,
        "all_unread": all_unread,
    }
