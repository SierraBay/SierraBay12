/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "EscapePodConsole", name)
		ui.open()

/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer/file/embedded_program/docking/simple/docking_program = program
	if(!istype(docking_program))
		return list("offline" = TRUE)
	var/list/door_status = docking_program.memory["door_status"]
	var/can_force = FALSE
	var/is_armed = FALSE
	if(istype(pod))
		if(istype(pod.arming_controller))
			is_armed = !!pod.arming_controller.armed
			can_force = !!(pod.can_force() || pod.can_launch())
	return list(
		"docking_status" = docking_program.get_docking_status(),
		"override_enabled" = !!docking_program.override_enabled,
		"door_state" = islist(door_status) ? door_status["state"] : "unknown",
		"door_lock" = islist(door_status) ? door_status["lock"] : "unknown",
		"can_force" = can_force,
		"is_armed" = is_armed,
		"pod_linked" = !!istype(pod),
	)

/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	switch(action)
		if("manual_arm")
			if(!istype(pod) || !istype(pod.arming_controller))
				return FALSE
			pod.arming_controller.arm()
			add_fingerprint(ui.user)
			return TRUE
		if("force_launch")
			if(!istype(pod) || !istype(pod.arming_controller))
				return FALSE
			if(pod.can_launch())
				pod.toggle_bds()
				pod.launch(src)
				add_fingerprint(ui.user)
				return TRUE
			else if(pod.can_force())
				pod.toggle_bds()
				GLOB.global_announcer.autosay("Несанкционированный запуск капсулы <b>[pod]</b>! Возможна разгерметизация!", "Эвакуационный Контроллер",, z)
				pod.force_launch(src)
				add_fingerprint(ui.user)
				return TRUE
			return FALSE
	return ..()

/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod_berth/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod_berth/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "EscapePodBerthConsole", name)
		ui.open()

/obj/machinery/embedded_controller/radio/simple_docking_controller/escape_pod_berth/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer/file/embedded_program/docking/simple/escape_pod_berth/docking_program = program
	if(!istype(docking_program))
		return list("offline" = TRUE)
	var/list/door_status = docking_program.memory["door_status"]
	return list(
		"docking_status" = docking_program.get_docking_status(),
		"override_enabled" = !!docking_program.override_enabled,
		"armed" = !!docking_program.armed,
		"door_state" = islist(door_status) ? door_status["state"] : "unknown",
		"door_lock" = islist(door_status) ? door_status["lock"] : "unknown",
	)
