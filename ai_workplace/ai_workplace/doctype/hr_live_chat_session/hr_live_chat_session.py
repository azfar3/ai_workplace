# Copyright (c) 2026, MicroMerger Pvt. Ltd. and contributors
# For license information, please see license.txt

import frappe
from frappe.model.document import Document


class HRLiveChatSession(Document):
    """Live HR chat session between a WhatsApp employee and an ERPNext HR agent."""

    pass


def get_permission_query_conditions(user=None):
    user = user or frappe.session.user
    from ai_workplace.services.hr_chat import (
        ASSIGNED_HR_ACCESS,
        get_hr_agent_role_access,
        is_main_hr_user,
    )

    access_role = get_hr_agent_role_access(user)
    if access_role == ASSIGNED_HR_ACCESS:
        return f"`tabHR Live Chat Session`.assigned_to = {frappe.db.escape(user)}"
    if is_main_hr_user(user):
        return None

    return f"(ifnull(`tabHR Live Chat Session`.assigned_to, '') = '' OR `tabHR Live Chat Session`.assigned_to = {frappe.db.escape(user)})"


def has_permission(doc, ptype="read", user=None):
    user = user or frappe.session.user
    from ai_workplace.services.hr_chat import (
        ASSIGNED_HR_ACCESS,
        get_hr_agent_role_access,
        is_main_hr_user,
    )

    access_role = get_hr_agent_role_access(user)
    if access_role == ASSIGNED_HR_ACCESS:
        if doc.assigned_to != user:
            return False
    elif is_main_hr_user(user):
        return True
    else:
        if doc.assigned_to and doc.assigned_to != user:
            return False

    return True
