/obj/machinery/embedded_controller/radio/airlock/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/embedded_controller/radio/airlock/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AirlockController", name)
		ui.open()

/obj/machinery/embedded_controller/radio/airlock/proc/get_tgui_allowed_commands()
	var/static/list/allowed_commands = list(
		"cycle_ext",
		"cycle_int",
		"cycle_ext_door",
		"cycle_int_door",
		"force_ext",
		"force_int",
		"purge",
		"secure",
		"abort",
	)
	return allowed_commands

/obj/machinery/embedded_controller/radio/airlock/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!istype(program))
		return FALSE

	if(!(action in get_tgui_allowed_commands()))
		return FALSE

	if(program.receive_user_command(action))
		add_fingerprint(ui.user)
		return TRUE
	return FALSE

/obj/machinery/embedded_controller/radio/airlock/advanced_airlock_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/advanced_airlock_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(program))
		return list("offline" = TRUE, "mode" = "advanced")
	return list(
		"mode" = "advanced",
		"chamber_pressure" = round(program.memory["chamber_sensor_pressure"]),
		"external_pressure" = round(program.memory["external_sensor_pressure"]),
		"internal_pressure" = round(program.memory["internal_sensor_pressure"]),
		"exterior_status" = program.memory["exterior_status"],
		"interior_status" = program.memory["interior_status"],
		"processing" = !!program.memory["processing"],
		"purge" = !!program.memory["purge"],
		"secure" = !!program.memory["secure"],
	)

/obj/machinery/embedded_controller/radio/airlock/airlock_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/airlock_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(program))
		return list("offline" = TRUE, "mode" = "simple")
	return list(
		"mode" = "simple",
		"chamber_pressure" = round(program.memory["chamber_sensor_pressure"]),
		"exterior_status" = program.memory["exterior_status"],
		"interior_status" = program.memory["interior_status"],
		"processing" = !!program.memory["processing"],
	)

/obj/machinery/embedded_controller/radio/airlock/access_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/access_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(program))
		return list("offline" = TRUE, "mode" = "access")
	return list(
		"mode" = "access",
		"exterior_status" = program.memory["exterior_status"],
		"interior_status" = program.memory["interior_status"],
		"processing" = !!program.memory["processing"],
	)
