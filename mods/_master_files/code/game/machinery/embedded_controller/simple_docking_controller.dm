/obj/machinery/embedded_controller/radio/simple_docking_controller/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/nanoui/master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/simple_docking_controller/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/embedded_controller/radio/simple_docking_controller/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SimpleDockingConsole", name)
		ui.open()

/obj/machinery/embedded_controller/radio/simple_docking_controller/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer/file/embedded_program/docking/simple/docking_program = program
	if(!istype(docking_program))
		return list("offline" = TRUE)
	var/list/door_status = docking_program.memory["door_status"]
	return list(
		"docking_status" = docking_program.get_docking_status(),
		"override_enabled" = !!docking_program.override_enabled,
		"door_state" = islist(door_status) ? door_status["state"] : "unknown",
		"door_lock" = islist(door_status) ? door_status["lock"] : "unknown",
	)

/obj/machinery/embedded_controller/radio/simple_docking_controller/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!istype(program))
		return FALSE
	if(!(action in list("force_door", "toggle_override")))
		return FALSE
	if(program.receive_user_command(action))
		add_fingerprint(ui.user)
		return TRUE
	return FALSE
