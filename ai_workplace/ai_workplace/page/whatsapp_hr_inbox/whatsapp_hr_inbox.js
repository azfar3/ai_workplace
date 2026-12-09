frappe.pages["whatsapp-hr-inbox"].on_page_load = function (wrapper) {
	frappe.require("/assets/ai_workplace/css/whatsapp_hr_inbox.css", function () {
		frappe.ui.make_app_page({
			parent: wrapper,
			title: __("WhatsApp HR Inbox"),
			single_column: true,
		});
		const page = wrapper.page;
		if (page?.page_actions?.length) {
			page.page_actions.hide();
		}
		frappe.whatsapp_hr_inbox.make(page);
	});
};

frappe.pages["whatsapp-hr-inbox"].on_page_show = function (wrapper) {
	if (frappe.whatsapp_hr_inbox) {
		const search_str = window.location.search || (window.location.hash.includes("?") ? window.location.hash.split("?")[1] : "");
		const url_params = new URLSearchParams(search_str);
		const target_conv = url_params.get("conversation");
		if (target_conv && target_conv !== frappe.whatsapp_hr_inbox.current_session) {
			frappe.whatsapp_hr_inbox.load_session(target_conv);
		}
	}
};

const EMOJI_CATEGORIES = {
	"smileys": {
		"name": "Smileys & Emotion",
		"icon": "😀",
		"list": [
			"😀",
			"😃",
			"😄",
			"😁",
			"😆",
			"😅",
			"😂",
			"🤣",
			"🥲",
			"🥹",
			"😊",
			"😇",
			"🙂",
			"��",
			"😉",
			"😌",
			"😍",
			"🥰",
			"😘",
			"😗",
			"😙",
			"😚",
			"😋",
			"😛",
			"😜",
			"🤪",
			"😝",
			"🤑",
			"🤗",
			"🤭",
			"🤫",
			"🤔",
			"🫡",
			"🤐",
			"🤨",
			"😐",
			"😑",
			"��",
			"🫥",
			"😏",
			"😒",
			"🙄",
			"😬",
			"🤥",
			"😔",
			"😪",
			"🤤",
			"😴",
			"😷",
			"🤒",
			"🤕",
			"🤢",
			"🤮",
			"🤧",
			"🥵",
			"🥶",
			"🥴",
			"😵",
			"🤯",
			"🤠",
			"🥳",
			"🥸",
			"😎",
			"🤓",
			"🧐",
			"😕",
			"🫤",
			"😟",
			"🙁",
			"😮",
			"😯",
			"😲",
			"😳",
			"🥺",
			"😦",
			"😧",
			"😨",
			"😰",
			"😥",
			"😢",
			"😭",
			"😱",
			"😖",
			"😣",
			"😞",
			"😓",
			"😩",
			"😫",
			"🥱",
			"😤",
			"😡",
			"😠",
			"🤬",
			"😈",
			"👿",
			"💀",
			"☠️",
			"💩",
			"🤡",
			"👹",
			"👺",
			"👻",
			"👽",
			"👾",
			"🤖"
		]
	},
	"gestures": {
		"name": "People & Gestures",
		"icon": "👋",
		"list": [
			"👋",
			"🤚",
			"🖐️",
			"✋",
			"🖖",
			"🫱",
			"🫲",
			"🫳",
			"🫴",
			"👌",
			"🤌",
			"🤏",
			"✌️",
			"🤞",
			"��",
			"🤟",
			"🤘",
			"🤙",
			"👈",
			"👉",
			"👆",
			"🖕",
			"👇",
			"☝️",
			"👍",
			"👎",
			"✊",
			"👊",
			"🤛",
			"🤜",
			"👏",
			"🙌",
			"🫶",
			"👐",
			"🤲",
			"🤝",
			"🙏",
			"✍️",
			"💅",
			"🤳",
			"💪",
			"🦾",
			"🦵",
			"🦿",
			"🦶",
			"👂",
			"��",
			"🧠",
			"🫀",
			"🫁",
			"🦴",
			"👀",
			"👁️",
			"👄",
			"👶",
			"🧒",
			"👦",
			"👧",
			"🧑",
			"👱",
			"👨",
			"🧔",
			"👩",
			"🧓",
			"👴",
			"👵",
			"🧑‍⚕️",
			"👨‍⚕️",
			"👩‍⚕️",
			"🧑‍🎓",
			"👨‍🎓",
			"👩‍🎓",
			"🧑‍💼",
			"👨‍💼",
			"👩‍💼",
			"🧑‍💻",
			"👨‍💻",
			"👩‍💻",
			"🙋‍♂️",
			"��‍♀️",
			"🙆‍♂️",
			"🙆‍♀️",
			"🙇‍♂️",
			"🙇‍♀️",
			"🤦‍♂️",
			"🤦‍♀️",
			"🤷‍♂️",
			"🤷‍♀️"
		]
	},
	"animals": {
		"name": "Animals & Nature",
		"icon": "🐶",
		"list": [
			"🐶",
			"🐱",
			"🐭",
			"🐹",
			"🐰",
			"🦊",
			"🐻",
			"🐼",
			"🐻‍❄️",
			"🐨",
			"🐯",
			"🦁",
			"🐮",
			"🐷",
			"🐽",
			"🐸",
			"🐵",
			"🙈",
			"🙉",
			"🙊",
			"🐒",
			"🐔",
			"🐧",
			"🐦",
			"🐤",
			"🐣",
			"🐥",
			"🦆",
			"🦅",
			"🦉",
			"🦇",
			"🐺",
			"🐗",
			"🐴",
			"🦄",
			"🐝",
			"🪱",
			"🐛",
			"🦋",
			"🐌",
			"🐞",
			"🐜",
			"🪰",
			"🪲",
			"🪳",
			"🦟",
			"🦗",
			"🕷️",
			"🕸️",
			"🦂",
			"🐢",
			"🐍",
			"��",
			"🦕",
			"🐙",
			"🦑",
			"🦐",
			"🦞",
			"🐡",
			"��",
			"🐟",
			"🐬",
			"🐳",
			"🐋",
			"🦈",
			"🦭",
			"🐊",
			"🐅",
			"🐆",
			"🦓",
			"🦍",
			"🦧",
			"🐘",
			"🦛",
			"🦏",
			"🐪",
			"🐫",
			"🦒",
			"🦘",
			"🦬",
			"🐃",
			"🐂",
			"🐄",
			"��",
			"🐖",
			"🐏",
			"🐑",
			"🦙",
			"🐐",
			"🦌",
			"🐕",
			"🐩",
			"🦮",
			"🐕‍🦺",
			"🐈",
			"🐈‍⬛",
			"🐓",
			"🦃",
			"🦚",
			"🦜",
			"🦢",
			"🦩",
			"🕊️",
			"🐇",
			"🦝",
			"��",
			"🦡",
			"🦦",
			"🦥",
			"🐁",
			"🐀",
			"🐿️",
			"🦔",
			"🐾",
			"🐉",
			"🐲",
			"🌵",
			"🎄",
			"🌲",
			"🌳",
			"🌴",
			"🌱",
			"🌿",
			"☘️",
			"🍀",
			"🎍",
			"🪴",
			"🎋",
			"🍃",
			"🍂",
			"🍁",
			"🍄",
			"🌾",
			"💐",
			"🌷",
			"🌹",
			"🥀",
			"🌺",
			"🌸",
			"🌼",
			"🌻",
			"🌞",
			"🌝",
			"🌛",
			"🌜",
			"🌚",
			"🌕",
			"🌖",
			"🌗",
			"🌘",
			"🌑",
			"🌒",
			"🌓",
			"🌔",
			"🌙",
			"🌎",
			"🌍",
			"🌏",
			"🪐",
			"💫",
			"⭐️",
			"🌟",
			"✨",
			"⚡️",
			"☄️",
			"💥",
			"🔥",
			"🌪️",
			"��",
			"☀️",
			"🌤️",
			"⛅️",
			"🌥️",
			"☁️",
			"🌦️",
			"🌧️",
			"🌩️",
			"🌨️",
			"❄️",
			"☃️",
			"⛄️",
			"🌬️",
			"💨",
			"��",
			"💦",
			"☔️",
			"☂️",
			"🌊"
		]
	},
	"food": {
		"name": "Food & Drink",
		"icon": "🍔",
		"list": [
			"🍏",
			"🍎",
			"🍐",
			"🍊",
			"🍋",
			"🍌",
			"🍉",
			"🍇",
			"🍓",
			"🫐",
			"🍈",
			"🍒",
			"🍑",
			"🥭",
			"🍍",
			"🥥",
			"🥝",
			"🍅",
			"🥑",
			"🥦",
			"🥬",
			"🥒",
			"🌶️",
			"🫑",
			"🌽",
			"🥕",
			"🫒",
			"🧄",
			"🧅",
			"🥔",
			"��",
			"🥐",
			"🥯",
			"🍞",
			"🥖",
			"🥨",
			"🧀",
			"🥚",
			"🍳",
			"🧈",
			"🥞",
			"🧇",
			"🥓",
			"🥩",
			"🍗",
			"🍖",
			"🌭",
			"🍔",
			"🍟",
			"🍕",
			"🫓",
			"🥪",
			"🥙",
			"🧆",
			"��",
			"🌯",
			"🫔",
			"🥗",
			"🥘",
			"🫕",
			"🍝",
			"🍜",
			"🍲",
			"🍛",
			"🍣",
			"🍱",
			"🥟",
			"🦪",
			"🦐",
			"🦞",
			"🍡",
			"🍧",
			"🍨",
			"🍦",
			"🥧",
			"🧁",
			"🍰",
			"🎂",
			"🍮",
			"🍭",
			"🍬",
			"🍫",
			"🍿",
			"🍩",
			"🍪",
			"��",
			"🥜",
			"🍯",
			"🥛",
			"☕️",
			"🫖",
			"🍵",
			"🧃",
			"🥤",
			"🧋",
			"🍶",
			"🍺",
			"🍻",
			"🥂",
			"🍷",
			"🥃",
			"🍸",
			"🍹",
			"🧉",
			"🍾",
			"🧊",
			"🍴",
			"🍽️",
			"🥣",
			"🥡",
			"🥢"
		]
	},
	"travel": {
		"name": "Travel & Places",
		"icon": "🚗",
		"list": [
			"🚗",
			"🚕",
			"🚙",
			"🚌",
			"🛺",
			"🏎️",
			"🚓",
			"🚑",
			"��",
			"🚐",
			"🛻",
			"🚚",
			"🚛",
			"🚜",
			"🦯",
			"🦽",
			"🦼",
			"🛵",
			"🏍️",
			"🚨",
			"🚔",
			"🚘",
			"🚖",
			"🛞",
			"🚲",
			"🛴",
			"🛹",
			"🛼",
			"🚏",
			"🛣️",
			"🛤️",
			"��️",
			"⛽️",
			"🚥",
			"🚦",
			"🛑",
			"🚧",
			"⚓️",
			"⛵️",
			"🚣‍♂️",
			"🚤",
			"🛳️",
			"⚙️",
			"🚢",
			"✈️",
			"🛫",
			"🛬",
			"🪂",
			"💺",
			"🚁",
			"🚟",
			"🚀",
			"🛸",
			"🛰️",
			"��",
			"⌛️",
			"⏳",
			"⌚️",
			"⏰",
			"⏱️",
			"<ctrl42>",
			"🕰️",
			"🌡️",
			"🌋",
			"🏔️",
			"⛰️",
			"🏕️",
			"🏖️",
			"🏜️",
			"🏝️",
			"🏞️",
			"🏟️",
			"🏛️",
			"🏗️",
			"🧱",
			"🪨",
			"🪵",
			"🛖",
			"🏘️",
			"🏚️",
			"🏠",
			"🏡",
			"🏢",
			"��",
			"🏤",
			"🏥",
			"🏦",
			"🏨",
			"🏩",
			"🏪",
			"🏫",
			"🏬",
			"🏭",
			"🏯",
			"🏰",
			"💒",
			"🗼",
			"🗽",
			"⛪️",
			"🕌",
			"🛕",
			"🕍",
			"⛩️",
			"🕋"
		]
	},
	"workplace": {
		"name": "Work, Objects & HR",
		"icon": "💼",
		"list": [
			"💼",
			"📋",
			"📌",
			"📍",
			"📁",
			"📂",
			"📄",
			"📑",
			"📊",
			"📈",
			"📉",
			"📆",
			"📅",
			"📇",
			"📝",
			"✏️",
			"✒️",
			"🖊️",
			"🖋️",
			"🖍️",
			"🖌️",
			"🔍",
			"🔎",
			"🔏",
			"🔐",
			"🔒",
			"🔓",
			"✉️",
			"📧",
			"📨",
			"📩",
			"📤",
			"📥",
			"📦",
			"📫",
			"📪",
			"📬",
			"📭",
			"📮",
			"📯",
			"📜",
			"📰",
			"🗞️",
			"📑",
			"🔖",
			"🏷️",
			"💰",
			"🪙",
			"💴",
			"💵",
			"💶",
			"💷",
			"💸",
			"💳",
			"🧾",
			"💻",
			"🖥️",
			"🖨️",
			"⌨️",
			"🖱️",
			"🖲️",
			"💽",
			"💾",
			"💿",
			"📀",
			"🧮",
			"🎥",
			"🎬",
			"📽️",
			"📺",
			"📷",
			"📸",
			"📹",
			"📼",
			"📞",
			"☎️",
			"📟",
			"📠",
			"📱",
			"📲",
			"🏢",
			"🏥",
			"🏦",
			"⏰",
			"⏱️",
			"💡",
			"🕯️",
			"🧯",
			"🛢️",
			"🔑",
			"🗝️",
			"🔨",
			"🪓",
			"⛏️",
			"⚒️",
			"🛠️",
			"🗡️",
			"⚔️",
			"🛡️",
			"🔧",
			"🪛",
			"⚙️",
			"🗜️",
			"⚖️",
			"🦯",
			"🔗",
			"⛓️",
			"🪝",
			"🧰",
			"🧲",
			"🪜",
			"🩺",
			"🩹",
			"💉",
			"🩸",
			"💊",
			"🧫",
			"🧪",
			"🧬",
			"🔬",
			"🔭",
			"📡"
		]
	},
	"hearts": {
		"name": "Hearts & Symbols",
		"icon": "❤️",
		"list": [
			"❤️",
			"🧡",
			"💛",
			"💚",
			"💙",
			"💜",
			"🖤",
			"🤍",
			"🤎",
			"💔",
			"❣️",
			"💕",
			"💞",
			"💓",
			"💗",
			"💖",
			"💘",
			"💝",
			"💟",
			"☮️",
			"✝️",
			"☪️",
			"🕉️",
			"☸️",
			"✡️",
			"🔯",
			"🕎",
			"☯️",
			"☦️",
			"🛐",
			"<ctrl42>",
			"♈️",
			"♉️",
			"♊️",
			"♋️",
			"♌️",
			"<ctrl42>",
			"♎️",
			"♏️",
			"🏹",
			"♑️",
			"♒️",
			"<ctrl42>",
			"🔀",
			"🔁",
			"🔂",
			"▶️",
			"⏩",
			"⏭️",
			"⏯️",
			"◀️",
			"⏪",
			"⏮️",
			"🔼",
			"⏫",
			"🔽",
			"⏬",
			"⏸️",
			"⏹️",
			"⏺️",
			"⏏️",
			"🎦",
			"♀️",
			"♂️",
			"⚧️",
			"✖️",
			"➕",
			"➖",
			"➗",
			"♾️",
			"‼️",
			"⁉️",
			"❓",
			"❗",
			"〰️",
			"💱",
			"💲",
			"⚕️",
			"♻️",
			"⚜️",
			"🔱",
			"📛",
			"🔰",
			"⭕️",
			"✅",
			"☑️",
			"✔️",
			"❌",
			"❎",
			"➰",
			"➿",
			"〽️",
			"✳️",
			"✴️",
			"❇️",
			"©️",
			"®️",
			"™️",
			"💯",
			"📌",
			"🔴",
			"🟠",
			"🟡",
			"🟢",
			"🔵",
			"🟣",
			"⚫️",
			"⚪️",
			"🟤"
		]
	},
	"flags": {
		"name": "Flags",
		"icon": "🚩",
		"list": [
			"🚩",
			"🏳️",
			"🏴",
			"🏴‍☠️",
			"🏁",
			"🇵🇰",
			"🇸🇦",
			"🇦🇪",
			"🇬🇧",
			"🇨🇦",
			"🇦🇺",
			"🇹🇷",
			"🇶🇦",
			"🇰🇼",
			"🇴🇲",
			"🇧🇭",
			"🇪🇬",
			"🇯🇵",
			"🇨🇳",
			"🇩🇪",
			"🇫🇷",
			"🇮🇹",
			"🇪🇸",
			"🇧🇷",
			"🇿🇦", ,
			"🇮🇩",
			"🇸🇬"
		]
	}
};

const STICKER_PACKS = {
	hr_office: {
		name: "HR & Office",
		icon: "💼",
		list: [
			{ id: "stk_approved", title: "APPROVED", label: "✅ APPROVED", color: "#008069", bg: "#e7fce3" },
			{ id: "stk_under_review", title: "UNDER REVIEW", label: "⏳ UNDER REVIEW", color: "#b38600", bg: "#fff8e6" },
			{ id: "stk_rejected", title: "REJECTED", label: "❌ REJECTED", color: "#c0392b", bg: "#ffeaea" },
			{ id: "stk_salary", title: "PAYROLL OK", label: "💵 PAYROLL PROCESSED", color: "#27ae60", bg: "#e8f8f5" },
			{ id: "stk_attendance", title: "ATTENDANCE OK", label: "⏱️ ATTENDANCE LOGGED", color: "#2980b9", bg: "#ebf5fb" },
			{ id: "stk_leave", title: "LEAVE GRANTED", label: "🌴 LEAVE SANCTIONED", color: "#8e44ad", bg: "#f4ecf7" }
		]
	},
	reactions: {
		name: "Reactions & Praise",
		icon: "👍",
		list: [
			{ id: "stk_thumbs_up", title: "GREAT JOB!", label: "👍 GREAT JOB!", color: "#008069", bg: "#e7fce3" },
			{ id: "stk_thank_you", title: "THANK YOU!", label: "🙏 THANK YOU!", color: "#2980b9", bg: "#ebf5fb" },
			{ id: "stk_welcome", title: "WELCOME ABOARD!", label: "🎉 WELCOME ABOARD!", color: "#8e44ad", bg: "#f4ecf7" },
			{ id: "stk_noted", title: "NOTED BY HR", label: "📝 NOTED BY HR", color: "#34495e", bg: "#eaeded" },
			{ id: "stk_resolved", title: "RESOLVED", label: "✅ ISSUE RESOLVED", color: "#27ae60", bg: "#e8f8f5" },
			{ id: "stk_star", title: "STAR PERFORMER", label: "⭐ STAR PERFORMER", color: "#d35400", bg: "#fef5e7" }
		]
	},
	greetings: {
		name: "Greetings",
		icon: "👋",
		list: [
			{ id: "stk_good_morning", title: "GOOD MORNING", label: "☀️ GOOD MORNING!", color: "#f39c12", bg: "#fef9e7" },
			{ id: "stk_good_afternoon", title: "GOOD AFTERNOON", label: "🌤️ GOOD AFTERNOON!", color: "#e67e22", bg: "#fdf2e9" },
			{ id: "stk_have_a_nice_day", title: "HAVE A GREAT DAY", label: "😊 HAVE A GREAT DAY!", color: "#16a085", bg: "#e8f8f5" },
			{ id: "stk_aslam", title: "ASSALAM-O-ALAIKUM", label: "🤝 ASSALAM-O-ALAIKUM", color: "#008069", bg: "#e7fce3" }
		]
	}
};

const GIF_COLLECTIONS = {
	all: {
		name: "All GIFs",
		icon: "🎬",
		list: [
			{ id: "gif_thanks", title: "Thank You", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExcG5sdXoxbHRicXRrczlybHptb3VwZjh3NjdxdHRvZzVsNzJndmJmdCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/3o6Zt6KHxJTbXCnSvu/giphy.gif" },
			{ id: "gif_welcome", title: "Welcome Aboard", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExeGJ0eWdkeTB4ZHdyYjlsYXk5eWRudnhzMDJtdWZxbjdwYmsyZGpmdCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/dZA2n7pA8o2781b0aV/giphy.gif" },
			{ id: "gif_clap", title: "Great Work / Applause", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExeHdwZnkyeGRucW9mYnU5b3hpeTB0NmkyejRndmY2ZTZubzljbnFkcyZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/g9582DNuQppxC/giphy.gif" },
			{ id: "gif_thumbsup", title: "Thumbs Up", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExeWJtcGVqZXc4dzg4d3QxcnFvaHBldWZqdmpraGZtNzN4Nm8wMms4bCZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/111ebonMs90YLu/giphy.gif" },
			{ id: "gif_yes", title: "Approved!", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExOHp1bHptcTV6MWYydXNlZmQzcnpwb2I1NzZ1YjQzMWNiaHkxbG96NiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/n1mNS67y85vQM/giphy.gif" },
			{ id: "gif_working", title: "Working On It", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExMzlrdXk3Zml1anphMnpyamEzbXZ6ODQxdGtwbWNmMnVvbmlucXB3YiZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/JIX9t2j0ZTN9S/giphy.gif" },
			{ id: "gif_goodjob", title: "Awesome Job", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExdW4wbzY3NnBvOWl0YXZuZHVyZ3U3eXJwdzcyemIxbjAydm1iMjEwaSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/l0IykG0AMyVJfHvvG/giphy.gif" },
			{ id: "gif_bye", title: "Goodbye / Have a nice day", url: "https://media.giphy.com/media/v1.Y2lkPTc5MGI3NjExcDhvdnVrdnV6ZTZudWV2OWpjdWVxNGw3cXp6Mnk4NnpxNDVsaG8xYSZlcD12MV9pbnRlcm5hbF9naWZfYnlfaWQmY3Q9Zw/m9eG1qVjvNVP3MqdRJ/giphy.gif" }
		]
	}
};

frappe.whatsapp_hr_inbox = {
	current_filter: "mine",
	current_session: null,
	_session_data: null,
	_thread_message_ids: new Set(),
	_thread_content_keys: new Set(),
	_poll_timer: null,
	_last_thread_len: 0,
	_refresh_generation: 0,
	_refreshing_session: false,
	_audio_context: null,
	_audio_unlocked: false,
	_last_queue_sound: null,
	_played_sound_ids: new Set(),
	is_assigned_only: false,
	is_main_hr: false,

	make(page) {
		this.page = page;
		this.wrapper = $(`
			<div class="wa-inbox">
				<aside class="wa-sidebar">
					<div class="wa-sidebar-header">
						<span class="wa-live-dot"></span>${__("WhatsApp HR Inbox")}
						<button class="wa-push-btn hidden p-0" aria-label="${__('Enable notifications and sounds')}" title="${__('Enable notifications and sounds')}" style="background: none; border: none; cursor: pointer; float: right; color: #54656f; display: inline-flex; align-items: center; justify-content: center;"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg></button>
					</div>
					<div class="wa-filters">
						<button class="wa-filter-btn active" data-filter="mine">${__("Active")} <span class="wa-tab-badge wa-tab-badge-mine hidden"></span></button>
						<button class="wa-filter-btn" data-filter="queue">${__("Queue")} <span class="wa-tab-badge wa-tab-badge-queue hidden"></span></button>
						<button class="wa-filter-btn" data-filter="closed">${__("Closed")} <span class="wa-tab-badge wa-tab-badge-closed hidden"></span></button>
						<button class="wa-filter-btn" data-filter="all">${__("All")} <span class="wa-tab-badge wa-tab-badge-all hidden"></span></button>
					</div>
					<div class="wa-search-bar">
						<div class="wa-search-input-wrap">
							<span class="wa-search-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg></span>
							<input type="text" class="wa-chat-search-input" placeholder="${__("Search chats...")}">
							<button type="button" class="wa-search-clear-btn hidden" title="${__("Clear search")}"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg></button>
						</div>
					</div>
					<div class="wa-chat-list"></div>
				</aside>
				<main class="wa-chat-panel">
					<header class="wa-chat-header">
						<button type="button" class="wa-back-btn" title="${__("Back")}" aria-label="${__("Back to chats")}">
							<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor"><path d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z"/></svg>
						</button>
						<div class="wa-avatar hr-inbox-avatar">?</div>
						<div class="wa-chat-header-info">
							<div class="wa-chat-header-name-row">
								<div class="wa-chat-header-name hr-inbox-title">${__("Select a chat")}</div>
							</div>
							<div class="wa-chat-header-sub hr-inbox-subtitle">${__("Pick a conversation from the list")}</div>
						</div>
						<div class="wa-chat-header-actions"></div>
					</header>
					<div class="wa-banner hidden"></div>
					<div class="wa-messages">
						<div class="wa-empty">
							<div class="wa-empty-icon">
								<svg viewBox="0 0 24 24" width="60" height="60" fill="none" stroke="#008069" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.85;">
									<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
									<path d="M8 10h8"/>
									<path d="M8 14h5"/>
								</svg>
							</div>
							<div class="wa-empty-title">${__("WhatsApp HR Live Chat")}</div>
							<div class="wa-empty-sub">${__("Select a chat to view messages. New WhatsApp messages appear here automatically.")}</div>
						</div>
					</div>
					<button type="button" class="wa-scroll-bottom-btn hidden" title="${__("Scroll to bottom")}" aria-label="${__("Scroll to bottom")}">
						<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z"/></svg>
						<span class="wa-scroll-bottom-badge hidden"></span>
					</button>
					<footer class="wa-compose">
						<div class="wa-emoji-picker hidden">
							<div class="wa-picker-top-tabs">
								<button type="button" class="wa-picker-tab-btn active" data-mode="emoji" title="${__("Emojis")}">😀 ${__("Emojis")}</button>
								<button type="button" class="wa-picker-tab-btn" data-mode="sticker" title="${__("Stickers")}">🏷️ ${__("Stickers")}</button>
								<button type="button" class="wa-picker-tab-btn" data-mode="gif" title="${__("GIFs")}">🎬 ${__("GIFs")}</button>
							</div>
							<div class="wa-emoji-categories"></div>
							<div class="wa-emoji-search-wrap">
								<input type="text" class="wa-emoji-search-input" placeholder="${__("Search emoji...")}">
							</div>
							<div class="wa-emoji-grid"></div>
						</div>
						<div class="wa-compose-box">
							<button class="wa-attach-btn" disabled title="${__("Attach file or image")}">
								<svg viewBox="0 0 24 24"><path d="M16.5 6v11.5a4 4 0 0 1-8 0V5a2.5 2.5 0 0 1 5 0v10.5a1 1 0 0 1-2 0V6h-1.5v9.5a2.5 2.5 0 0 0 5 0V5a4 4 0 0 0-8 0v12.5a5.5 5.5 0 0 0 11 0V6H16.5z"/></svg>
							</button>
							<button class="wa-emoji-btn" disabled title="${__("Insert Emoji")}">
								<svg viewBox="0 0 24 24"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm3.5-9c.83 0 1.5-.67 1.5-1.5S16.33 8 15.5 8 14 8.67 14 9.5s.67 1.5 1.5 1.5zm-7 0c.83 0 1.5-.67 1.5-1.5S9.33 8 8.5 8 7 8.67 7 9.5 7.67 11 8.5 11zm3.5 6.5c2.33 0 4.31-1.46 5.11-3.5H6.89c.8 2.04 2.78 3.5 5.11 3.5z"/></svg>
							</button>
							<textarea rows="1" placeholder="${__("Type a message")}" disabled></textarea>
							<button class="wa-send-btn" disabled title="${__("Send")}">
								<svg viewBox="0 0 24 24"><path d="M1.101 21.757L23.8 12.029 1.101 2.3l.011 7.912 13.623 1.816-13.623 1.817-.011 7.912z"/></svg>
							</button>
							<button class="wa-mic-btn" disabled title="${__("Record Voice Message")}">
								<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.39-.9.88 0 2.76-2.24 5.01-5.01 5.01s-5.01-2.25-5.01-5.01c0-.49-.41-.88-.9-.88s-.88.39-.88.88c0 3.16 2.45 5.76 5.54 6.13V20h-3v2h7.82v-2h-3v-1.99c3.09-.37 5.54-2.97 5.54-6.13 0-.49-.4-.88-.89-.88z"/></svg>
							</button>
						</div>
					</footer>
				</main>
			</div>
		`).appendTo(page.main);

		// Synchronize theme with Frappe App theme (Light or Dark)
		this.sync_theme();

		page.main.addClass("wa-inbox-page");
		if (page.wrapper) {
			page.wrapper.addClass("wa-inbox-page-wrapper");
		}

		this.list_el = this.wrapper.find(".wa-chat-list");
		this.messages_el = this.wrapper.find(".wa-messages");
		this.banner_el = this.wrapper.find(".wa-banner");
		this.scroll_bottom_btn = this.wrapper.find(".wa-scroll-bottom-btn");
		this.scroll_bottom_badge = this.wrapper.find(".wa-scroll-bottom-badge");
		this.compose_el = this.wrapper.find(".wa-compose textarea");
		this.send_btn = this.wrapper.find(".wa-send-btn");
		this.mic_btn = this.wrapper.find(".wa-mic-btn");
		this.attach_btn = this.wrapper.find(".wa-attach-btn");
		this.emoji_btn = this.wrapper.find(".wa-emoji-btn");
		this.emoji_picker = this.wrapper.find(".wa-emoji-picker");
		this.title_el = this.wrapper.find(".hr-inbox-title");
		this.subtitle_el = this.wrapper.find(".hr-inbox-subtitle");
		this.avatar_el = this.wrapper.find(".hr-inbox-avatar");
		this.actions_el = this.wrapper.find(".wa-chat-header-actions");
		this.back_btn = this.wrapper.find(".wa-back-btn");
		this.push_btn = this.wrapper.find(".wa-push-btn");
		this.search_input = this.wrapper.find(".wa-chat-search-input");
		this.search_clear_btn = this.wrapper.find(".wa-search-clear-btn");
		this.search_query = "";
		this.inbox_el = this.wrapper;

		this.init_mobile_nav();
		this._setup_push_sound_listener();
		this.init_push_notifications();

		this.search_input.on("input", (e) => {
			this.search_query = $(e.currentTarget).val().trim().toLowerCase();
			this.search_clear_btn.toggleClass("hidden", !this.search_query);
			this.apply_chat_search();
		});

		this.search_clear_btn.on("click", () => {
			this.search_input.val("");
			this.search_query = "";
			this.search_clear_btn.addClass("hidden");
			this.apply_chat_search();
		});

		this.wrapper.find(".wa-filter-btn").on("click", (e) => {
			this.current_filter = $(e.currentTarget).data("filter");
			this.wrapper.find(".wa-filter-btn").removeClass("active");
			$(e.currentTarget).addClass("active");
			if (this.is_mobile()) {
				this.show_mobile_list();
			}
			this.load_inbox();
		});

		// Attach scroll pagination for Sidebar Chat List
		this.list_el.on("scroll", () => {
			if (this._loading_chats || !this._has_more_chats) return;
			const el = this.list_el[0];
			if (el.scrollTop + el.clientHeight >= el.scrollHeight - 30) {
				this.load_more_chats();
			}
		});

		// Attach scroll pagination & floating scroll-to-bottom button
		this.messages_el.on("scroll", () => {
			const el = this.messages_el[0];
			if (el && el.scrollHeight - el.scrollTop - el.clientHeight > 120) {
				this.scroll_bottom_btn.removeClass("hidden");
			} else {
				this.scroll_bottom_btn.addClass("hidden");
			}

			if (this._loading_messages || !this._has_more_messages || !this.current_session) return;
			if (this.messages_el.scrollTop() <= 30) {
				this.load_older_messages();
			}
		});

		this.scroll_bottom_btn.on("click", () => {
			this.scroll_to_bottom(true);
			this.scroll_bottom_btn.addClass("hidden");
		});

		this.send_btn.on("click", () => this.send_reply());
		this.attach_btn.on("click", () => this.attach_file());
		this.mic_btn.on("click", () => this.toggle_voice_recording());
		this.emoji_btn.on("click", (e) => {
			e.stopPropagation();
			this.toggle_emoji_picker();
		});
		this.emoji_picker.on("click", (e) => e.stopPropagation());
		$(document).on("click", () => this.hide_emoji_picker());

		this.wrapper.find(".wa-picker-tab-btn").on("click", (e) => {
			this.picker_mode = $(e.currentTarget).data("mode");
			this.wrapper.find(".wa-picker-tab-btn").removeClass("active");
			$(e.currentTarget).addClass("active");
			this.wrapper.find(".wa-emoji-search-input").val("");
			this.render_picker_subcategories();
			this.render_picker_grid();
		});

		this.wrapper.find(".wa-emoji-search-input").on("input", (e) => {
			this.render_picker_grid($(e.currentTarget).val());
		});

		this.compose_el.on("keydown", (e) => {
			if (e.key === "Enter" && !e.shiftKey) {
				e.preventDefault();
				this.send_reply();
			}
		});
		this.compose_el.on("input", function () {
			this.style.height = "auto";
			this.style.height = Math.min(this.scrollHeight, 120) + "px";
		});

		this._realtime_handler = (payload) => this.on_realtime_update(payload);
		this._unlock_notification_audio();
		this._setup_realtime();

		$(window).on("beforeunload", () => this.stop_live_poll());

		frappe.call({
			method: "ai_workplace.api.hr_chat.get_user_access_info",
			callback: (res) => {
				if (res.message) {
					this.is_main_hr = res.message.is_main_hr === true;
					if (res.message.role_access === "Assigned HR User (View & Reply Assigned Only)") {
						this.is_assigned_only = true;
						this.current_filter = "mine";
						this.wrapper.find('.wa-filter-btn[data-filter="queue"]').hide();
						this.wrapper.find('.wa-filter-btn[data-filter="all"]').hide();
						this.wrapper.find(".wa-filter-btn").removeClass("active");
						this.wrapper.find('.wa-filter-btn[data-filter="mine"]').addClass("active");
					}
					if (res.message.is_system_manager || frappe.user_roles.includes("System Manager") || frappe.session.user === "Administrator") {
						this.is_system_manager = true;
					}
				}
				this.load_inbox();
				this.start_live_poll();
			},
			error: () => {
				if (frappe.user_roles.includes("System Manager") || frappe.session.user === "Administrator") {
					this.is_system_manager = true;
				}
				this.load_inbox();
				this.start_live_poll();
			},
		});
	},

	sync_theme() {
		var isDark = false;
		if (window.frappe && frappe.ui && typeof frappe.ui.is_dark === "function") {
			isDark = frappe.ui.is_dark();
		} else {
			var htmlTheme = document.documentElement.getAttribute("data-theme");
			var bodyTheme = document.body ? document.body.getAttribute("data-theme") : null;
			isDark = (htmlTheme === "dark" || bodyTheme === "dark" || $(document.body).hasClass("dark-mode"));
		}

		if (isDark) {
			this.wrapper.addClass("dark-theme");
		} else {
			this.wrapper.removeClass("dark-theme");
		}
	},

	is_mobile() {
		return window.matchMedia("(max-width: 991px)").matches;
	},

	show_mobile_list() {
		this.inbox_el.removeClass("wa-mobile-chat-open");
	},

	show_mobile_chat() {
		if (this.is_mobile()) {
			this.inbox_el.addClass("wa-mobile-chat-open");
		}
	},

	handle_viewport_change() {
		if (!this.is_mobile()) {
			this.inbox_el.removeClass("wa-mobile-chat-open");
		} else if (this.current_session) {
			this.inbox_el.addClass("wa-mobile-chat-open");
		}
	},

	init_mobile_nav() {
		if (this._mobile_nav_initialized) {
			return;
		}
		this._mobile_nav_initialized = true;
		this._mobile_mql = window.matchMedia("(max-width: 991px)");
		const on_change = () => this.handle_viewport_change();
		if (this._mobile_mql.addEventListener) {
			this._mobile_mql.addEventListener("change", on_change);
		} else if (this._mobile_mql.addListener) {
			this._mobile_mql.addListener(on_change);
		}
		this.back_btn.on("click", () => this.show_mobile_list());
		this.handle_viewport_change();
	},

	init_push_notifications() {
		if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
			return;
		}
		this.push_btn.removeClass("hidden");
		this.push_btn.prop("disabled", true);

		navigator.serviceWorker.register('/assets/ai_workplace/js/sw.js')
			.then(swReg => {
				this.swRegistration = swReg;
				return swReg.pushManager.getSubscription();
			})
			.then(subscription => {
				this.isSubscribed = !(subscription === null);
				this.push_btn.prop("disabled", false);
				this.update_push_btn_ui();
				if (!this.isSubscribed && window.Notification) {
					if (Notification.permission === "denied") {
						frappe.msgprint(__("Notifications are blocked for this site. Change this site’s notification permission in your browser settings, then reload the HR Inbox. Browser settings can’t be changed by the page."));
					} else {
						frappe.confirm(
							__("Enable desktop notifications and inbox sounds for new queue chats and active chat messages?"),
							() => this.toggle_push_subscription()
						);
					}
				}
			})
			.catch(err => {
				this.push_btn.prop("disabled", false);
				this.push_btn.attr("title", __("Notifications are unavailable in this browser"));
				console.error("Service Worker Error", err);
			});

		this.push_btn.on("click", () => this.toggle_push_subscription());
	},

	_setup_push_sound_listener() {
		if (!navigator.serviceWorker) return;
		if (this._push_sound_handler) {
			navigator.serviceWorker.removeEventListener("message", this._push_sound_handler);
		}
		this._push_sound_handler = (event) => {
			const data = event.data;
			if (!data || data.type !== "hr_chat_notification") return;
			this.play_notify(data.kind === "queue" ? "queue" : "message", data.conversation, data.notification_id);
		};
		navigator.serviceWorker.addEventListener("message", this._push_sound_handler);
	},

	update_push_btn_ui() {
		if (this.isSubscribed) {
			this.push_btn.css("opacity", "1");
			this.push_btn.addClass("enabled");
			this.push_btn.attr("title", __("Notifications enabled. Click to disable"));
			this.push_btn.attr("aria-label", __("Notifications enabled. Click to disable"));
		} else {
			this.push_btn.css("opacity", "0.5");
			this.push_btn.removeClass("enabled");
			this.push_btn.attr("title", __("Enable desktop notifications and inbox sounds"));
			this.push_btn.attr("aria-label", __("Enable desktop notifications and inbox sounds"));
		}
	},

	base64_url_to_uint8_array(base64UrlData) {
		const padding = '='.repeat((4 - base64UrlData.length % 4) % 4);
		const base64 = (base64UrlData + padding).replace(/\-/g, '+').replace(/_/g, '/');
		const rawData = window.atob(base64);
		const outputArray = new Uint8Array(rawData.length);
		for (let i = 0; i < rawData.length; ++i) {
			outputArray[i] = rawData.charCodeAt(i);
		}
		return outputArray;
	},

	toggle_push_subscription() {
		if (!this.swRegistration) {
			frappe.msgprint(__("Notifications are still initializing. Please try again in a moment."));
			return;
		}
		if (this.isSubscribed) {
			this.swRegistration.pushManager.getSubscription()
				.then(subscription => {
					if (subscription) {
						return subscription.unsubscribe().then(() => {
							frappe.call({
								method: "ai_workplace.api.notifications.unsubscribe",
								args: { endpoint: subscription.endpoint },
								callback: () => {
									this.isSubscribed = false;
									this.update_push_btn_ui();
									frappe.show_alert({ message: __("Desktop notifications disabled"), indicator: "blue" });
								}
							});
						});
					}
				});
		} else {
			if (!("Notification" in window)) {
				frappe.msgprint(__("This browser does not support desktop notifications."));
				return;
			}
			const subscribe = () => frappe.call({
				method: "ai_workplace.api.notifications.get_vapid_public_key",
				callback: (r) => {
					if (!r.message) {
						frappe.msgprint(__("Push notifications are not configured on the server."));
						return;
					}
					const applicationServerKey = this.base64_url_to_uint8_array(r.message);
					this.swRegistration.pushManager.subscribe({
						userVisibleOnly: true,
						applicationServerKey: applicationServerKey
					})
						.then(subscription => {
							const sub = JSON.parse(JSON.stringify(subscription));
							frappe.call({
								method: "ai_workplace.api.notifications.subscribe",
								args: {
									endpoint: sub.endpoint,
									p256dh: sub.keys.p256dh,
									auth: sub.keys.auth,
									user_agent: navigator.userAgent
								},
								callback: () => {
									this.isSubscribed = true;
									this.update_push_btn_ui();
									frappe.show_alert({ message: __("Desktop notifications enabled"), indicator: "green" });
								}
							});
						})
						.catch(err => {
							console.error("Failed to subscribe", err);
							if (Notification.permission === 'denied') {
								frappe.msgprint(__("Notification permission was denied."));
							}
						});
					}
			});
			if (Notification.permission === "granted") {
				subscribe();
			} else if (Notification.permission === "default") {
				// Browsers only allow this permission prompt after a user action.
				Notification.requestPermission().then((permission) => {
					if (permission === "granted") {
						subscribe();
					} else {
						frappe.msgprint(__("Allow notifications in your browser to receive chat alerts. The click also enables inbox sounds."));
					}
				});
			} else {
				frappe.msgprint(__("Notifications are blocked in your browser settings. Allow them for this site, then reload the HR Inbox."));
			}
		}
	},

	show_notification(payload, target_session) {
		const title = payload.display_title || payload.display_name || payload.wa_id || "WhatsApp Message";
		const body = payload.message || "📎 Media";
		const notif_id = `wa_notif_${payload.meta_message_id || Date.now()}`;

		if (localStorage.getItem(notif_id)) return;
		localStorage.setItem(notif_id, "1");
		setTimeout(() => localStorage.removeItem(notif_id), 10000);

		const safe_title = frappe.utils.escape_html(title);
		const safe_body = frappe.utils.escape_html(body);

		if (!document.hidden) {
			frappe.show_alert({
				message: `🟢 <b>${safe_title}</b><br>${safe_body}`,
				indicator: "green"
			}, 5);
		} else if (!this.isSubscribed && Notification.permission === "granted") {
			const n_title = `${title} (WhatsApp HR Inbox)`;
			const n = new Notification(n_title, {
				body: body,
				icon: "/assets/frappe/images/frappe-framework-logo.svg",
				tag: notif_id
			});
			n.onclick = () => {
				window.focus();
				if (frappe.get_route_str() !== "whatsapp-hr-inbox") {
					frappe.set_route("whatsapp-hr-inbox").then(() => {
						if (frappe.whatsapp_hr_inbox) {
							frappe.whatsapp_hr_inbox.load_session(target_session);
						}
					});
				} else {
					this.load_session(target_session);
				}
				n.close();
			};
		}
	},

	_setup_realtime() {
		const bind = () => {
			try {
				if (frappe.realtime?.socket) {
					frappe.realtime.socket.off("hr_chat_update", this._realtime_handler);
					frappe.realtime.socket.on("hr_chat_update", this._realtime_handler);
				}
				frappe.realtime.off("hr_chat_update", this._realtime_handler);
				frappe.realtime.on("hr_chat_update", this._realtime_handler);
			} catch (e) {
				console.warn("HR Inbox: realtime bind failed", e);
			}
		};

		if (frappe.realtime?.socket) {
			bind();
			try {
				frappe.realtime.socket.on("connect", () => {
					bind();
					this.start_live_poll();
					this.load_inbox(true);
				});
				frappe.realtime.socket.on("reconnect", () => {
					bind();
					this.start_live_poll();
					this.load_inbox(true);
				});
				frappe.realtime.socket.on("disconnect", () => {
					this.start_live_poll();
				});
			} catch (e) { }
		} else {
			if (typeof frappe.realtime.init === "function") {
				frappe.realtime.init();
			}
			setTimeout(() => {
				bind();
				this.start_live_poll();
			}, 500);
		}
	},

	on_realtime_update(payload) {
		if (!payload || typeof payload !== "object") return;

		const target_session = payload.name || payload.session_name || (payload.doc ? payload.doc.name : null);
		if (!target_session) return;
		if (payload.should_play_sound && ["session_opened", "queued", "inbound_message"].includes(payload.event)) {
			const kind = payload.notification_kind === "queue" ? "queue" : "message";
			this.play_notify(kind, target_session, payload.notification_id);
		}

		// 1. Update tab indicators using tab_counts snapshot if provided
		if (payload.tab_counts) {
			this.update_tab_indicators(payload.tab_counts);
		} else {
			this.update_tab_indicators();
		}

		// 2. Incremental update/re-ordering for sidebar conversation list
		this.sync_sidebar_item(payload);

		// 3. Handle live update for currently open active session
		if (this.current_session && target_session === this.current_session) {
			if (payload.event === "session_read") {
				this.clear_current_session_unread();
			} else if (payload.event === "inbound_message" && (payload.message || payload.media_file)) {
				this.append_thread_message({
					direction: "Inbound",
					message: payload.message,
					sender_type: "Employee",
					timestamp: payload.timestamp || frappe.datetime.now_datetime(),
					meta_message_id: payload.meta_message_id || "",
					message_type: payload.message_type || "text",
					media_file: payload.media_file || "",
				});
				this._update_compose_from_payload(payload);

				// Automatically mark session read since agent is viewing this chat
				this.mark_session_read_remote(this.current_session);
			} else if (payload.event === "outbound_message" && (payload.message || payload.media_file)) {
				this.append_thread_message({
					direction: "Outbound",
					message: payload.message,
					sender_type: "HR Agent",
					timestamp: payload.timestamp || frappe.datetime.now_datetime(),
					meta_message_id: payload.meta_message_id || "",
					name: payload.log_name || "",
					delivery_status: payload.delivery_status || "Sent",
					status: payload.success === false ? "Failed" : "Sent",
					message_type: payload.message_type || "text",
					media_file: payload.media_file || "",
				});
			} else if (payload.event === "delivery_status_update") {
				this.update_message_delivery(payload);
			}

			// Handle status & header/action updates for open chat view
			if (payload.status) {
				if (!this._session_data) this._session_data = {};
				this._session_data.status = payload.status;
				if (payload.assigned_to !== undefined) this._session_data.assigned_to = payload.assigned_to;
				if (payload.assigned_to_name !== undefined) this._session_data.assigned_to_name = payload.assigned_to_name;
				if (payload.can_reply !== undefined) this._session_data.can_reply = payload.can_reply;
				if (payload.can_reply_reason !== undefined) this._session_data.can_reply_reason = payload.can_reply_reason;
				this.render_actions(this._session_data);
				this.render_banner(this._session_data);
				this._update_compose(this._session_data);
			}

			if (payload.event === "inbound_message" && document.hidden) {
				this.show_notification(payload, target_session);
			}
		} else if (payload.event === "inbound_message") {
			this.show_notification(payload, target_session);
		}
	},

	matches_current_filter(s) {
		const status = s.status;
		const assigned = s.assigned_to;
		const user = frappe.session.user;
		const can_view_all = Boolean(this.is_system_manager || this.is_main_hr || frappe.user_roles.includes("System Manager") || user === "Administrator");

		if (this.current_filter === "mine") {
			return (status === "Assigned" || status === "Active") && assigned === user;
		}
		if (this.current_filter === "queue") {
			return status === "Queued" && !assigned;
		}
		if (this.current_filter === "closed") {
			if (can_view_all) {
				return status === "Closed";
			}
			return status === "Closed" && (!assigned || assigned === user);
		}
		if (this.current_filter === "all") {
			if (can_view_all) {
				return ["Queued", "Assigned", "Active", "Closed", "Expired"].includes(status);
			}
			return ["Queued", "Assigned", "Active", "Closed", "Expired"].includes(status) && (!assigned || assigned === user);
		}
		if (can_view_all) {
			return true;
		}
		return (!assigned || assigned === user);
	},

	render_avatar_html(img_url, title, initial) {
		const safe_title = frappe.utils.escape_html(title || "?");
		const safe_initial = frappe.utils.escape_html(initial || "?");
		if (img_url) {
			const safe_url = frappe.utils.escape_html(img_url);
			return `<img src="${safe_url}" alt="${safe_title}" class="wa-avatar-img" onerror="this.style.display='none'; if(this.parentElement) this.parentElement.innerText='${safe_initial}';" />`;
		}
		return safe_initial;
	},

	sync_sidebar_item(payload) {
		const session_name = payload.name || payload.session_name;
		if (!session_name) return;

		let item = this.list_el.find(`.wa-chat-item[data-name="${frappe.utils.escape_html(session_name)}"]`);
		const matches = this.matches_current_filter(payload);

		if (!matches) {
			if (item.length) {
				item.remove();
				if (!this.list_el.children(".wa-chat-item").length) {
					this.list_el.append(`
						<div class="wa-empty" style="height:200px;padding:24px;">
							<div class="wa-empty-sub">${__("No chats in this view.")}</div>
						</div>
					`);
				}
			}
			return;
		}

		this.list_el.find(".wa-empty").remove();

		const title = payload.display_title || payload.display_name || payload.employee_name || payload.wa_id || payload.phone || session_name;
		const initial = (title || "?").charAt(0).toUpperCase();
		const img_url = payload.employee_image || payload.image;
		const avatar_html = this.render_avatar_html(img_url, title, initial);
		const msg_text = (payload.last_message || payload.last_message_preview || payload.message || "").trim();
		const unread_cnt = payload.unread_count !== undefined ? payload.unread_count : 0;
		const status = payload.status || "Queued";
		const ts = payload.last_user_message_at || payload.timestamp || frappe.datetime.now_datetime();
		const time_str = this.format_msg_time(ts);

		const unread_badge_html = unread_cnt > 0
			? `<span class="wa-chat-item-unread-count" title="${unread_cnt} ${__("unread message(s)")}">${unread_cnt}</span>`
			: "";

		if (item.length) {
			item.find(".wa-avatar").html(avatar_html);
			item.find(".wa-chat-item-name").text(title);
			item.find(".wa-chat-item-time").text(time_str);
			if (msg_text) {
				item.find(".wa-chat-item-preview").text(msg_text).attr("title", msg_text);
			}
			item.find(".wa-chat-item-unread-count").remove();
			if (unread_cnt > 0) {
				item.find(".wa-chat-item-bottom").append(unread_badge_html);
				item.addClass("has-unread");
			} else {
				item.removeClass("has-unread");
			}
			item.find(".wa-badge")
				.attr("class", `wa-badge ${frappe.utils.escape_html(status)}`)
				.text(status);

			// Reorder item to top of the sidebar list
			this.list_el.prepend(item);
		} else {
			const has_unread_cls = unread_cnt > 0 ? "has-unread" : "";
			item = $(`
				<div class="wa-chat-item ${has_unread_cls}" data-name="${frappe.utils.escape_html(session_name)}">
					<div class="wa-avatar">${avatar_html}</div>
					<div class="wa-chat-item-body">
						<div class="wa-chat-item-top">
							<span class="wa-chat-item-name">${frappe.utils.escape_html(title)}</span>
							<span class="wa-chat-item-time">${frappe.utils.escape_html(time_str)}</span>
						</div>
						<div class="wa-chat-item-bottom">
							<div class="wa-chat-item-preview" title="${frappe.utils.escape_html(msg_text)}">${frappe.utils.escape_html(msg_text)}</div>
							${unread_badge_html}
						</div>
						<span class="wa-badge ${frappe.utils.escape_html(status)}">${frappe.utils.escape_html(status)}</span>
					</div>
				</div>
			`);
			if (this.current_session === session_name) item.addClass("active");
			item.on("click", () => this.load_session(session_name));
			this.list_el.prepend(item);
		}
	},

	_unlock_notification_audio() {
		if (this._audio_unlocked) return;
		const unlock = () => {
			const AudioContext = window.AudioContext || window.webkitAudioContext;
			if (!AudioContext) return;
			try {
				this._audio_context = this._audio_context || new AudioContext();
				const ctx = this._audio_context;
				const mark_unlocked = () => {
					if (ctx.state !== "running") return;
					this._audio_unlocked = true;
					document.removeEventListener("pointerdown", unlock);
					document.removeEventListener("touchend", unlock);
					document.removeEventListener("keydown", unlock);
					document.removeEventListener("click", unlock);
				};
				if (ctx.state === "running") {
					mark_unlocked();
				} else {
					// resume() is asynchronous; wait for it to finish before setting the flag.
					ctx.resume().then(mark_unlocked).catch(() => {});
				}
			} catch (e) { }
		};
		document.addEventListener("pointerdown", unlock);
		document.addEventListener("touchend", unlock);
		document.addEventListener("keydown", unlock);
		document.addEventListener("click", unlock);
	},

	play_notify(kind = "message", session_name = null, notification_id = null) {
		try {
			const AudioContext = window.AudioContext || window.webkitAudioContext;
			if (!AudioContext) return;
			const ctx = this._audio_context || new AudioContext();
			this._audio_context = ctx;
			if (!this._audio_unlocked) return;
			if (notification_id && this._played_sound_ids.has(notification_id)) return;

			// session_opened and its first inbound event can arrive back-to-back.
			if (kind === "queue" && session_name) {
				const now = Date.now();
				if (this._last_queue_sound && this._last_queue_sound.name === session_name && now - this._last_queue_sound.time < 2500) return;
				this._last_queue_sound = { name: session_name, time: now };
			}
			if (notification_id) {
				this._played_sound_ids.add(notification_id);
				if (this._played_sound_ids.size > 100) {
					this._played_sound_ids.delete(this._played_sound_ids.values().next().value);
				}
			}

			const play_tones = () => {
				if (ctx.state !== "running") return;
				// Use a bright, higher-volume two-note alert for messages and a
				// longer three-note pattern for new queue chats.
				const notes = kind === "queue" ? [880, 1174.66, 880] : [659.25, 880];
				notes.forEach((frequency, index) => {
					const start = ctx.currentTime + index * 0.2;
					const osc = ctx.createOscillator();
					const gain = ctx.createGain();
					osc.connect(gain);
					gain.connect(ctx.destination);
					osc.frequency.value = frequency;
					gain.gain.setValueAtTime(0.0001, start);
					gain.gain.linearRampToValueAtTime(0.65, start + 0.015);
					gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.32);
					osc.start(start);
					osc.stop(start + 0.32);
				});
			};
			if (ctx.state === "running") {
				play_tones();
			} else if (ctx.state === "suspended") {
				ctx.resume().then(play_tones).catch(() => {});
			}
		} catch (e) { }
	},

	sync_theme() {
		var isDark = false;
		if (window.frappe && frappe.ui && typeof frappe.ui.is_dark === "function") {
			isDark = frappe.ui.is_dark();
		} else {
			var htmlTheme = document.documentElement.getAttribute("data-theme");
			var bodyTheme = document.body ? document.body.getAttribute("data-theme") : null;
			isDark = (htmlTheme === "dark" || bodyTheme === "dark" || $(document.body).hasClass("dark-mode"));
		}

		if (isDark) {
			this.wrapper.addClass("dark-theme");
		} else {
			this.wrapper.removeClass("dark-theme");
		}
	},

	is_mobile() {
		return window.matchMedia("(max-width: 767px)").matches;
	},

	show_mobile_list() {
		this.inbox_el.removeClass("wa-mobile-chat-open");
	},

	show_mobile_chat() {
		if (this.is_mobile()) {
			this.inbox_el.addClass("wa-mobile-chat-open");
		}
	},

	handle_viewport_change() {
		if (!this.is_mobile()) {
			this.inbox_el.removeClass("wa-mobile-chat-open");
		} else if (this.current_session) {
			this.inbox_el.addClass("wa-mobile-chat-open");
		}
	},

	start_live_poll() {
		this.stop_live_poll();
		const schedule_next = () => {
			// Sockets deliver updates in real time (<100ms).
			// Background poll acts as a slow backup (60s when socket active, 30s when disconnected).
			const is_connected = Boolean(frappe.realtime?.socket?.connected);
			const delay = is_connected ? 60000 : 30000;

			this._poll_timer = setTimeout(() => {
				if (!document.hidden) {
					try {
						this.load_inbox(true);
						if (this.current_session) {
							this.refresh_session(true);
						}
					} catch (err) {
						console.warn("HR Inbox poll error (handled):", err);
					}
				}
				schedule_next();
			}, delay);
		};
		schedule_next();
	},

	stop_live_poll() {
		if (this._poll_timer) {
			clearTimeout(this._poll_timer);
			this._poll_timer = null;
		}
	},

	_chat_start: 0,
	_chat_limit: 15,
	_has_more_chats: true,
	_loading_chats: false,

	_msg_start: 0,
	_msg_limit: 15,
	_has_more_messages: true,
	_loading_messages: false,

	load_inbox(silent, append = false) {
		if (!append) {
			this._chat_start = 0;
			this._has_more_chats = true;
		}
		if (this._loading_chats) return;
		this._loading_chats = true;

		frappe.call({
			method: "ai_workplace.api.hr_chat.get_inbox",
			args: {
				status_filter: this.current_filter,
				start: this._chat_start,
				limit: this._chat_limit,
			},
			callback: (r) => {
				this._loading_chats = false;
				const chats = r.message || [];
				if (chats.length < this._chat_limit) {
					this._has_more_chats = false;
				} else {
					this._has_more_chats = true;
				}
				this._chat_start += chats.length;

				this.render_list(chats, append);
				this.update_tab_indicators();
				if (!silent && !append && !this.current_session && chats.length && !this.is_mobile()) {
					const search_str = window.location.search || (window.location.hash.includes("?") ? window.location.hash.split("?")[1] : "");
					const url_params = new URLSearchParams(search_str);
					const target_conv = url_params.get("conversation");
					if (target_conv) {
						this.load_session(target_conv);
					} else {
						this.load_session(chats[0].name);
					}
				}
			},
			error: () => {
				this._loading_chats = false;
			},
		});
	},

	update_tab_indicators(tab_counts) {
		if (tab_counts) {
			this._apply_tab_counts(tab_counts);
			return;
		}
		frappe.call({
			method: "ai_workplace.api.hr_chat.get_inbox_counts",
			callback: (res) => {
				if (res.message) {
					this._apply_tab_counts(res.message);
				}
			},
		});
	},

	_apply_tab_counts(counts) {
		if (!counts) return;

		const queue_badge = this.wrapper.find('.wa-filter-btn[data-filter="queue"] .wa-tab-badge-queue');
		if (counts.queue > 0) {
			queue_badge.text(counts.queue).removeClass("hidden");
		} else {
			queue_badge.addClass("hidden");
		}

		const mine_badge = this.wrapper.find('.wa-filter-btn[data-filter="mine"] .wa-tab-badge-mine');
		if (counts.mine_unread > 0) {
			mine_badge.text(counts.mine_unread).removeClass("hidden");
		} else {
			mine_badge.addClass("hidden");
		}

		const closed_badge = this.wrapper.find('.wa-filter-btn[data-filter="closed"] .wa-tab-badge-closed');
		if (counts.closed > 0) {
			closed_badge.text(counts.closed).removeClass("hidden");
		} else {
			closed_badge.addClass("hidden");
		}

		const all_badge = this.wrapper.find('.wa-filter-btn[data-filter="all"] .wa-tab-badge-all');
		if (counts.all_unread > 0) {
			all_badge.text(counts.all_unread).removeClass("hidden");
		} else {
			all_badge.addClass("hidden");
		}
	},

	clear_current_session_unread() {
		if (!this.current_session) return;
		this.messages_el.find(".wa-unread-separator").remove();
		this.messages_el.find(".wa-bubble-unread-dot").remove();
		this.wrapper.find(".wa-header-unread-badge").remove();
		const current_item = this.list_el.find(`.wa-chat-item[data-name="${frappe.utils.escape_html(this.current_session)}"]`);
		current_item.find(".wa-chat-item-unread-count").remove();
		current_item.removeClass("has-unread");
		this.update_tab_indicators();
	},

	load_more_chats() {
		this.load_inbox(true, true);
	},

	render_list(sessions, append = false) {
		if (!append) {
			this.list_el.empty();
		}
		if (!sessions.length && !append) {
			this.list_el.append(`
				<div class="wa-empty" style="height:200px;padding:24px;">
					<div class="wa-empty-sub">${__("No chats in this view.")}</div>
				</div>
			`);
			return;
		}

		sessions.forEach((s) => {
			const title = s.display_title || s.display_name || s.employee_name || s.wa_id || s.name;
			const initial = (title || "?").charAt(0).toUpperCase();
			const img_url = s.employee_image || s.image;
			const avatar_html = this.render_avatar_html(img_url, title, initial);
			const last_msg = (s.last_message || s.initial_query || "").trim();
			const preview = last_msg || s.phone || s.wa_id || "";
			const unread_cnt = s.unread_count || 0;
			const unread_badge = unread_cnt > 0
				? `<span class="wa-chat-item-unread-count" title="${unread_cnt} ${__("unread message(s)")}">${unread_cnt}</span>`
				: "";

			const ts = s.last_user_message_at || s.last_hr_reply_at || s.opened_at;
			const time_str = ts ? this.format_msg_time(ts) : "";
			const has_unread_cls = unread_cnt > 0 ? "has-unread" : "";

			const existing = this.list_el.find(`.wa-chat-item[data-name="${frappe.utils.escape_html(s.name)}"]`);
			if (existing.length) {
				existing.find(".wa-avatar").html(avatar_html);
				existing.find(".wa-chat-item-name").text(title);
				existing.find(".wa-chat-item-time").text(time_str);
				existing.find(".wa-chat-item-preview").text(preview).attr("title", preview);
				existing.find(".wa-chat-item-unread-count").remove();
				if (unread_cnt > 0) {
					existing.find(".wa-chat-item-bottom").append(unread_badge);
					existing.addClass("has-unread");
				} else {
					existing.removeClass("has-unread");
				}
				existing.toggleClass("active", this.current_session === s.name);
				return;
			}

			const item = $(`
				<div class="wa-chat-item ${has_unread_cls}" data-name="${frappe.utils.escape_html(s.name)}">
					<div class="wa-avatar">${avatar_html}</div>
					<div class="wa-chat-item-body">
						<div class="wa-chat-item-top">
							<span class="wa-chat-item-name">${frappe.utils.escape_html(title)}</span>
							<span class="wa-chat-item-time">${frappe.utils.escape_html(time_str)}</span>
						</div>
						<div class="wa-chat-item-bottom">
							<div class="wa-chat-item-preview" title="${frappe.utils.escape_html(preview)}">${frappe.utils.escape_html(preview)}</div>
							${unread_badge}
						</div>
						<span class="wa-badge ${frappe.utils.escape_html(s.status)}">${frappe.utils.escape_html(s.status)}</span>
					</div>
				</div>
			`);
			if (this.current_session === s.name) item.addClass("active");
			item.on("click", () => this.load_session(s.name));
			this.list_el.append(item);
		});
		this.apply_chat_search();
	},

	apply_chat_search() {
		const q = (this.search_query || "").toLowerCase();
		const items = this.list_el.find(".wa-chat-item");
		this.list_el.find(".wa-search-no-results").remove();

		if (!items.length) return;

		let visible_count = 0;
		items.each(function () {
			const $item = $(this);
			const name = ($item.find(".wa-chat-item-name").text() || "").toLowerCase();
			const preview = ($item.find(".wa-chat-item-preview").text() || "").toLowerCase();
			const docname = ($item.attr("data-name") || "").toLowerCase();

			if (!q || name.includes(q) || preview.includes(q) || docname.includes(q)) {
				$item.show();
				visible_count++;
			} else {
				$item.hide();
			}
		});

		if (q && visible_count === 0) {
			this.list_el.append(`
				<div class="wa-empty wa-search-no-results" style="height:180px;padding:20px;">
					<div class="wa-empty-sub">${__("No chats found matching \"{0}\"", [frappe.utils.escape_html(this.search_query)])}</div>
				</div>
			`);
		}
	},

	load_session(name, silent) {
		this._refresh_generation++;
		this._refreshing_session = false;
		this.current_session = name;
		this._thread_message_ids = new Set();
		this._thread_content_keys = new Set();
		this._last_thread_len = 0;
		this._msg_start = 0;
		this._has_more_messages = true;
		this._loading_messages = false;
		this.messages_el.html(`<div class="wa-chat-loading"><span class="wa-chat-loading-spinner"></span>${__("Loading messages…")}</div>`);
		this.list_el.find(".wa-chat-item").removeClass("active");
		this.list_el.find(".wa-chat-item").each(function () {
			if ($(this).attr("data-name") === name) {
				$(this).addClass("active");
				$(this).find(".wa-chat-item-unread-count").remove();
				$(this).removeClass("has-unread");
			}
		});
		this.mark_session_read_remote(name);
		this.refresh_session(silent);
		this.show_mobile_chat();
	},

	mark_session_read_remote(session_name) {
		if (!session_name) return;
		frappe.call({
			method: "ai_workplace.api.hr_chat.mark_session_read",
			args: { session_name },
			callback: (r) => {
				if (r.message) {
					this.clear_current_session_unread();
					if (r.message.tab_counts) {
						this.update_tab_indicators(r.message.tab_counts);
					}
				}
			},
		});
	},

	refresh_session(silent) {
		if (!this.current_session || this._refreshing_session) return;
		this._refreshing_session = true;
		const requested_session = this.current_session;
		const generation = ++this._refresh_generation;

		frappe.call({
			method: "ai_workplace.api.hr_chat.get_session_detail",
			args: {
				session_name: requested_session,
				start: 0,
				limit: this._msg_limit,
			},
			callback: (r) => {
				if (generation !== this._refresh_generation || requested_session !== this.current_session) return;
				this._refreshing_session = false;
				if (!r.message) return;
				const thread = r.message.thread || [];

				this._has_more_messages = !!r.message.has_more_messages;

				if (!this._session_data || this._last_thread_len === 0) {
					this.render_session(r.message);
					this._last_thread_len = thread.length;
				} else {
					let new_msg_added = false;
					thread.forEach((m) => {
						if (this.append_thread_message(m, true)) {
							new_msg_added = true;
						}
					});
					if (new_msg_added) {
						this.scroll_to_bottom(true);
					}
					this._update_compose(r.message);
					this.render_banner(r.message);
					this.render_actions(r.message);
					this._last_thread_len = Math.max(this._last_thread_len, thread.length);
				}

				if (thread.length > 0) {
					this.sync_delivery_statuses(thread);
				}

				this._session_data = r.message;
			},
			error: () => {
				if (generation === this._refresh_generation) this._refreshing_session = false;
			},
		});
	},

	load_older_messages() {
		if (!this.current_session || this._loading_messages || !this._has_more_messages) return;
		this._loading_messages = true;

		const next_start = this._msg_start + this._msg_limit;
		const prevScrollHeight = this.messages_el[0].scrollHeight;

		if (!this.messages_el.find(".wa-msg-loading").length) {
			this.messages_el.prepend(`
				<div class="wa-msg-loading" style="text-align:center;padding:8px;font-size:12px;color:var(--text-muted,#888);font-weight:500;">
					${__("Loading older messages...")}
				</div>
			`);
		}

		frappe.call({
			method: "ai_workplace.api.hr_chat.get_session_detail",
			args: {
				session_name: this.current_session,
				start: next_start,
				limit: this._msg_limit,
			},
			callback: (r) => {
				this.messages_el.find(".wa-msg-loading").remove();
				this._loading_messages = false;
				if (!r.message) return;

				const older_thread = r.message.thread || [];
				if (!older_thread.length) {
					this._has_more_messages = false;
					return;
				}

				this._msg_start = next_start;
				this._has_more_messages = !!r.message.has_more_messages;

				this.prepend_thread_messages(older_thread);

				const newScrollHeight = this.messages_el[0].scrollHeight;
				this.messages_el.scrollTop(newScrollHeight - prevScrollHeight);
			},
			error: () => {
				this.messages_el.find(".wa-msg-loading").remove();
				this._loading_messages = false;
			},
		});
	},

	prepend_thread_messages(messages) {
		let first_elem = this.messages_el.find(".wa-msg-row, .wa-date-separator").first();
		const msgs = messages.slice().reverse();
		msgs.forEach((m) => {
			const text_content = (m.message || "").trim();
			const media_content = (m.media_file || "").trim();
			if (!text_content && !media_content) {
				return;
			}

			const msg_key = this._message_key(m);
			const content_key = this._content_key(m);

			if (this._thread_message_ids.has(msg_key) || this._thread_content_keys.has(content_key)) {
				return;
			}
			this._thread_message_ids.add(msg_key);
			this._thread_content_keys.add(content_key);

			const inbound = m.direction === "Inbound";
			const cls = inbound ? "inbound" : "outbound";
			const time_str = this.format_msg_time(m.timestamp);
			const tick = this.render_tick_html(m);

			let sender_html = "";
			if (!inbound) {
				const s_name = m.sender_name || m.sender || "";
				if (s_name && s_name !== "Guest") {
					sender_html = `<div class="wa-bubble-sender" title="${__("Sent by HR Agent")}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px; margin-right:3.5px; opacity:0.85;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${frappe.utils.escape_html(s_name)}</div>`;
				}
			}

			const row_html = `
				<div class="wa-msg-row ${cls}" data-key="${frappe.utils.escape_html(msg_key)}">
					<div class="wa-bubble">
						${sender_html}
						${this.render_message_body(m)}
						<div class="wa-bubble-footer">
							<span class="wa-bubble-time">${time_str}</span>
							<span class="wa-tick-wrap">${tick}</span>
						</div>
					</div>
				</div>
			`;
			if (first_elem.length) {
				$(row_html).insertBefore(first_elem);
				first_elem = this.messages_el.find(".wa-msg-row, .wa-date-separator").first();
			} else {
				this.messages_el.append(row_html);
			}
		});
	},

	render_session(data) {
		const title = data.display_title || data.display_name || data.employee_name || data.wa_id || data.name;
		const initial = (title || "?").charAt(0).toUpperCase();
		const phone = data.phone || data.wa_id || "";

		const emp_name = data.employee_name || (data.employee ? data.employee : null);
		let emp_html = "";
		if (emp_name) {
			if (data.employee) {
				emp_html = `EMP: <a class="wa-emp-link" data-employee="${frappe.utils.escape_html(data.employee)}" title="${__("Click to open Employee form")}" style="color: inherit; font-weight: 700; text-decoration: none; cursor: pointer;">${frappe.utils.escape_html(emp_name)}</a>`;
			} else {
				emp_html = `EMP: <strong style="font-weight: 700; color: inherit;">${frappe.utils.escape_html(emp_name)}</strong>`;
			}
		}

		const status_items = [phone, data.status];
		if (emp_html) {
			status_items.push(emp_html);
		} else if (data.assigned_to_name) {
			status_items.push(`${__("HR")}: <strong style="font-weight: 700; color: inherit;">${frappe.utils.escape_html(data.assigned_to_name)}</strong>`);
		}

		if (data.employee) {
			this.title_el.html(`<a class="wa-emp-link" data-employee="${frappe.utils.escape_html(data.employee)}" title="${__("Click to open Employee form")}" style="color: inherit; text-decoration: none; cursor: pointer;">${frappe.utils.escape_html(title)}</a>`);
		} else {
			this.title_el.text(title);
		}

		// Render In-Chat Header Unread Indicator
		this.wrapper.find(".wa-header-unread-badge").remove();
		if (data.unread_count > 0) {
			this.title_el.after(`
				<span class="wa-header-unread-badge">
					<span class="wa-unread-dot"></span>
					${data.unread_count} ${__("Unread")}
				</span>
			`);
		}

		const img_url = data.employee_image || data.image;
		const avatar_html = this.render_avatar_html(img_url, title, initial);

		this.subtitle_el.html(status_items.filter(Boolean).join(" · "));
		this.avatar_el.html(avatar_html);

		// Click to open Employee form
		this.wrapper.find(".wa-emp-link").off("click").on("click", (e) => {
			e.preventDefault();
			const emp = $(e.currentTarget).attr("data-employee");
			if (emp) {
				frappe.set_route("Form", "Employee", emp);
			}
		});

		this.render_actions(data);
		this.render_banner(data);
		this.render_thread(data.thread || []);
		this._update_compose(data);
	},

	_update_compose_from_payload(payload) {
		if (payload.can_reply !== undefined) {
			this._update_compose({
				can_reply: payload.can_reply,
				can_reply_reason: payload.can_reply_reason,
			});
		}
	},

	_update_compose(data) {
		const can_reply = !!data.can_reply;
		this.compose_el.prop("disabled", !can_reply);
		this.send_btn.prop("disabled", !can_reply);
		this.attach_btn.prop("disabled", !can_reply);
		if (this.mic_btn) this.mic_btn.prop("disabled", !can_reply);
		if (this.emoji_btn) {
			this.emoji_btn.prop("disabled", !can_reply);
		}
		if (!can_reply) {
			this.hide_emoji_picker();
		}
		this.compose_el.attr(
			"placeholder",
			can_reply ? __("Type a message") : data.can_reply_reason || __("Reply window is closed.")
		);
		if (can_reply) {
			this.send_btn.prop("disabled", false);
		}
	},

	picker_mode: "emoji",

	toggle_emoji_picker() {
		if (!this.emoji_btn || this.emoji_btn.prop("disabled")) return;
		if (this.emoji_picker.hasClass("hidden")) {
			this.emoji_picker.removeClass("hidden");
			this.render_picker_subcategories();
			this.render_picker_grid();
		} else {
			this.hide_emoji_picker();
		}
	},

	hide_emoji_picker() {
		if (this.emoji_picker) {
			this.emoji_picker.addClass("hidden");
		}
	},

	render_picker_subcategories() {
		const cat_wrap = this.wrapper.find(".wa-emoji-categories");
		cat_wrap.empty();
		const mode = this.picker_mode || "emoji";

		if (mode === "emoji") {
			Object.keys(EMOJI_CATEGORIES).forEach((key, idx) => {
				const cat = EMOJI_CATEGORIES[key];
				const active = idx === 0 ? "active" : "";
				$(`<button type="button" class="wa-emoji-cat-btn ${active}" data-cat="${key}" title="${frappe.utils.escape_html(cat.name)}">${cat.icon}</button>`)
					.on("click", (e) => {
						cat_wrap.find(".wa-emoji-cat-btn").removeClass("active");
						$(e.currentTarget).addClass("active");
						this.render_picker_grid();
					})
					.appendTo(cat_wrap);
			});
		} else if (mode === "sticker") {
			Object.keys(STICKER_PACKS).forEach((key, idx) => {
				const pack = STICKER_PACKS[key];
				const active = idx === 0 ? "active" : "";
				$(`<button type="button" class="wa-emoji-cat-btn ${active}" data-cat="${key}" title="${frappe.utils.escape_html(pack.name)}">${pack.icon}</button>`)
					.on("click", (e) => {
						cat_wrap.find(".wa-emoji-cat-btn").removeClass("active");
						$(e.currentTarget).addClass("active");
						this.render_picker_grid();
					})
					.appendTo(cat_wrap);
			});
		} else if (mode === "gif") {
			Object.keys(GIF_COLLECTIONS).forEach((key, idx) => {
				const coll = GIF_COLLECTIONS[key];
				const active = idx === 0 ? "active" : "";
				$(`<button type="button" class="wa-emoji-cat-btn ${active}" data-cat="${key}" title="${frappe.utils.escape_html(coll.name)}">${coll.icon}</button>`)
					.on("click", (e) => {
						cat_wrap.find(".wa-emoji-cat-btn").removeClass("active");
						$(e.currentTarget).addClass("active");
						this.render_picker_grid();
					})
					.appendTo(cat_wrap);
			});
		}
	},

	render_picker_grid(query = "") {
		const grid = this.wrapper.find(".wa-emoji-grid");
		grid.empty().removeClass("sticker-grid gif-grid");
		query = (query || this.wrapper.find(".wa-emoji-search-input").val() || "").trim().toLowerCase();
		const mode = this.picker_mode || "emoji";
		const active_cat = this.wrapper.find(".wa-emoji-cat-btn.active").data("cat");

		if (mode === "emoji") {
			let list = [];
			if (query) {
				Object.keys(EMOJI_CATEGORIES).forEach((k) => {
					list.push(...EMOJI_CATEGORIES[k].list);
				});
				list = Array.from(new Set(list));
			} else {
				const category = EMOJI_CATEGORIES[active_cat] || EMOJI_CATEGORIES.smileys;
				list = category.list;
			}
			list.forEach((emoji) => {
				$(`<span class="wa-emoji-item">${emoji}</span>`)
					.on("click", () => this.insert_emoji(emoji))
					.appendTo(grid);
			});
		} else if (mode === "sticker") {
			grid.addClass("sticker-grid");
			let list = [];
			if (query) {
				Object.keys(STICKER_PACKS).forEach((k) => {
					list.push(...STICKER_PACKS[k].list);
				});
			} else {
				const pack = STICKER_PACKS[active_cat] || STICKER_PACKS.hr_office;
				list = pack.list;
			}
			if (query) {
				list = list.filter(s => s.title.toLowerCase().includes(query) || s.label.toLowerCase().includes(query));
			}
			list.forEach((stk) => {
				$(`
					<div class="wa-sticker-item" style="background:${stk.bg}; color:${stk.color}; border: 1.5px solid ${stk.color};">
						${frappe.utils.escape_html(stk.label)}
					</div>
				`)
					.on("click", () => this.insert_emoji(`[Sticker: ${stk.label}]`))
					.appendTo(grid);
			});
		} else if (mode === "gif") {
			grid.addClass("gif-grid");
			let list = [];
			if (query) {
				Object.keys(GIF_COLLECTIONS).forEach((k) => {
					list.push(...GIF_COLLECTIONS[k].list);
				});
			} else {
				const coll = GIF_COLLECTIONS[active_cat] || GIF_COLLECTIONS.all;
				list = coll.list;
			}
			if (query) {
				list = list.filter(g => g.title.toLowerCase().includes(query));
			}
			list.forEach((gif) => {
				$(`
					<div class="wa-gif-item" title="${frappe.utils.escape_html(gif.title)}">
						<img src="${frappe.utils.escape_html(gif.url)}" alt="${frappe.utils.escape_html(gif.title)}" loading="lazy">
						<div class="wa-gif-title">${frappe.utils.escape_html(gif.title)}</div>
					</div>
				`)
					.on("click", () => this.insert_emoji(gif.url))
					.appendTo(grid);
			});
		}
	},

	insert_emoji(emoji) {
		const textarea = this.compose_el[0];
		if (!textarea || textarea.disabled) return;

		const start = textarea.selectionStart || 0;
		const end = textarea.selectionEnd || 0;
		const text = textarea.value;

		textarea.value = text.substring(0, start) + emoji + text.substring(end);
		textarea.selectionStart = textarea.selectionEnd = start + emoji.length;
		textarea.focus();

		$(textarea).trigger("input");
	},

	render_banner(data) {
		const messages = [];
		const pkt_label = data.office_local_time ? `${data.office_local_time} PKT` : __("Pakistan time");
		const hr_status = data.hr_support_status || (data.is_office_hours ? "OPEN" : "CLOSED");

		if (data.status === "Closed" || data.status === "Expired") {
			const closed_by = data.closed_by || "";
			const closed_by_name = data.closed_by_name || closed_by;

			if (data.status === "Expired" || closed_by === "System" || closed_by === "Timeout" || closed_by === "Automatic" || closed_by === "Scheduler") {
				messages.push(__("This chat session was automatically closed due to inactivity."));
			} else if (closed_by === "User" || closed_by === "Guest" || closed_by === "Self" || closed_by === data.erp_user || closed_by === data.whatsapp_identity) {
				messages.push(__("This chat session was closed by the user."));
			} else if (closed_by_name && closed_by_name !== "User" && closed_by_name !== "Guest") {
				messages.push(__("This chat session was closed by HR ({0}).", [closed_by_name]));
			} else {
				messages.push(__("This chat session was closed by HR."));
			}
		} else {
			if (hr_status === "OPEN") {
				messages.push(__("HR Support is open ({0}).", [pkt_label]));
			} else if (data.is_holiday) {
				messages.push(__("HR Support is closed — holiday ({0}).", [pkt_label]));
			} else if (!data.is_office_hours) {
				if (data.can_reply) {
					messages.push(
						__(
							"Outside regular HR hours ({0}). You can still reply — chat stays open.",
							[pkt_label]
						)
					);
				} else if (data.status === "Queued") {
					messages.push(__("Outside HR hours ({0}). Take this chat to reply anytime.", [pkt_label]));
				}
			}
			if (!data.can_reply && data.can_reply_reason) {
				messages.push(data.can_reply_reason);
			}
		}

		if (messages.length) {
			this.banner_el.removeClass("hidden").text(messages.join(" · "));
		} else {
			this.banner_el.addClass("hidden").text("");
		}
	},

	render_actions(data) {
		this.actions_el.empty();

		const icon_user = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z"/></svg>`;
		const icon_close = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M18.3 5.71a1 1 0 0 0-1.41 0L12 10.59 7.11 5.7A1 1 0 0 0 5.7 7.11L10.59 12 5.7 16.89a1 1 0 1 0 1.41 1.41L12 13.41l4.89 4.89a1 1 0 0 0 1.41-1.41L13.41 12l4.89-4.89a1 1 0 0 0 0-1.4z"/></svg>`;
		const icon_take = `<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2z"/></svg>`;

		if (data.status === "Queued" && !this.is_assigned_only) {
			$(`<button type="button" class="wa-action-btn wa-action-take">${icon_take}<span>${__("Take Chat")}</span></button>`)
				.on("click", () => this.take_chat(data.name))
				.appendTo(this.actions_el);
		}

		if (!this.is_assigned_only) {
			const assignee_name = data.assigned_to_name || data.assigned_to;
			const assign_label = data.assigned_to ? `${__("Assigned")}: ${assignee_name}` : __("Assign");
			$(`<button type="button" class="wa-action-btn wa-action-assign" title="${__("Click to reassign chat")}">${icon_user}<span>${frappe.utils.escape_html(assign_label)}</span></button>`)
				.on("click", () => this.assign_chat(data.name))
				.appendTo(this.actions_el);
		}

		if (data.status !== "Closed") {
			$(`<button type="button" class="wa-action-btn wa-action-close" title="${__("Close Chat")}">${icon_close}<span>${__("Close")}</span></button>`)
				.on("click", () => this.close_chat(data.name))
				.appendTo(this.actions_el);
		}
	},

	render_thread(messages) {
		const live_messages_el = this.messages_el;
		const staged_messages_el = $("<div></div>");
		this.messages_el = staged_messages_el;
		this._thread_message_ids = new Set();
		this._thread_content_keys = new Set();
		if (!messages.length) {
			staged_messages_el.append(`
				<div class="wa-empty">
					<div class="wa-empty-sub">${__("No messages yet. Waiting for WhatsApp messages…")}</div>
				</div>
			`);
			this.messages_el = live_messages_el;
			live_messages_el.empty().append(staged_messages_el.contents());
			return;
		}
		let last_date = "";
		let unread_separator_inserted = false;
		messages.forEach((m) => {
			const d = frappe.datetime.str_to_obj(m.timestamp);
			const date_key = d ? frappe.datetime.obj_to_str(d).split(" ")[0] : "";
			if (date_key && date_key !== last_date) {
				last_date = date_key;
				this.messages_el.append(`<div class="wa-date-separator">${frappe.datetime.str_to_user(date_key)}</div>`);
			}
			if (m.is_unread && !unread_separator_inserted) {
				unread_separator_inserted = true;
				this.messages_el.append(`
					<div class="wa-unread-separator">
						<span class="wa-unread-separator-text">${__("Unread Messages")}</span>
					</div>
				`);
			}
			this.append_thread_message(m, true);
		});
		this.messages_el = live_messages_el;
		live_messages_el.empty().append(staged_messages_el.contents());
		this.scroll_to_bottom();
	},

	_message_key(message) {
		const text = (message.message || "").trim();
		const dir = message.direction || "";

		if (message.name && !String(message.name).startsWith("initial-") && message.name !== "guest-meta") {
			return `log:${message.name}`;
		}
		const meta = (message.meta_message_id || "").trim();
		if (meta) {
			return `meta:${meta}`;
		}
		return `content:${dir}:${text}:${this._time_bucket(message.timestamp)}`;
	},

	_content_key(message) {
		const text = (message.message || "").trim();
		const dir = message.direction || "";
		const media = (message.media_file || "").trim();
		if (media) {
			return `${dir}:${media}:${this._time_bucket(message.timestamp)}`;
		}
		return `${dir}:${text}:${this._time_bucket(message.timestamp)}`;
	},

	_time_bucket(ts) {
		if (!ts) return "";
		const d = frappe.datetime.str_to_obj(ts);
		if (!d) return String(ts).slice(0, 16);
		const pad = (n) => String(n).padStart(2, "0");
		return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
	},

	render_tick_html(message) {
		if (message.direction === "Inbound") {
			return "";
		}
		const delivery = (message.delivery_status || "Sent").toLowerCase();
		const log_status = (message.status || "").toLowerCase();
		if (delivery === "failed" || log_status === "failed") {
			return `<span class="wa-tick failed" title="${__("Failed to send")}">!</span>`;
		}
		if (delivery === "read") {
			return this._tick_icon("read", __("Read"));
		}
		if (delivery === "delivered") {
			return this._tick_icon("delivered", __("Delivered"));
		}
		return this._tick_icon("sent", __("Sent"));
	},

	_tick_icon(state, title) {
		const color = state === "read" ? "#53bdeb" : "#8696a0";
		if (state === "sent") {
			return `<span class="wa-tick ${state}" title="${title}"><svg viewBox="0 0 12 11" width="16" height="15" aria-hidden="true"><path fill="${color}" d="M11.154.833 4.605 7.382 1.921 4.698.833 5.786l3.772 3.772 7.14-7.14z"/></svg></span>`;
		}
		return `<span class="wa-tick ${state}" title="${title}"><svg viewBox="0 0 16 11" width="16" height="11" aria-hidden="true"><path fill="${color}" d="M11.071.653a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-2.595-2.02a.488.488 0 0 0-.623.059l-.329.407a.485.485 0 0 0 .059.622l3.137 2.444a.46.46 0 0 0 .377.09.47.47 0 0 0 .304-.178l6.589-8.141a.448.448 0 0 0 .025-.595zm3.653 0a.457.457 0 0 0-.304-.102.493.493 0 0 0-.381.178l-6.19 7.636-1.27-1.27a.427.427 0 0 0-.597-.059l-.294.364a.426.426 0 0 0 .059.597l1.898 1.898a.46.46 0 0 0 .377.09.47.47 0 0 0 .304-.178l6.589-8.141a.448.448 0 0 0 .025-.595z"/></svg></span>`;
	},

	_find_msg_row(key) {
		return this.messages_el.find(".wa-msg-row").filter(function () {
			return $(this).attr("data-key") === key;
		});
	},

	format_message_text(text) {
		const label_map = {
			"svc_contact_hr": __("Chat with HR"),
			"fb_helpful": __("Helpful"),
			"fb_not_helpful": __("Not Helpful"),
			"svc_end_hr_chat": __("End HR Chat"),
			"svc_main_menu": __("Main Menu"),
			"svc_att_today": __("Today's Attendance"),
			"svc_leave_requests": __("My Leave"),
			"svc_open_hrmis": __("Open Portal"),
			"svc_update_profile": __("My Details"),
			"svc_doc_contract": __("Contract"),
			"svc_doc_salary_slip": __("Salary Slip"),
			"svc_doc_tax_cert": __("Tax Certificate"),
			"svc_att_checkin": __("Check In"),
			"svc_att_checkout": __("Check Out"),
			"svc_att_monthly": __("Monthly View"),
		};

		if (label_map[text]) {
			return label_map[text];
		}

		if (text.startsWith("svc_") || text.startsWith("fb_")) {
			let parts = text.split("_").slice(1);
			return parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(" ");
		}

		return text;
	},

	render_message_body(message) {
		const media = (message.media_file || "").trim();
		const msg_type = (message.message_type || "text").toLowerCase();
		let html = "";

		if (media) {
			if (msg_type === "image") {
				html += `<a class="wa-media-link" href="${frappe.utils.escape_html(media)}" target="_blank" rel="noopener"><img class="wa-media-img" src="${frappe.utils.escape_html(media)}" alt=""></a>`;
			} else if (msg_type === "video") {
				html += `<video class="wa-media-video" src="${frappe.utils.escape_html(media)}" controls style="max-width: 280px; max-height: 280px; border-radius: 8px; margin-bottom: 4px; display: block;"></video>`;
			} else if (msg_type === "audio" || msg_type === "ptt") {
				html += `<audio class="wa-media-audio" src="${frappe.utils.escape_html(media)}" controls style="min-width: 240px; max-width: 100%; margin-bottom: 4px;"></audio>`;
			} else {
				const label = frappe.utils.escape_html(message.message || media.split("/").pop());
				html += `<a class="wa-media-doc" href="${frappe.utils.escape_html(media)}" target="_blank" rel="noopener"><span class="wa-doc-icon"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-2px; margin-right:4px;"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg></span><span class="wa-doc-name">${label}</span></a>`;
			}
		}

		const raw_text = (message.message || "").trim();
		let text = this.format_message_text(raw_text);
		
		const clean_media = media ? media.split("?")[0] : "";
		const raw_filename = clean_media ? clean_media.split("/").pop() : "";
		let decoded_filename = raw_filename;
		try {
			decoded_filename = decodeURIComponent(raw_filename);
		} catch(e) {}

		// Check if text is exactly the filename, or if it matches the base filename (ignoring Frappe's -1, -2 suffixes)
		let is_filename = false;
		if (raw_text && media) {
			if (raw_text === raw_filename || raw_text === decoded_filename) {
				is_filename = true;
			} else if (raw_text.includes('.') && decoded_filename.includes('.')) {
				const text_base = raw_text.substring(0, raw_text.lastIndexOf('.'));
				const text_ext = raw_text.substring(raw_text.lastIndexOf('.') + 1).toLowerCase();
				const decoded_base = decoded_filename.substring(0, decoded_filename.lastIndexOf('.'));
				const decoded_ext = decoded_filename.substring(decoded_filename.lastIndexOf('.') + 1).toLowerCase();
				
				if (text_ext === decoded_ext && decoded_base.startsWith(text_base)) {
					is_filename = true;
				}
			}
		}

		let is_vcard = false;
		let vcard_name = "";
		let vcard_phone = "";
		if (text.includes("BEGIN:VCARD") && text.includes("END:VCARD")) {
			is_vcard = true;
			const fn_match = text.match(/FN:(.+)/);
			const tel_match = text.match(/TEL.*:(.+)/);
			if (fn_match) vcard_name = fn_match[1].trim();
			if (tel_match) vcard_phone = tel_match[1].trim();
			
			if (!vcard_name && vcard_phone) {
				vcard_name = vcard_phone;
			}
		}

		let is_poll = false;
		let poll_title = "";
		let poll_options = [];
		if (text.trim().startsWith("[Poll:") && text.includes("]")) {
			const lines = text.split("\n").map(l => l.trim()).filter(l => l);
			if (lines.length > 0 && lines[0].startsWith("[Poll:") && lines[0].endsWith("]")) {
				is_poll = true;
				poll_title = lines[0].substring(6, lines[0].length - 1).trim();
				poll_options = lines.slice(1).map(l => l.replace(/^\d+\.\s*/, ""));
			}
		}

		let is_event = false;
		let event_title = "";
		let event_start = "";
		let event_end = "";
		let event_location = "";
		if (text.trim().startsWith("[Event:") && text.includes("]")) {
			const lines = text.split("\n").map(l => l.trim()).filter(l => l);
			if (lines.length > 0 && lines[0].startsWith("[Event:") && lines[0].endsWith("]")) {
				is_event = true;
				event_title = lines[0].substring(7, lines[0].length - 1).trim();
				const start_line = lines.find(l => l.startsWith("Start:"));
				if (start_line) {
					event_start = start_line.substring(6).trim();
				}
				const end_line = lines.find(l => l.startsWith("End:"));
				if (end_line) {
					event_end = end_line.substring(4).trim();
				}
				const location_line = lines.find(l => l.startsWith("Location:"));
				if (location_line) {
					event_location = location_line.substring(9).trim();
				}
			}
		}

		let is_location = false;
		let is_live_location = false;
		let loc_lat = "";
		let loc_lng = "";
		let loc_name = "";
		if (text.trim().match(/^\[(Live )?Location:/i) && text.includes("]")) {
			const lines = text.split("\n").map(l => l.trim()).filter(l => l);
			if (lines.length > 0 && lines[0].match(/^\[(Live )?Location:/i) && lines[0].endsWith("]")) {
				is_location = true;
				if (lines[0].toLowerCase().includes("live location")) {
					is_live_location = true;
				}
				const colon_idx = lines[0].indexOf(":");
				loc_name = lines[0].substring(colon_idx + 1, lines[0].length - 1).trim();
				const coord_line = lines.find(l => l.startsWith("Lat:"));
				if (coord_line) {
					const lat_match = coord_line.match(/Lat:\s*([0-9.-]+)/);
					const lng_match = coord_line.match(/Lng:\s*([0-9.-]+)/);
					if (lat_match) loc_lat = lat_match[1];
					if (lng_match) loc_lng = lng_match[1];
				}
			}
		}

		if (is_filename) {
			// Do not render text if it's just the filename of the media
		} else if (is_poll) {
			html += `<div class="wa-poll">
				<div class="wa-poll-header">
					<div class="wa-poll-icon">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line>
						</svg>
					</div>
					<div class="wa-poll-title">${frappe.utils.escape_html(poll_title)}</div>
				</div>
				<div class="wa-poll-options">
					${poll_options.map(opt => `<div class="wa-poll-option"><div class="wa-poll-radio"></div><div class="wa-poll-option-text">${frappe.utils.escape_html(opt)}</div></div>`).join('')}
				</div>
			</div>`;
		} else if (is_event) {
			let event_details_html = '';
			if (event_start) {
				event_details_html += `<div class="wa-event-detail wa-event-date"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> <span class="wa-event-detail-label">Start:</span> ${frappe.utils.escape_html(event_start)}</div>`;
			}
			if (event_end) {
				event_details_html += `<div class="wa-event-detail wa-event-date"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg> <span class="wa-event-detail-label">End:</span> ${frappe.utils.escape_html(event_end)}</div>`;
			}
			if (event_location) {
				event_details_html += `<div class="wa-event-detail wa-event-location"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg> ${frappe.utils.escape_html(event_location)}</div>`;
			}

			html += `<div class="wa-event">
				<div class="wa-event-header">
					<div class="wa-event-icon">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
							<rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>
						</svg>
					</div>
					<div class="wa-event-title">${frappe.utils.escape_html(event_title)}</div>
				</div>
				<div class="wa-event-body">
					${event_details_html}
				</div>
			</div>`;
		} else if (is_location) {
			const map_url = `https://www.google.com/maps?q=${loc_lat},${loc_lng}`;
			const display_name = loc_name || (is_live_location ? "Live Location" : "Location");
			const live_badge = is_live_location ? `<div class="wa-live-location-badge"><span class="wa-live-dot"></span> Live</div>` : '';
			html += `<div class="wa-location">
				<a href="${frappe.utils.escape_html(map_url)}" target="_blank" rel="noopener" class="wa-location-link">
					<div class="wa-location-map-placeholder">
						<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
							<path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
							<circle cx="12" cy="10" r="3"></circle>
						</svg>
						${live_badge}
					</div>
					<div class="wa-location-info">
						<div class="wa-location-name">${frappe.utils.escape_html(display_name)}</div>
						<div class="wa-location-coords">${frappe.utils.escape_html(loc_lat)}, ${frappe.utils.escape_html(loc_lng)}</div>
					</div>
				</a>
			</div>`;
		} else if (is_vcard) {
			html += `<a class="wa-vcard" href="tel:${frappe.utils.escape_html(vcard_phone.replace(/[^\d+]/g, ''))}">
				<div class="wa-vcard-icon">
					<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
						<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
						<circle cx="12" cy="7" r="4"></circle>
					</svg>
				</div>
				<div class="wa-vcard-info">
					<div class="wa-vcard-name">${frappe.utils.escape_html(vcard_name)}</div>
					<div class="wa-vcard-phone">${frappe.utils.escape_html(vcard_phone)}</div>
				</div>
			</a>`;
		} else if (text) {
			html += `<div class="wa-bubble-text">${frappe.utils.escape_html(text)}</div>`;
		}

		return html;
	},

	update_message_delivery(payload) {
		const keys = [];
		if (payload.log_name) keys.push(`log:${payload.log_name}`);
		if (payload.meta_message_id) keys.push(`meta:${payload.meta_message_id}`);
		for (const key of keys) {
			const row = this._find_msg_row(key);
			if (row.length) {
				row.find(".wa-tick-wrap").html(
					this.render_tick_html({
						direction: "Outbound",
						delivery_status: payload.delivery_status,
					})
				);
				return;
			}
		}
	},

	sync_delivery_statuses(thread) {
		(thread || []).forEach((m) => {
			if (m.direction !== "Outbound") return;
			const key = this._message_key(m);
			const row = this._find_msg_row(key);
			if (!row.length) return;
			row.find(".wa-tick-wrap").html(this.render_tick_html(m));
		});
	},

	append_thread_message(message, skip_scroll) {
		const text_content = (message.message || "").trim();
		const media_content = (message.media_file || "").trim();
		if (!text_content && !media_content) {
			return false;
		}

		const msg_key = this._message_key(message);
		const content_key = this._content_key(message);

		if (this._thread_message_ids.has(msg_key) || this._thread_content_keys.has(content_key)) {
			return false;
		}
		this._thread_message_ids.add(msg_key);
		this._thread_content_keys.add(content_key);

		this.messages_el.find(".wa-empty").remove();

		const inbound = message.direction === "Inbound";
		const cls = inbound ? "inbound" : "outbound";
		const time_str = this.format_msg_time(message.timestamp);
		const tick = this.render_tick_html(message);
		const unread_dot = (inbound && message.is_unread) ? `<span class="wa-bubble-unread-dot" title="${__("Unread message")}"></span>` : "";

		let sender_html = "";
		if (!inbound) {
			const s_name = message.sender_name || message.sender || "";
			if (s_name && s_name !== "Guest") {
				sender_html = `<div class="wa-bubble-sender" title="${__("Sent by HR Agent")}"><svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-1px; margin-right:3.5px; opacity:0.85;"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>${frappe.utils.escape_html(s_name)}</div>`;
			}
		}

		const row_html = $(`
			<div class="wa-msg-row ${cls}" data-key="${frappe.utils.escape_html(msg_key)}">
				<div class="wa-bubble">
					${sender_html}
					${this.render_message_body(message)}
					<div class="wa-bubble-footer">
						<span class="wa-bubble-time">${unread_dot}${time_str}</span>
						<span class="wa-tick-wrap">${tick}</span>
					</div>
				</div>
			</div>
		`);

		row_html.find("img.wa-media-img").on("load", () => {
			this.scroll_to_bottom();
		});

		this.messages_el.append(row_html);

		if (!skip_scroll) {
			this.scroll_to_bottom(true);
		}
		return true;
	},

	format_msg_time(ts) {
		if (!ts) return "";
		try {
			const d = frappe.datetime.str_to_obj(ts);
			if (!d) return frappe.datetime.prettyDate(ts);
			return d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", hour12: true });
		} catch (e) {
			return frappe.datetime.prettyDate(ts);
		}
	},

	scroll_to_bottom(smooth = false) {
		if (!this.messages_el || !this.messages_el.length) return;
		const el = this.messages_el[0];
		if (!el) return;
		if (smooth) {
			this.messages_el.animate({ scrollTop: el.scrollHeight }, 200);
		} else {
			el.scrollTop = el.scrollHeight;
		}
		setTimeout(() => {
			if (el) el.scrollTop = el.scrollHeight;
		}, 60);
		setTimeout(() => {
			if (el) el.scrollTop = el.scrollHeight;
		}, 200);
	},

	take_chat(name) {
		frappe.call({
			method: "ai_workplace.api.hr_chat.take_chat",
			args: { session_name: name },
			callback: () => {
				frappe.show_alert({ message: __("Chat assigned to you"), indicator: "green" });
				this.load_inbox(true);
				this.refresh_session(true);
			},
		});
	},

	assign_chat(name) {
		frappe.call({
			method: "ai_workplace.api.hr_chat.get_hr_agents",
			callback: (r) => {
				const agents = r.message || [];
				const current_assignee = this._session_data?.assigned_to || "";
				const dialog = new frappe.ui.Dialog({
					title: __("Assign / Reassign Chat"),
					fields: [{
						fieldname: "assign_to",
						fieldtype: "Select",
						label: __("HR Agent"),
						options: agents.map((a) => ({ value: a.value, label: a.label })),
						default: current_assignee,
						reqd: 1,
					}],
					primary_action_label: __("Assign"),
					primary_action: (values) => {
						frappe.call({
							method: "ai_workplace.api.hr_chat.assign_chat",
							args: { session_name: name, assign_to: values.assign_to },
							callback: () => {
								dialog.hide();
								frappe.show_alert({ message: __("Chat assigned successfully"), indicator: "green" });
								this.load_inbox(true);
								this.refresh_session(true);
							},
						});
					},
				});
				dialog.show();
			},
		});
	},

	close_chat(name) {
		frappe.confirm(__("Close this HR chat session?"), () => {
			frappe.call({
				method: "ai_workplace.api.hr_chat.close_chat",
				args: { session_name: name },
				callback: () => {
					frappe.show_alert({ message: __("Chat closed"), indicator: "blue" });
					this.current_session = null;
					this.stop_live_poll();
					this.show_mobile_list();
					this.load_inbox();
					this.messages_el.html(`
						<div class="wa-empty">
							<div class="wa-empty-icon">
								<svg viewBox="0 0 24 24" width="60" height="60" fill="none" stroke="#008069" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" style="opacity:0.85;">
									<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
									<path d="M8 10h8"/>
									<path d="M8 14h5"/>
								</svg>
							</div>
							<div class="wa-empty-title">${__("WhatsApp HR Live Chat")}</div>
							<div class="wa-empty-sub">${__("Select a chat to view messages.")}</div>
						</div>
					`);
				},
			});
		});
	},

	send_reply() {
		const message = (this.compose_el.val() || "").trim();
		if (!message || !this.current_session) return;

		this.hide_emoji_picker();
		this.compose_el.val("").css("height", "auto");
		this.send_btn.prop("disabled", true);
		this.attach_btn.prop("disabled", true);
		if (this.mic_btn) this.mic_btn.prop("disabled", true);
		if (this.emoji_btn) {
			this.emoji_btn.prop("disabled", true);
		}

		frappe.call({
			method: "ai_workplace.api.hr_chat.send_reply",
			args: { session_name: this.current_session, message },
			callback: () => {
				this.send_btn.prop("disabled", false);
				this.attach_btn.prop("disabled", false);
				if (this.mic_btn) this.mic_btn.prop("disabled", false);
				if (this.emoji_btn) {
					this.emoji_btn.prop("disabled", false);
				}
				this.clear_current_session_unread();
				this.refresh_session(true);
			},
			error: () => {
				this.send_btn.prop("disabled", false);
				this.attach_btn.prop("disabled", false);
				if (this.mic_btn) this.mic_btn.prop("disabled", false);
				if (this.emoji_btn) {
					this.emoji_btn.prop("disabled", false);
				}
			},
		});
	},

	attach_file() {
		if (!this.current_session) return;

		new frappe.ui.FileUploader({
			doctype: "WhatsApp Message Log",
			fieldname: "media_file",
			folder: "Home/Attachments",
			make_attachments_public: true,
			dialog_title: __("Send attachment"),
			restrictions: {
				max_file_size: 16 * 1024 * 1024,
				allowed_file_types: [
					".png",
					".jpg",
					".jpeg",
					".gif",
					".webp",
					".pdf",
					".doc",
					".docx",
					".xls",
					".xlsx",
					".txt",
					".csv",
					".zip",
					".mp3",
					".wav",
					".ogg",
					".mp4",
					".mov",
					".webm",
				],
			},
			on_success: (file_doc) => {
				const file_url = file_doc?.file_url;
				if (!file_url) {
					frappe.msgprint(__("Upload succeeded but file URL was missing."));
					return;
				}
				const caption = (this.compose_el.val() || "").trim();
				this.compose_el.val("").css("height", "auto");
				this.send_btn.prop("disabled", true);
				this.attach_btn.prop("disabled", true);
				if (this.mic_btn) this.mic_btn.prop("disabled", true);

				frappe.call({
					method: "ai_workplace.api.hr_chat.send_attachment",
					args: {
						session_name: this.current_session,
						file_url,
						caption,
					},
					callback: () => {
						this.send_btn.prop("disabled", false);
						this.attach_btn.prop("disabled", false);
						if (this.mic_btn) this.mic_btn.prop("disabled", false);
						this.clear_current_session_unread();
						this.refresh_session(true);
						frappe.show_alert({ message: __("Attachment sent."), indicator: "green" });
					},
					error: (err) => {
						this.send_btn.prop("disabled", false);
						this.attach_btn.prop("disabled", false);
						if (this.mic_btn) this.mic_btn.prop("disabled", false);
						frappe.msgprint({
							title: __("Could not send attachment"),
							message: err?.message || __("Failed to send file to WhatsApp."),
							indicator: "red",
						});
					},
				});
			},
		});
	},

	toggle_voice_recording() {
		if (this.is_recording) {
			this.stop_voice_recording();
		} else {
			this.start_voice_recording();
		}
	},

	start_voice_recording() {
		if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
			frappe.msgprint(__("Audio recording is not supported in this browser."));
			return;
		}
		navigator.mediaDevices.getUserMedia({ audio: true }).then(stream => {
			this.audio_stream = stream;
			this.media_recorder = new MediaRecorder(stream);
			this.audio_chunks = [];

			this.media_recorder.addEventListener("dataavailable", event => {
				this.audio_chunks.push(event.data);
			});

			this.media_recorder.addEventListener("stop", () => {
				const mime = this.media_recorder.mimeType || 'audio/webm';
				const audioBlob = new Blob(this.audio_chunks, { type: mime });
				let ext = "webm";
				if (mime.includes("mp4")) ext = "m4a";
				else if (mime.includes("ogg")) ext = "ogg";
				else if (mime.includes("wav")) ext = "wav";

				this.upload_voice_message(audioBlob, ext, mime);
				this.audio_stream.getTracks().forEach(track => track.stop());
			});

			this.media_recorder.start();
			this.is_recording = true;
			this.mic_btn.addClass("recording").html('<svg viewBox="0 0 24 24"><path d="M6 6h12v12H6z" fill="#d32f2f"/></svg>');
			this.compose_el.prop("disabled", true).attr("placeholder", __("Recording voice message..."));
		}).catch(err => {
			frappe.msgprint(__("Could not access microphone: {0}", [err.message]));
		});
	},

	stop_voice_recording() {
		if (this.media_recorder && this.is_recording) {
			this.media_recorder.stop();
			this.is_recording = false;
			this.mic_btn.removeClass("recording").html('<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 14c1.66 0 3-1.34 3-3V5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.91-3c-.49 0-.9.39-.9.88 0 2.76-2.24 5.01-5.01 5.01s-5.01-2.25-5.01-5.01c0-.49-.41-.88-.9-.88s-.88.39-.88.88c0 3.16 2.45 5.76 5.54 6.13V20h-3v2h7.82v-2h-3v-1.99c3.09-.37 5.54-2.97 5.54-6.13 0-.49-.4-.88-.89-.88z"/></svg>');
			this.compose_el.prop("disabled", false).attr("placeholder", __("Type a message"));
		}
	},

	upload_voice_message(blob, ext='webm', mimeType='audio/webm') {
		const file = new File([blob], `voice_message_${Date.now()}.${ext}`, { type: mimeType });
		
		let form_data = new FormData();
		form_data.append("file", file, file.name);
		form_data.append("is_private", 0);
		form_data.append("folder", "Home/Attachments");
		
		fetch('/api/method/upload_file', {
			method: 'POST',
			headers: {
				'Accept': 'application/json',
				'X-Frappe-CSRF-Token': frappe.csrf_token
			},
			body: form_data
		})
		.then(res => {
			if (!res.ok) throw new Error("HTTP Error " + res.status);
			return res.json();
		})
		.then(r => {
			if (r.message && r.message.file_url) {
				this.send_attachment_from_url(r.message.file_url, "");
			} else {
				frappe.msgprint(__("Failed to upload voice message: invalid response."));
			}
		})
		.catch(err => {
			console.error("Upload error:", err);
			frappe.msgprint(__("Failed to upload voice message."));
		});
	},

	send_attachment_from_url(file_url, caption) {
		this.send_btn.prop("disabled", true);
		this.attach_btn.prop("disabled", true);
		if (this.mic_btn) this.mic_btn.prop("disabled", true);

		frappe.call({
			method: "ai_workplace.api.hr_chat.send_attachment",
			args: {
				session_name: this.current_session,
				file_url: file_url,
				caption: caption
			},
			callback: () => {
				this.send_btn.prop("disabled", false);
				this.attach_btn.prop("disabled", false);
				if (this.mic_btn) this.mic_btn.prop("disabled", false);
				this.clear_current_session_unread();
				this.refresh_session(true);
				frappe.show_alert({ message: __("Voice message sent."), indicator: "green" });
			},
			error: (err) => {
				this.send_btn.prop("disabled", false);
				this.attach_btn.prop("disabled", false);
				if (this.mic_btn) this.mic_btn.prop("disabled", false);
				frappe.msgprint({
					title: __("Could not send voice message"),
					message: err?.message || __("Failed to send file to WhatsApp."),
					indicator: "red",
				});
			}
		});
	}
};
