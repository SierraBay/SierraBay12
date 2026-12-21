/obj/machinery/door/airlock/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/door/airlock/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/door/airlock/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DoorControl", name)
		ui.open()

/obj/machinery/door/airlock/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/commands = list(
		list("name" = "ID Scan", "command" = "idscan", "active" = !aiDisabledIdScanner, "enabled" = "Enabled", "disabled" = "Disabled", "danger" = FALSE, "act" = 1),
		list("name" = "Bolts", "command" = "bolts", "active" = !locked, "enabled" = "Raised", "disabled" = "Dropped", "danger" = FALSE, "act" = 0),
		list("name" = "Lights", "command" = "lights", "active" = !!lights, "enabled" = "Enabled", "disabled" = "Disabled", "danger" = FALSE, "act" = 1),
		list("name" = "Safeties", "command" = "safeties", "active" = !!safe, "enabled" = "Nominal", "disabled" = "Overridden", "danger" = TRUE, "act" = 0),
		list("name" = "Timing", "command" = "timing", "active" = !!normalspeed, "enabled" = "Nominal", "disabled" = "Overridden", "danger" = TRUE, "act" = 0),
		list("name" = "Door State", "command" = "open", "active" = !!density, "enabled" = "Closed", "disabled" = "Open", "danger" = FALSE, "act" = 0),
	)
	var/list/wires_data = list(
		"main_1" = !isWireCut(AIRLOCK_WIRE_MAIN_POWER1),
		"main_2" = !isWireCut(AIRLOCK_WIRE_MAIN_POWER2),
		"backup_1" = !isWireCut(AIRLOCK_WIRE_BACKUP_POWER1),
		"backup_2" = !isWireCut(AIRLOCK_WIRE_BACKUP_POWER2),
		"id_scan" = !isWireCut(AIRLOCK_WIRE_IDSCAN),
		"bolts" = !isWireCut(AIRLOCK_WIRE_DOOR_BOLTS),
		"electrify" = !isWireCut(AIRLOCK_WIRE_ELECTRIFY),
		"safety" = !isWireCut(AIRLOCK_WIRE_SAFETY),
		"speed" = !isWireCut(AIRLOCK_WIRE_SPEED),
		"light" = !isWireCut(AIRLOCK_WIRE_LIGHT),
		"open" = !isWireCut(AIRLOCK_WIRE_OPEN_DOOR),
	)
	return list(
		"name" = name,
		"main_power_loss" = round(main_power_lost_until > 0 ? max(main_power_lost_until - world.time, 0) / 10 : main_power_lost_until, 1),
		"backup_power_loss" = round(backup_power_lost_until > 0 ? max(backup_power_lost_until - world.time, 0) / 10 : backup_power_lost_until, 1),
		"electrified" = round(electrified_until > 0 ? max(electrified_until - world.time, 0) / 10 : electrified_until, 1),
		"open" = !density,
		"welded" = !!welded,
		"locked" = !!locked,
		"id_scanner" = !aiDisabledIdScanner,
		"lights" = !!lights,
		"safeties" = !!safe,
		"normalspeed" = !!normalspeed,
		"wires" = wires_data,
		"airlock_ntnet_id" = NTNet_id,
		"commands" = commands,
	)

/obj/machinery/door/airlock/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "command")
		return FALSE

	var/command = params["command"]
	var/activate = text2num(params["activate"])
	if(!istext(command) || isnull(activate))
		return FALSE
	activate = !!activate

	var/mob/user = ui.user
	switch(command)
		if("idscan")
			set_idscan(activate, 1)
		if("main_power")
			if(!main_power_lost_until)
				loseMainPower()
		if("backup_power")
			if(!backup_power_lost_until)
				loseBackupPower()
		if("bolts")
			if(isWireCut(AIRLOCK_WIRE_DOOR_BOLTS))
				to_chat(user, "The door bolt control wire is cut - Door bolts permanently dropped.")
			else if(activate && lock())
				to_chat(user, "The door bolts have been dropped.")
			else if(!activate && unlock())
				to_chat(user, "The door bolts have been raised.")
		if("electrify_temporary")
			electrify(30 * activate, 1)
		if("electrify_permanently")
			electrify(-1 * activate, 1)
		if("open")
			if(welded)
				to_chat(user, "The airlock has been welded shut!")
			else if(locked)
				to_chat(user, "The door bolts are down!")
			else if(activate && density)
				open()
			else if(!activate && !density)
				close()
		if("safeties")
			set_safeties(!activate, 1)
		if("timing")
			if(isWireCut(AIRLOCK_WIRE_SPEED))
				to_chat(user, "The timing wire is cut - Cannot alter timing.")
			else if(activate && normalspeed)
				normalspeed = FALSE
			else if(!activate && !normalspeed)
				normalspeed = TRUE
		if("lights")
			if(isWireCut(AIRLOCK_WIRE_LIGHT))
				to_chat(user, "The lights wire is cut - The door lights are permanently disabled.")
			else if(!activate && lights)
				lights = FALSE
				to_chat(user, "The door lights have been disabled.")
			else if(activate && !lights)
				lights = TRUE
				to_chat(user, "The door lights have been enabled.")
		else
			return FALSE

	update_icon()
	return TRUE
