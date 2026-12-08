frappe.pages["hr-chat-performance"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: __("HR Chat Performance"), single_column: true });
	frappe.require("/assets/ai_workplace/css/hr_chat_performance.css", () => init_hr_performance(page, wrapper));
};

function init_hr_performance(page, wrapper) {
	const body = $(wrapper).find(".layout-main-section");
	body.html(`<main class="hrperf">
		<header class="hrperf-hero"><div><span class="hrperf-eyebrow">${__("PEOPLE OPERATIONS · LIVE CHAT")}</span><h1>${__("HR Chat Performance")}</h1><p>${__("Response speed, workload and unresolved conversations at a glance.")}</p></div><div class="hrperf-updated"><span class="hrperf-live-dot"></span>${__("Updated just now")}</div></header>
		<section class="hrperf-toolbar"><div class="hrperf-date-presets"><button class="hrperf-preset" data-preset="7">${__("7 days")}</button><button class="hrperf-preset is-active" data-preset="30">${__("30 days")}</button><button class="hrperf-preset" data-preset="90">${__("90 days")}</button><button class="hrperf-preset" data-preset="year">${__("This year")}</button></div>
		<div class="hrperf-fields"><label>${__("From")}<input type="date" class="form-control" data-filter="from"></label><label>${__("To")}<input type="date" class="form-control" data-filter="to"></label><label>${__("HR user")}<select class="form-control" data-filter="user"><option value="">${__("All users")}</option></select></label><button class="btn btn-primary hrperf-refresh" data-action="refresh"><i class="fa fa-refresh"></i> ${__("Apply filters")}</button></div></section>
		<div class="hrperf-summary"><div class="hrperf-loading">${__("Loading performance data…")}</div></div><section class="hrperf-content"></section>
	</main>`);
	const today = frappe.datetime.get_today();
	body.find('[data-filter="to"]').val(today);
	body.find('[data-filter="from"]').val(frappe.datetime.add_days(today, -29));
	frappe.call({ method: "ai_workplace.api.hr_chat.get_hr_agents" }).then(r => {
		(r.message || []).forEach(u => body.find('[data-filter="user"]').append($("<option/>").val(u.value).text(u.label)));
	});
	function apply_preset(value) {
		const end = frappe.datetime.get_today();
		const start = value === "year" ? `${end.slice(0, 4)}-01-01` : frappe.datetime.add_days(end, -(Number(value) - 1));
		body.find('[data-filter="from"]').val(start);
		body.find('[data-filter="to"]').val(end);
		body.find(".hrperf-preset").removeClass("is-active").filter(`[data-preset="${value}"]`).addClass("is-active");
		load();
	}
	function load() {
		const filters = { from_date: body.find('[data-filter="from"]').val(), to_date: body.find('[data-filter="to"]').val(), user: body.find('[data-filter="user"]').val() };
		body.find(".hrperf-content").html(`<div class="hrperf-loading">${__("Loading charts and conversation details…")}</div>`);
		frappe.call({ method: "ai_workplace.api.hr_chat_performance.get_performance", args: filters }).then(r => render_hr_performance(body, r.message || {})).catch(() => body.find(".hrperf-content").html(`<div class="hrperf-error"><i class="fa fa-exclamation-circle"></i> ${__("Could not load performance data. Check your access and date range.")}</div>`));
	}
	body.on("click", '[data-action="refresh"]', load);
	body.on("click", ".hrperf-preset", function () { apply_preset($(this).data("preset")); });
	body.on("change", '[data-filter="user"]', load);
	body.on("change", '[data-filter="from"], [data-filter="to"]', function () { body.find(".hrperf-preset").removeClass("is-active"); });
	load();
}

function hrperf_escape(value) { return frappe.utils.escape_html(String(value == null ? "" : value)); }
function hrperf_number(value) { return Number(value || 0).toLocaleString(); }
function hrperf_duration(minutes) {
	if (minutes == null) return "—";
	const m = Math.round(Number(minutes));
	if (m < 60) return `${m} min`;
	if (m < 1440) return `${Math.floor(m / 60)}h ${m % 60}m`;
	return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`;
}
function hrperf_timestamp(value) { return value ? hrperf_escape(String(value).replace("T", " ").slice(0, 16)) : "—"; }

function render_hr_performance(body, data) {
	const s = data.summary || {};
	const reply_rate = s.chats ? Math.round(100 * s.replied / s.chats) : 0;
	body.find(".hrperf-summary").html([
		[__("Conversations opened"), s.chats, "fa-comments", "blue", __("Opened in selected period")],
		[__("First response sent"), s.replied, "fa-reply", "green", `${reply_rate}% ${__("of conversations")}`],
		[__("Resolved"), s.resolved, "fa-check-circle", "violet", __("Closed or expired")],
		[__("Open backlog"), s.open_backlog, "fa-inbox", "amber", __("Currently active chats")],
		[__("Waiting over 30 min"), s.delayed_open, "fa-clock-o", "red", __("Needs attention now")]
	].map(([label, value, icon, color, hint]) => `<article class="hrperf-kpi ${color}"><div class="hrperf-kpi-top"><span>${hrperf_escape(label)}</span><i class="fa ${icon}"></i></div><strong>${hrperf_number(value)}</strong><small>${hrperf_escape(hint)}</small></article>`).join(""));
	const trends = data.trends || [];
	const users = data.users || [];
	const rows = data.rows || [];
	const waiting = data.waiting || [];
	const lateReplies = data.late_replies || [];
	const unreplied = data.unreplied || [];
	const bands = data.wait_bands || {};
	const maxBand = Math.max(1, ...Object.values(bands).map(Number));
	const bandMarkup = Object.entries(bands).map(([label, count]) => `<div class="hrperf-band"><div><span>${hrperf_escape(label)}</span><strong>${count}</strong></div><div class="hrperf-band-track"><i style="width:${Math.round(count / maxBand * 100)}%"></i></div></div>`).join("");
	const trendMarkup = hrperf_trend_svg(trends);
	const userRows = users.map(u => `<tr><td><div class="hrperf-person"><span class="hrperf-avatar">${hrperf_escape((u.user || "?").slice(0, 1).toUpperCase())}</span><strong>${hrperf_escape(u.user)}</strong></div></td><td>${hrperf_number(u.chats)}</td><td><span class="hrperf-rate"><i style="width:${u.reply_rate}%"></i></span><b>${u.reply_rate}%</b></td><td>${hrperf_duration(u.median_first_reply_minutes)}</td><td>${hrperf_number(u.resolved)}</td><td><span class="${u.open_waiting ? "hrperf-warn" : ""}">${hrperf_number(u.open_waiting)}</span></td><td><span class="${u.delayed ? "hrperf-danger" : ""}">${hrperf_number(u.delayed)}</span></td></tr>`).join("");
	const periodRows = rows.map(r => `<tr><td>${hrperf_escape(r.period)}</td><td>${hrperf_escape(r.user)}</td><td>${hrperf_number(r.chats)}</td><td>${hrperf_number(r.replied)}</td><td>${r.reply_rate}%</td><td>${hrperf_duration(r.median_first_reply_minutes)}</td><td>${hrperf_duration(r.avg_first_reply_minutes)}</td><td>${hrperf_number(r.resolved)}</td></tr>`).join("");
	const waitingRows = waiting.map(r => `<tr><td><a class="hrperf-chat-link" href="/desk/whatsapp-hr-inbox?conversation=${encodeURIComponent(r.session)}"><i class="fa fa-comment-o"></i> ${hrperf_escape(r.session)}</a></td><td>${hrperf_escape(r.user)}</td><td><span class="hrperf-status">${hrperf_escape(r.status)}</span></td><td><strong class="${r.wait_minutes >= 30 ? "hrperf-danger" : ""}">${hrperf_duration(r.wait_minutes)}</strong></td><td><span class="hrperf-age ${r.wait_minutes >= 60 ? "critical" : r.wait_minutes >= 30 ? "high" : r.wait_minutes >= 15 ? "medium" : "low"}">${r.wait_minutes >= 60 ? __("Critical") : r.wait_minutes >= 30 ? __("Overdue") : r.wait_minutes >= 15 ? __("At risk") : __("Recent")}</span></td></tr>`).join("");
	const lateRows = lateReplies.map(r => `<tr><td><a class="hrperf-chat-link" href="/desk/whatsapp-hr-inbox?conversation=${encodeURIComponent(r.session)}">${hrperf_escape(r.session)}</a></td><td>${hrperf_escape(r.user)}</td><td>${hrperf_timestamp(r.first_message_at)}</td><td>${hrperf_timestamp(r.first_reply_at)}</td><td><strong class="hrperf-danger">${hrperf_duration(r.reply_minutes)}</strong></td><td><span class="hrperf-status">${hrperf_escape(r.status)}</span></td></tr>`).join("");
	const unrepliedRows = unreplied.map(r => `<tr><td><a class="hrperf-chat-link" href="/desk/whatsapp-hr-inbox?conversation=${encodeURIComponent(r.session)}">${hrperf_escape(r.session)}</a></td><td>${hrperf_escape(r.user)}</td><td>${hrperf_timestamp(r.first_message_at)}</td><td><span class="hrperf-status">${hrperf_escape(r.status)}</span></td><td><strong class="${r.status === "Closed" || r.status === "Expired" ? "" : "hrperf-danger"}">${hrperf_duration(r.age_minutes)}</strong></td></tr>`).join("");
	const grain = data.group_by === "day" ? __("Daily") : data.group_by === "month" ? __("Monthly") : __("Yearly");
	const trend = `<section class="hrperf-panel hrperf-trend-panel"><div class="hrperf-panel-head"><div><span class="hrperf-section-kicker">${__("ACTIVITY")}</span><h2>${__("Conversation trend")}</h2><p>${grain} · ${__("volume and outcomes across the selected period")}</p></div><div class="hrperf-legend"><span><i class="blue"></i>${__("Opened")}</span><span><i class="green"></i>${__("First replied")}</span><span><i class="violet"></i>${__("Resolved")}</span></div></div><div class="hrperf-chart">${trendMarkup}</div></section>`;
	const insight = `<section class="hrperf-panel"><div class="hrperf-panel-head"><div><span class="hrperf-section-kicker">${__("LIVE QUEUE")}</span><h2>${__("Waiting age")}</h2><p>${__("Unanswered conversations by time since the last employee message")}</p></div><span class="hrperf-live-count"><i class="fa fa-circle"></i> ${hrperf_number(s.open_waiting)} ${__("waiting")}</span></div><div class="hrperf-bands">${bandMarkup || ""}</div><div class="hrperf-insight-note"><i class="fa fa-info-circle"></i>${__("Delayed means a chat is awaiting an HR reply for at least 30 elapsed minutes.")}</div></section>`;
	const leaderboard = `<section class="hrperf-panel"><div class="hrperf-panel-head"><div><span class="hrperf-section-kicker">${__("TEAM PERFORMANCE")}</span><h2>${__("HR user overview")}</h2><p>${__("Workload, response rate and current queue by assigned user")}</p></div></div><div class="table-responsive"><table class="hrperf-table"><thead><tr><th>${__("HR user")}</th><th>${__("Chats")}</th><th>${__("First reply rate")}</th><th>${__("Median first reply")}</th><th>${__("Resolved")}</th><th>${__("Waiting")}</th><th>${__("Over 30 min")}</th></tr></thead><tbody>${userRows || `<tr><td colspan="7" class="hrperf-empty">${__("No performance records for this selection.")}</td></tr>`}</tbody></table></div><div class="hrperf-table-note">${__("Compare response speed alongside chat volume. User attribution follows the chat’s current assignee.")}</div></section>`;
	const detail = `<section class="hrperf-panel"><div class="hrperf-panel-head"><div><span class="hrperf-section-kicker">${__("NEEDS ATTENTION")}</span><h2>${__("Chats waiting for HR")}</h2><p>${__("Oldest unanswered conversations appear first")}</p></div><span class="hrperf-total-pill">${hrperf_number(s.open_waiting)} ${__("open")}</span></div><div class="table-responsive"><table class="hrperf-table"><thead><tr><th>${__("Chat")}</th><th>${__("Assigned user")}</th><th>${__("Status")}</th><th>${__("Waiting")}</th><th>${__("Priority")}</th></tr></thead><tbody>${waitingRows || `<tr><td colspan="5" class="hrperf-empty"><i class="fa fa-check-circle"></i> ${__("No open chats are waiting for a reply.")}</td></tr>`}</tbody></table></div></section>`;
	const replyDetails = `<div class="hrperf-grid hrperf-attention-grid"><section class="hrperf-panel"><div class="hrperf-panel-head"><div><span class="hrperf-section-kicker">${__("SLOW FIRST RESPONSE")}</span><h2>${__("Late replies")}</h2><p>${__("First HR reply took 30 minutes or more")}</p></div><span class="hrperf-total-pill late">${hrperf_number(s.late_replies)} ${__("chats")}</span></div><div class="table-responsive"><table class="hrperf-table"><thead><tr><th>${__("Chat")}</th><th>${__("Assigned user")}</th><th>${__("First message")}</th><th>${__("First HR reply")}</th><th>${__("Response time")}</th><th>${__("Status")}</th></tr></thead><tbody>${lateRows || `<tr><td colspan="6" class="hrperf-empty"><i class="fa fa-check-circle"></i> ${__("No late first replies in this period.")}</td></tr>`}</tbody></table></div>${lateReplies.length >= 100 ? `<div class="hrperf-table-note">${__("Showing the 100 slowest replies.")}</div>` : ""}</section><section class="hrperf-panel"><div class="hrperf-panel-head"><div><span class="hrperf-section-kicker">${__("NO HR RESPONSE RECORDED")}</span><h2>${__("Not replied")}</h2><p>${__("Chats with no recorded HR reply after the first employee message")}</p></div><span class="hrperf-total-pill late">${hrperf_number(s.unreplied)} ${__("chats")}</span></div><div class="table-responsive"><table class="hrperf-table"><thead><tr><th>${__("Chat")}</th><th>${__("Assigned user")}</th><th>${__("First message")}</th><th>${__("Status")}</th><th>${__("Age")}</th></tr></thead><tbody>${unrepliedRows || `<tr><td colspan="5" class="hrperf-empty"><i class="fa fa-check-circle"></i> ${__("Every chat has a recorded HR reply.")}</td></tr>`}</tbody></table></div>${unreplied.length >= 100 ? `<div class="hrperf-table-note">${__("Showing the 100 oldest chats without a reply.")}</div>` : ""}</section></div>`;
	const period = `<details class="hrperf-panel hrperf-details"><summary><span><span class="hrperf-section-kicker">${__("DETAILED BREAKDOWN")}</span><strong>${__("Performance by period and user")}</strong></span><i class="fa fa-chevron-down"></i></summary><div class="table-responsive"><table class="hrperf-table"><thead><tr><th>${__("Period")}</th><th>${__("HR user")}</th><th>${__("Chats")}</th><th>${__("Replied")}</th><th>${__("Reply rate")}</th><th>${__("Median first reply")}</th><th>${__("Average first reply")}</th><th>${__("Resolved")}</th></tr></thead><tbody>${periodRows || `<tr><td colspan="8" class="hrperf-empty">${__("No chats found for this period.")}</td></tr>`}</tbody></table></div></details>`;
	body.find(".hrperf-content").html(`<div class="hrperf-grid">${trend}${insight}</div>${leaderboard}${detail}${replyDetails}${period}<footer class="hrperf-footnote"><i class="fa fa-info-circle"></i>${__("First reply is measured from the first inbound message to the first HR outbound message recorded for the chat. Late means 30 or more elapsed minutes. Not replied means no HR Agent reply is recorded. Response times do not exclude off-hours.")}</footer>`);
}

function hrperf_trend_svg(rows) {
	if (!rows.length) return `<div class="hrperf-empty-chart">${__("No activity in the selected period")}</div>`;
	const w = 900, h = 250, left = 34, right = 16, top = 14, bottom = 38;
	const max = Math.max(1, ...rows.flatMap(r => [r.chats, r.replied, r.resolved]));
	const plotW = w - left - right, plotH = h - top - bottom;
	const x = i => left + (rows.length === 1 ? plotW / 2 : i * plotW / (rows.length - 1));
	const y = v => top + plotH - Number(v || 0) * plotH / max;
	const series = [["chats", "#4788f5"], ["replied", "#20a779"], ["resolved", "#8664d8"]];
	const grid = [0, 0.5, 1].map(t => `<line x1="${left}" x2="${w-right}" y1="${top + plotH * t}" y2="${top + plotH * t}" stroke="#edf1f5"/><text x="${left-10}" y="${top + plotH * t + 4}" text-anchor="end" fill="#94a0ae" font-size="10">${Math.round(max * (1-t))}</text>`).join("");
	const lines = series.map(([key, color]) => `<polyline fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${rows.map((r,i) => `${x(i)},${y(r[key])}`).join(" ")}"/>${rows.map((r,i) => `<circle cx="${x(i)}" cy="${y(r[key])}" r="3.5" fill="white" stroke="${color}" stroke-width="2"><title>${hrperf_escape(r.period)} · ${r[key]}</title></circle>`).join("")}`).join("");
	const labels = rows.map((r,i) => (rows.length <= 12 || i === 0 || i === rows.length-1 || i % Math.ceil(rows.length/6) === 0) ? `<text x="${x(i)}" y="${h-10}" text-anchor="middle" fill="#8491a0" font-size="10">${hrperf_escape(r.period.slice(5) || r.period)}</text>` : "").join("");
	return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${__("Trend chart for chats, replies and resolutions")}">${grid}${lines}${labels}</svg>`;
}
