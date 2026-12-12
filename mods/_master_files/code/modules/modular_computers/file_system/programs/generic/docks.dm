/datum/nano_module/program/docking/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/docking/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosDockingControl", name)
		ui.open()

/datum/nano_module/program/docking/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/docks = list()
	for(var/docktag in docking_controllers)
		var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[docktag]
		if(!istype(P))
			continue
		var/status_key = P.get_docking_status()
		var/docking_attempt = !!(P.tag_target && !P.dock_state)
		var/docked = !!(P.tag_target && (P.dock_state == STATE_DOCKED))
		docks += list(list(
			"tag" = P.id_tag,
			"location" = html_decode(P.get_name()),
			"status" = capitalize(status_key),
			"status_key" = status_key,
			"docking_attempt" = docking_attempt,
			"docked" = docked,
			"codes" = P.docking_codes ? P.docking_codes : null,
		))
	data["docks"] = docks
	return data

/datum/nano_module/program/docking/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(action == "refresh")
		refresh_docks()
		return TRUE

	var/tag = params["tag"]
	if(!istext(tag) || !length(tag) || !(tag in docking_controllers))
		return FALSE

	var/datum/computer/file/embedded_program/docking/P = SSshuttle.docking_registry[tag]
	if(!istype(P))
		return FALSE

	var/mob/user = ui.user
	switch(action)
		if("edit_code")
			if(params["clear"])
				P.docking_codes = null
				return TRUE
			var/newcode
			if(istext(params["code"]))
				newcode = trim_left(trim_right(sanitizeSafe(params["code"], MAX_NAME_LEN, encode = 0)))
			else
				newcode = tgui_input_text(user, "Input new docking codes", "Docking codes", P.docking_codes, MAX_NAME_LEN)
				if(QDELETED(src) || QDELETED(ui) || tgui_status(user, state) != STATUS_INTERACTIVE || !(tag in docking_controllers))
					return FALSE
				if(isnull(newcode))
					return FALSE
				newcode = trim_left(trim_right(newcode))
			if(!length(newcode))
				return FALSE
			P.docking_codes = uppertext(newcode)
			return TRUE

		if("dock")
			return !!P.receive_user_command("dock")

		if("undock")
			return !!P.receive_user_command("undock")

	return FALSE
