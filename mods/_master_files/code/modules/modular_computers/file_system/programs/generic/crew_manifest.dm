/datum/nano_module/program/crew_manifest/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/crew_manifest/tgui_state(mob/user)
	return program ? ..() : GLOB.tgui_self_state

/datum/nano_module/program/crew_manifest/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCrewManifest", name)
		ui.open()

/datum/nano_module/program/crew_manifest/tgui_static_data(mob/user)
	var/list/data = list()
	data["station_name"] = station_name()
	return data

/datum/nano_module/program/crew_manifest/proc/build_manifest_departments()
	return tgui_build_manifest_departments()

/datum/nano_module/program/crew_manifest/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	if(!program)
		data["PC_hasheader"] = FALSE
	data["has_printer"] = !!program?.computer?.get_component(PART_PRINTER)
	data["departments"] = build_manifest_departments()
	return data

/datum/nano_module/program/crew_manifest/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	switch(action)
		if("print")
			if(!program?.computer?.get_component(PART_PRINTER))
				return TRUE
			print_text(html_crew_manifest(TRUE), ui.user)
			return TRUE

	return FALSE
