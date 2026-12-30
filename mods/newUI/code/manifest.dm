GLOBAL_TYPED_NEW(manifest_state, /datum/topic_state/manifest)

/datum/topic_state/manifest/can_use_topic(src_object, mob/user)
	return STATUS_INTERACTIVE

/datum/nano_module/manifest
	var/ooc = FALSE

/datum/nano_module/manifest/CanUseTopic(mob/user, datum/topic_state/state = GLOB.manifest_state)
	. = ..()

/datum/nano_module/manifest/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.manifest_state)
	tgui_interact(user)

/datum/nano_module/manifest/Topic(href, href_list, state)
	if(..())
		return TRUE

/datum/nano_module/manifest/tgui_state(mob/user)
	return GLOB.tgui_always_state

/datum/nano_module/manifest/tgui_host(mob/user)
	return src

/datum/nano_module/manifest/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "CrewManifest", "Crew Manifest")
		ui.open()

/datum/nano_module/manifest/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/raw_departments = tgui_build_manifest_departments()
	var/list/departments = list()
	for(var/list/dept as anything in raw_departments)
		if(ooc)
			departments += list(dept)
			continue
		var/list/visible = list()
		var/list/entries = dept["entries"]
		for(var/list/entry as anything in entries)
			if(entry["status"] == "Stored")
				continue
			visible += list(entry)
		if(length(visible))
			departments += list(list(
				"id" = dept["id"],
				"name" = dept["name"],
				"entries" = visible,
			))
	return list(
		"station_name" = station_name(),
		"ooc" = !!ooc,
		"departments" = departments,
	)
