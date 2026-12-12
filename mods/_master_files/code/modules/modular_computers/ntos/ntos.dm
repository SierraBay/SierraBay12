/datum/extension/interactive/ntos/system_shutdown()
	. = ..()
	SStgui?.close_uis(src)

/datum/extension/interactive/ntos/process_updates()
	var/was_updating = updating
	. = ..()
	if(was_updating)
		SStgui?.update_uis(src)
