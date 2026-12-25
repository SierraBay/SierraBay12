/obj/machinery/turretid/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/turretid/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/turretid/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "TurretControl", "Turret Controls")
		ui.open()

/obj/machinery/turretid/proc/tgui_has_access(mob/user)
	if(!user)
		return FALSE
	if(ailock && issilicon(user))
		return FALSE
	if(malf_upgraded && master_ai)
		return (user == master_ai) || (user in master_ai.connected_robots)
	if(locked && !issilicon(user))
		return FALSE
	return TRUE

/obj/machinery/turretid/proc/tgui_build_settings()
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

/obj/machinery/turretid/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/has_access = tgui_has_access(user)
	var/area_label = istype(control_area) ? strip_improper(control_area.name) : null
	return list(
		"mode" = "panel",
		"name" = name,
		"area_name" = area_label,
		"access" = has_access,
		"locked" = !!locked,
		"emagged" = !!emagged,
		"enabled" = !!enabled,
		"is_lethal" = TRUE,
		"lethal" = !!lethal,
		"settings" = has_access ? tgui_build_settings() : list(),
	)

/obj/machinery/turretid/proc/tgui_apply_setting(command, value)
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

/obj/machinery/turretid/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "command")
		return FALSE
	if(!tgui_has_access(ui.user))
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

	if(command == "enable")
		log_and_message_admins("has [parsed ? "enabled" : "disabled"] the turrets", ui.user, loc)
	else if(command == "lethal")
		log_and_message_admins("has [parsed ? "enabled" : "disabled"] the turrets lethal mode.", ui.user, loc)

	updateTurrets()
	add_fingerprint(ui.user)
	return TRUE
