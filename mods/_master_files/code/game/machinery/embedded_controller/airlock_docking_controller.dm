/obj/machinery/embedded_controller/radio/airlock/docking_port/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/docking_port/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DockingAirlockController", name)
		ui.open()

/obj/machinery/embedded_controller/radio/airlock/docking_port/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer/file/embedded_program/docking/airlock/docking_program = program
	var/datum/computer/file/embedded_program/airlock/docking/airlock_program = istype(docking_program) ? docking_program.airlock_program : null
	if(!istype(docking_program) || !istype(airlock_program))
		return list("offline" = TRUE)
	return list(
		"name" = docking_program.get_name(),
		"chamber_pressure" = round(airlock_program.memory["chamber_sensor_pressure"]),
		"exterior_status" = airlock_program.memory["exterior_status"],
		"interior_status" = airlock_program.memory["interior_status"],
		"processing" = !!airlock_program.memory["processing"],
		"docking_status" = docking_program.get_docking_status(),
		"airlock_disabled" = !(docking_program.undocked() || docking_program.override_enabled),
		"override_enabled" = !!docking_program.override_enabled,
		"docking_codes" = docking_program.docking_codes,
		"can_dock" = !!docking_program.tag_target,
	)

/obj/machinery/embedded_controller/radio/airlock/docking_port/get_tgui_allowed_commands()
	var/static/list/allowed_commands = list(
		"toggle_override",
		"dock",
		"undock",
		"cycle_ext",
		"cycle_int",
		"force_ext",
		"force_int",
		"abort",
	)
	return allowed_commands
