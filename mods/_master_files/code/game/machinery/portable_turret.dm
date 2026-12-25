/obj/machinery/porta_turret/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/porta_turret/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/porta_turret/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "TurretControl", "Turret Controls")
		ui.open()

/obj/machinery/porta_turret/proc/tgui_has_access(mob/user)
	if(!user)
		return FALSE
	if(ailock && issilicon(user))
		return FALSE
	if(locked && !issilicon(user))
		return FALSE
	return TRUE

/obj/machinery/porta_turret/proc/tgui_build_settings()
	var/list/settings = list(
		list("category" = "Neutralize All Non-Synthetics", "setting" = "check_synth", "value" = !!check_synth),
		list("category" = "Check Weapon Authorization", "setting" = "check_weapons", "value" = !!check_weapons),
		list("category" = "Check Security Records", "setting" = "check_records", "value" = !!check_records),
		list("category" = "Check Arrest Status", "setting" = "check_arrest", "value" = !!check_arrest),
		list("category" = "Check Access Authorization", "setting" = "check_access", "value" = !!check_access),
		list("category" = "Check Misc. Lifeforms", "setting" = "check_anomalies", "value" = !!check_anomalies),
	)
#ifdef MODPACK_AI
	settings += list(
		list("category" = "Attack Robots and Drones", "setting" = "attack_robots", "value" = !!attack_robots),
		list("category" = "Hold Deployed", "setting" = "hold_deployed", "value" = !!hold_deployed),
	)
#endif
	return settings

/obj/machinery/porta_turret/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/has_access = tgui_has_access(user)
	return list(
		"mode" = "turret",
		"name" = name,
		"access" = has_access,
		"locked" = !!locked,
		"emagged" = !!emagged,
		"enabled" = !!enabled,
		"is_lethal" = TRUE,
		"lethal" = !!lethal,
		"disabled" = !!disabled,
		"raised" = !!raised,
		"settings" = has_access ? tgui_build_settings() : list(),
	)

/obj/machinery/porta_turret/proc/tgui_apply_setting(command, value)
	switch(command)
		if("enable")
			enabled = value
		if("lethal")
			lethal = value
		if("check_synth")
			check_synth = value
		if("check_weapons")
			check_weapons = value
		if("check_records")
			check_records = value
		if("check_arrest")
			check_arrest = value
		if("check_access")
			check_access = value
		if("check_anomalies")
			check_anomalies = value
#ifdef MODPACK_AI
		if("attack_robots")
			attack_robots = value
		if("hold_deployed")
			hold_deployed = value
#endif
		else
			return FALSE
	return TRUE

/obj/machinery/porta_turret/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "command")
		return FALSE
	if(HasController() || !anchored || !tgui_has_access(ui.user))
		return FALSE
	var/command = params["command"]
	var/raw_value = params["value"]
	if(!istext(command) || isnull(raw_value))
		return FALSE
	var/parsed = istext(raw_value) ? text2num(raw_value) : raw_value
	if(!isnum(parsed) || (parsed != 0 && parsed != 1))
		return FALSE
	if(!tgui_apply_setting(command, parsed))
		return FALSE
#ifdef MODPACK_TURRET_OPT
	if(command == "enable")
		update_watch_area()
#endif
	queue_icon_update()
	add_fingerprint(ui.user)
	return TRUE
