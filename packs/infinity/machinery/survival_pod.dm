//Survival/Stasis sleepers
/obj/machinery/sleeper/survival_pod
	name = "stasis pod"
	desc = "A comfortable pod for stasing of wounded occupants. Similar pods were on first humanity's colonial ships. Now days, you can see them in EMT centers with stasis setting from 20x to 22x."
	icon = 'packs/infinity/icons/obj/Cryogenic2.dmi'
	icon_state = "stasis_0"
	base_type = /obj/machinery/sleeper/survival_pod
	stasis = 20
	active_power_usage = 55000

/obj/machinery/sleeper/survival_pod/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.outside_state)
	tgui_interact(user)

/obj/machinery/sleeper/survival_pod/on_update_icon()
	if(!occupant)
		icon_state = "stasis_0"
	else if(inoperable())
		icon_state = "stasis_1"
	else
		icon_state = "stasis_2"

/obj/item/stock_parts/circuitboard/sleeper/survival_pod
	name = "circuit board (stasis pod)"
	build_path = /obj/machinery/sleeper/survival_pod
	board_type = "machine"
	origin_tech = list(TECH_ENGINEERING = 3, TECH_BIO = 5, TECH_DATA = 3)
	req_components = list (
		/obj/item/stock_parts/scanning_module = 1,
		/obj/item/stock_parts/manipulator = 2)
	additional_spawn_components = list(
		/obj/item/stock_parts/console_screen = 1,
		/obj/item/stock_parts/keyboard = 1,
		/obj/item/stock_parts/power/apc/buildable = 1
	)

/datum/design/circuit/sleeper/survival_pod
	name = "stasis pod"
	id = "survival_pod"
	req_tech = list(TECH_ENGINEERING = 3, TECH_BIO = 5, TECH_DATA = 3)
	build_path = /obj/item/stock_parts/circuitboard/sleeper/survival_pod
	sort_string = "FACAG"

/obj/machinery/sleeper/survival_pod/tgui_state(mob/user)
	return GLOB.tgui_notcontained_state

/obj/machinery/sleeper/survival_pod/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "StasisPod", "Stasis Pod")
		ui.open()

/obj/machinery/sleeper/survival_pod/proc/tgui_classify_scan_tone(line)
	if(findtext(line, "scan_danger") || findtext(line, "scan_red") || findtext(line, "color:red") || findtext(line, "color='red'"))
		return "bad"
	if(findtext(line, "scan_warning") || findtext(line, "scan_orange") || findtext(line, "#ffa500"))
		return "average"
	if(findtext(line, "scan_green"))
		return "good"
	if(findtext(line, "scan_notice") || findtext(line, "scan_blue"))
		return "notice"
	return "plain"

/obj/machinery/sleeper/survival_pod/proc/tgui_parse_stasis_scan(raw_html)
	var/list/result = list()
	if(!istext(raw_html) || !length(raw_html))
		return result
	var/without_style = replacetext(raw_html, regex("<style>.*?</style>", "g"), "")
	var/list/raw_lines = splittext(without_style, "<br>")
	for(var/i in 2 to length(raw_lines))
		var/raw_line = raw_lines[i]
		var/tone = tgui_classify_scan_tone(raw_line)
		var/is_bold = !!findtext(raw_line, "<" + "b>")
		var/clean = replacetext(raw_line, "&deg;", "°")
		clean = replacetext(clean, "&nbsp;", " ")
		clean = trimtext(html_decode(strip_html_properly(clean)))
		if(!length(clean))
			continue
		result += list(list(
			"text" = clean,
			"tone" = tone,
			"bold" = is_bold,
		))
	return result

/obj/machinery/sleeper/survival_pod/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/has_power = !(stat & (MACHINE_BROKEN_GENERIC|MACHINE_STAT_NOPOWER))
	var/trained = !!user.skill_check(SKILL_MEDICAL, SKILL_TRAINED)
	var/has_occupant = istype(occupant)
	var/list/scan_lines = list()
	var/occupant_stat = 0
	var/health = null
	var/max_health = 100
	var/oxy_loss = 0
	var/tox_loss = 0
	var/burn_loss = 0
	var/brute_loss = 0
	if(has_occupant)
		occupant_stat = occupant.is_dead() ? 2 : (occupant.stat ? 1 : 0)
		if(has_power && trained)
			scan_lines = tgui_parse_stasis_scan(medical_scan_results(occupant))
			health = round(occupant.health, 0.1)
			max_health = max(occupant.maxHealth, 1)
			oxy_loss = round(occupant.getOxyLoss(), 0.1)
			tox_loss = round(occupant.getToxLoss(), 0.1)
			burn_loss = round(occupant.getFireLoss(), 0.1)
			brute_loss = round(occupant.getBruteLoss(), 0.1)
	return list(
		"power" = has_power,
		"stasis_multiplier" = stasis,
		"has_occupant" = has_occupant,
		"occupant_name" = has_occupant ? "[occupant]" : null,
		"occupant_dead" = has_occupant ? !!occupant.is_dead() : FALSE,
		"occupant_stat" = occupant_stat,
		"health" = health,
		"max_health" = max_health,
		"oxy_loss" = oxy_loss,
		"tox_loss" = tox_loss,
		"burn_loss" = burn_loss,
		"brute_loss" = brute_loss,
		"trained" = trained,
		"scan_lines" = scan_lines,
	)

/obj/machinery/sleeper/survival_pod/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(action != "eject")
		return FALSE
	return ..()
