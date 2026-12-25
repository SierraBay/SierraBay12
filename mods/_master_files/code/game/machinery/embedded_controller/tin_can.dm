/obj/machinery/embedded_controller/radio/airlock/tin_can/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/tin_can/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "TinCanController", name)
		ui.open()

/obj/machinery/embedded_controller/radio/airlock/tin_can/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer/file/embedded_program/airlock/tin_can/our_program = program
	if(!istype(our_program))
		return list("offline" = TRUE)
	return list(
		"chamber_pressure" = round(our_program.memory["internal_sensor_pressure"]),
		"external_pressure" = round(our_program.memory["external_sensor_pressure"]),
		"exterior_status" = our_program.memory["exterior_status"],
		"door_safety" = !!our_program.door_safety,
		"state" = our_program.state,
	)

/obj/machinery/embedded_controller/radio/airlock/tin_can/get_tgui_allowed_commands()
	var/static/list/allowed_commands = list(
		"fill_atmos",
		"evacuate_atmos",
		"seal",
		"toggle_door_safety",
	)
	return allowed_commands
