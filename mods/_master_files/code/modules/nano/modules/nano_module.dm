/datum/nano_module/program/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/ui_assets(mob/user)
	var/list/assets = list()
	if(program?.computer)
		assets |= program.computer.ui_assets(user)
	assets |= get_asset_datum(/datum/asset/simple/paper)
	return assets

/datum/nano_module/program/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client)
		return STATUS_CLOSE
	if(program && program.program_state != PROGRAM_STATE_ACTIVE)
		return STATUS_CLOSE
	if(program?.computer)
		if(!program.computer.on || !program.computer.host_status())
			return STATUS_CLOSE
		return min(..(), program.computer.tgui_status(user, state))
	var/atom/host_atom = nano_host()
	if(istype(host_atom, /obj/machinery))
		return min(..(), host_atom.tgui_status(user, state))
	return ..()

/datum/nano_module/program/tgui_close(mob/user)
	if(program?.computer)
		program.computer.window_closed(program, user)
	return ..()

/datum/nano_module/program/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(program?.computer && handle_ntos_tgui_act(action, params, ui.user))
		return TRUE

/datum/nano_module/program/proc/get_ntos_header_data(mob/user)
	if(program?.computer)
		return program.computer.get_tgui_header_data(user, program)
	var/theme = user?.get_preference_value(/datum/client_preference/ntos_theme)
	return list(
		"PC_hasheader" = FALSE,
		"PC_device_theme" = (istext(theme) && length(theme)) ? theme : "ntos",
	)

/datum/nano_module/program/proc/handle_ntos_tgui_act(action, list/params, mob/user)
	if(!program?.computer)
		return FALSE
	switch(action)
		if("PC_exit", "PC_minimize")
			var/target_name = params["name"]
			if(!istext(target_name) || !length(target_name))
				target_name = program.filename
			var/handled = program.computer.handle_ntos_action(action, target_name, user)
			if(handled)
				program.computer.handle_interact_feedback(user)
			SStgui.close_uis(src)
			return TRUE
		if("PC_shutdown")
			program.computer.handle_ntos_action(action, 1, user)
			SStgui.close_uis(src)
			return TRUE
		if("PC_camera", "PC_terminal", "PC_enable_update", "PC_disable_update")
			var/handled = program.computer.handle_ntos_action(action, 1, user)
			if(handled)
				program.computer.handle_interact_feedback(user)
			return handled
		if("PC_enable_component", "PC_disable_component")
			var/comp_ref = params["ref"]
			if(isnull(comp_ref))
				comp_ref = params["param"]
			var/handled = program.computer.handle_ntos_action(action, comp_ref, user)
			if(handled)
				program.computer.handle_interact_feedback(user)
			return handled
	return FALSE
