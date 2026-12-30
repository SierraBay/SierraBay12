/datum/computer_file/program/crushercontrol
	filename = "crushercontrol"
	filedesc = "Crusher Control"
	extended_desc = "Application to Control the Crusher"
	program_icon_state = "supply"
	size = 8
	required_access = access_cargo
	usage_flags = PROGRAM_TELESCREEN | PROGRAM_CONSOLE
	nanomodule_path = /datum/nano_module/program/crushercontrol/

/datum/nano_module/program/crushercontrol/
	name = "Crusher Control"
	var/message = "" // Message to return to the user
	var/extending = 0 //If atleast one of the pistons is extending
	var/list/pistons = list() //List of pistons linked to the program
	var/list/airlocks = list() //List of airlocks linked to the program
	var/list/status_airlocks = list() //Status of the airlocks
	var/list/status_pistons = list() //Status of the pistons

/datum/nano_module/program/crushercontrol/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/crushercontrol/Topic(href, href_list)
	if(..())
		return 1

	if(href_list["initialize"])
		pistons = list()
		for(var/obj/machinery/crusher_base/piston in orange(10,src.host))
			pistons += piston

		airlocks = list()
		for(var/obj/machinery/door/airlock/arlk in orange(10,src.host))
			if( arlk.id_tag != "crusher")
				continue
			airlocks += arlk

		airlock_open()

	if(href_list["hatch_open"])
		message = "Opening the Hatch"
		airlock_open()

	if(href_list["hatch_close"])
		message = "Closing the Hatch"
		airlock_close()

	if(href_list["crush"])
		message = "Crushing"
		airlock_close()
		crush_start()

	if(href_list["abort"])
		message = "Aborting"
		crush_stop()

	if(href_list["close"])
		message = null


/datum/nano_module/program/crushercontrol/proc/airlock_open()
	for(var/thing in airlocks)
		var/obj/machinery/door/airlock/airlock = thing
		if (!airlock.cur_command)
			// Not using do_command so that the command queuer works.
			airlock.cur_command = "secure_open"
			airlock.execute_current_command()

/datum/nano_module/program/crushercontrol/proc/airlock_close()
	for(var/thing in airlocks)
		var/obj/machinery/door/airlock/airlock = thing
		if (!airlock.cur_command)
			airlock.cur_command = "secure_close"
			airlock.execute_current_command()

/datum/nano_module/program/crushercontrol/proc/crush_start()
	for(var/obj/machinery/crusher_base/piston in pistons)
		piston.crush_start()

/datum/nano_module/program/crushercontrol/proc/crush_stop()
	for(var/obj/machinery/crusher_base/piston in pistons)
		piston.crush_abort()

/obj/item/modular_computer/telescreen/preset/trashcompactor/install_default_programs()
	..()
	var/datum/extension/interactive/ntos/os = get_extension(src, /datum/extension/interactive/ntos)
	if(os)
		os.create_file(new/datum/computer_file/program/crushercontrol())
		os.set_autorun("crushercontrol")

/datum/nano_module/program/crushercontrol/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	if(!program?.computer?.on || !program.computer.host_status())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCrusherControl", name)
		ui.open()

/datum/nano_module/program/crushercontrol/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/piston_rows = list()
	var/list/airlock_rows = list()
	var/list/valid_pistons = list()
	var/list/valid_airlocks = list()

	extending = FALSE

	var/i = 1
	for(var/obj/machinery/crusher_base/piston in pistons)
		if(QDELETED(piston))
			continue
		valid_pistons += piston
		var/num_progress = clamp(piston.get_num_progress(), 0, 100)
		var/is_blocked = !!piston.is_blocked()
		var/action = piston.get_action()
		if(action == "extend")
			extending = TRUE
		piston_rows += list(list(
			"piston" = i,
			"progress" = num_progress,
			"blocked" = is_blocked,
			"action" = action,
			"status" = piston.get_status(),
			"valve_open" = !!piston.valve_open,
		))
		i++
	pistons = valid_pistons
	status_pistons = piston_rows

	i = 1
	for(var/obj/machinery/door/airlock/airlock in airlocks)
		if(QDELETED(airlock))
			continue
		valid_airlocks += airlock
		airlock_rows += list(list(
			"airlock" = i,
			"name" = airlock.name,
			"open" = !airlock.density,
			"locked" = !!airlock.locked,
			"cur_command" = airlock.cur_command,
		))
		i++
	airlocks = valid_airlocks
	status_airlocks = airlock_rows

	data["message"] = istext(message) && length(message) ? message : null
	data["airlock_count"] = length(airlocks)
	data["piston_count"] = length(pistons)
	data["status_airlocks"] = status_airlocks
	data["status_pistons"] = status_pistons
	data["extending"] = !!extending
	return data

/datum/nano_module/program/crushercontrol/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui?.user
	if(!user || !program?.computer?.on || !program.computer.host_status())
		return FALSE
	switch(action)
		if("initialize")
			var/atom/origin = nano_host()
			pistons = list()
			airlocks = list()
			if(origin)
				for(var/obj/machinery/crusher_base/piston in orange(10, origin))
					pistons += piston
				for(var/obj/machinery/door/airlock/arlk in orange(10, origin))
					if(arlk.id_tag != "crusher")
						continue
					airlocks += arlk
			airlock_open()
			message = "Crusher initialized: [length(pistons)] piston(s), [length(airlocks)] airlock(s)."
			return TRUE
		if("hatch_open")
			if(!length(airlocks))
				return FALSE
			message = "Opening the Hatch"
			airlock_open()
			return TRUE
		if("hatch_close")
			if(!length(airlocks))
				return FALSE
			message = "Closing the Hatch"
			airlock_close()
			return TRUE
		if("crush")
			if(!length(pistons))
				return FALSE
			message = "Crushing"
			airlock_close()
			crush_start()
			return TRUE
		if("abort")
			if(!length(pistons))
				return FALSE
			message = "Aborting"
			crush_stop()
			return TRUE
		if("close")
			message = null
			return TRUE
	return FALSE
