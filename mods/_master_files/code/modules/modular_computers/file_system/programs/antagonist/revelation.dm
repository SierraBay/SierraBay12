/datum/nano_module/program/revelation/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/revelation/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosRevelation", name)
		ui.open()

/datum/nano_module/program/revelation/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer_file/program/revelation/PRG = program
	if(!istype(PRG))
		return list()

	var/list/data = get_ntos_header_data(user)
	data["PC_device_theme"] = "syndicate"
	data["armed"] = !!PRG.armed
	data["filedesc"] = PRG.filedesc
	return data

/datum/nano_module/program/revelation/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/computer_file/program/revelation/PRG = program
	if(!istype(PRG))
		return FALSE

	switch(action)
		if("PRG_arm")
			PRG.armed = !PRG.armed
			return TRUE

		if("PRG_activate")
			if(!PRG.armed)
				return FALSE
			PRG.activate()
			SStgui.close_uis(src)
			return TRUE

		if("PRG_obfuscate")
			var/raw_name = params["name"]
			if(!istext(raw_name))
				return FALSE
			var/newname = sanitizeSafe(raw_name, MAX_NAME_LEN, encode = 0)
			if(!length(newname) || PRG.program_state != PROGRAM_STATE_ACTIVE)
				return FALSE
			PRG.filedesc = newname
			if(ntnet_global)
				for(var/datum/computer_file/program/P as anything in ntnet_global.available_station_software)
					if(PRG.filedesc == P.filedesc)
						PRG.program_menu_icon = P.program_menu_icon
						break
			return TRUE

	return FALSE
