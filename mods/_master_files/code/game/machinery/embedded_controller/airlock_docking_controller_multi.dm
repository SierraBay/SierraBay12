/obj/machinery/embedded_controller/radio/docking_port_multi/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/docking_port_multi/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/embedded_controller/radio/docking_port_multi/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "MultiDockingConsole", name)
		ui.open()

/obj/machinery/embedded_controller/radio/docking_port_multi/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer/file/embedded_program/docking/multi/docking_program = program
	if(!istype(docking_program))
		return list("offline" = TRUE, "airlocks" = list())
	var/list/airlocks = list()
	for(var/child_tag in child_names)
		airlocks += list(list(
			"name" = child_names[child_tag],
			"override_enabled" = (docking_program.children_override[child_tag] == "enabled"),
		))
	return list(
		"docking_status" = docking_program.get_docking_status(),
		"airlocks" = airlocks,
	)

/obj/machinery/embedded_controller/radio/airlock/docking_port_multi/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/airlock/docking_port_multi/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DockingAirlockController", name)
		ui.open()

/obj/machinery/embedded_controller/radio/airlock/docking_port_multi/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	// Fix pre-existing unassigned airlock_program bug from core file
	var/datum/computer/file/embedded_program/airlock/multi_docking/airlock_program = program
	if(!istype(airlock_program))
		return list("offline" = TRUE)
	return list(
		"name" = name,
		"chamber_pressure" = round(airlock_program.memory["chamber_sensor_pressure"]),
		"exterior_status" = airlock_program.memory["exterior_status"],
		"interior_status" = airlock_program.memory["interior_status"],
		"processing" = !!airlock_program.memory["processing"],
		"docking_status" = airlock_program.master_status,
		"airlock_disabled" = !!(airlock_program.docking_enabled && !airlock_program.override_enabled),
		"override_enabled" = !!airlock_program.override_enabled,
		"can_dock" = FALSE,
	)

/obj/machinery/embedded_controller/radio/airlock/docking_port_multi/get_tgui_allowed_commands()
	var/static/list/allowed_commands = list(
		"toggle_override",
		"cycle_ext",
		"cycle_int",
		"force_ext",
		"force_int",
		"abort",
	)
	return allowed_commands
