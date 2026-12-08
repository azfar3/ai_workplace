frappe.pages["hr-chat-performance"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("HR Chat Performance"), single_column: true });
	frappe.require("/assets/ai_workplace/css/hr_chat_performance.css", () => render_hr_performance(page, wrapper));
};

function render_hr_performance(page, wrapper) {
	const body = $(wrapper).find(".layout-main-section");
	body.html(`<div class="hrperf">
		<div class="hrperf-filters">
			<label>${__("From")}<input type="date" class="form-control" data-filter="from"></label>
			<label>${__("To")}<input type="date" class="form-control" data-filter="to"></label>
			<label>${__("Group by")}<select class="form-control" data-filter="group"><option value="day">${__("Day")}</option><option value="month">${__("Month")}</option><option value="year">${__("Year")}</option></select></label>
			<label>${__("HR user")}<select class="form-control" data-filter="user"><option value="">${__("All users")}</option></select></label>
			<button class="btn btn-primary" data-action="refresh">${__("Refresh")}</button>
		</div><div class="hrperf-summary"></div><div class="hrperf-content">${__("Loading…")}</div>
	</div>`);
	const today = frappe.datetime.get_today();
	body.find('[data-filter="to"]').val(today);
	body.find('[data-filter="from"]').val(frappe.datetime.add_days(today, -29));
	frappe.call({ method: "ai_workplace.api.hr_chat.get_hr_agents" }).then(r => {
		(r.message || []).forEach(u => body.find('[data-filter="user"]').append($(`<option/>`).val(u.value).text(u.label)));
	});
	const load = () => {
		const filters = { from_date: body.find('[data-filter="from"]').val(), to_date: body.find('[data-filter="to"]').val(), group_by: body.find('[data-filter="group"]').val(), user: body.find('[data-filter="user"]').val() };
		body.find(".hrperf-content").html(__("Loading…"));
		frappe.call({ method: "ai_workplace.api.hr_chat_performance.get_performance", args: filters }).then(r => draw_hr_performance(body, r.message || {})).catch(() => body.find(".hrperf-content").html(`<div class="text-danger">${__("Could not load performance data. Check your access and date range.")}</div>`));
	};
	body.on("click", '[data-action="refresh"]', load);
	body.on("change", '[data-filter="group"], [data-filter="user"]', load);
	load();
}

function draw_hr_performance(body, data) {
	const s = data.summary || {};
	body.find(".hrperf-summary").html([
		[__("Chats"), s.chats || 0], [__("Replied"), s.replied || 0], [__("Resolved"), s.resolved || 0], [__("Open waiting"), s.open_waiting || 0], [__("Open delayed 30+ min"), s.delayed_open || 0]
	].map(([label, value]) => `<div class="hrperf-card"><div>${frappe.utils.escape_html(label)}</div><strong>${value}</strong></div>`).join(""));
	const rows = data.rows || [];
	const table = `<h4>${__("Performance by period and user")}</h4><div class="table-responsive"><table class="table table-bordered"><thead><tr><th>${__("Period")}</th><th>${__("HR user")}</th><th>${__("Chats")}</th><th>${__("Replied")}</th><th>${__("Reply rate")}</th><th>${__("Avg first reply (min)")}</th><th>${__("Resolved")}</th></tr></thead><tbody>${rows.map(r => `<tr><td>${frappe.utils.escape_html(r.period)}</td><td>${frappe.utils.escape_html(r.user)}</td><td>${r.chats}</td><td>${r.replied}</td><td>${r.reply_rate}%</td><td>${r.avg_first_reply_minutes == null ? "—" : r.avg_first_reply_minutes}</td><td>${r.resolved}</td></tr>`).join("") || `<tr><td colspan="7">${__("No chats found for this period.")}</td></tr>`}</tbody></table></div>`;
	const waiting = data.waiting || [];
	const detail = `<h4>${__("Currently waiting for HR")}</h4><div class="table-responsive"><table class="table table-bordered"><thead><tr><th>${__("Chat")}</th><th>${__("Assigned user")}</th><th>${__("Status")}</th><th>${__("Waiting (min)")}</th></tr></thead><tbody>${waiting.map(r => `<tr><td><a href="/desk/whatsapp-hr-inbox?conversation=${encodeURIComponent(r.session)}">${frappe.utils.escape_html(r.session)}</a></td><td>${frappe.utils.escape_html(r.user)}</td><td>${frappe.utils.escape_html(r.status)}</td><td class="${r.wait_minutes >= 30 ? "text-danger" : ""}">${r.wait_minutes}</td></tr>`).join("") || `<tr><td colspan="4">${__("No open chats are waiting for a reply.")}</td></tr>`}</tbody></table></div>`;
	body.find(".hrperf-content").html(table + detail);
}
