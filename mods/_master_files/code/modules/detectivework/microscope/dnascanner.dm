/obj/machinery/computer/dnaforensics/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null)
	if(!is_powered() || user.stat || user.restrained())
		return
	tgui_interact(user)

/obj/machinery/computer/dnaforensics/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/dnaforensics/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DnaForensics", "QuikScan DNA Analyzer")
		ui.open()

/obj/machinery/computer/dnaforensics/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"powered" = !!is_powered(),
		"scan_progress" = clamp(round(scanner_progress), 0, 100),
		"scanning" = !!scanning,
		"bloodsamp" = bloodsamp ? bloodsamp.name : "",
		"bloodsamp_desc" = bloodsamp ? (bloodsamp.desc ? html_decode(bloodsamp.desc) : "No information on record.") : "",
		"lidstate" = !!closed,
	)

/obj/machinery/computer/dnaforensics/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!is_powered())
		return FALSE
	var/mob/user = ui.user
	switch(action)
		if("scanItem")
			if(scanning)
				scanning = 0
				update_icon()
			else if(!bloodsamp)
				to_chat(user, SPAN_WARNING("Insert an item to scan."))
				return FALSE
			else if(!closed)
				to_chat(user, SPAN_NOTICE("Please close sample lid before initiating scan."))
				return FALSE
			else
				scanner_progress = 0
				scanning = 1
				to_chat(user, SPAN_NOTICE("Scan initiated."))
				update_icon()
		if("ejectItem")
			if(!bloodsamp || scanning)
				return FALSE
			bloodsamp.forceMove(src.loc)
			bloodsamp = null
		if("toggleLid")
			if(scanning)
				to_chat(user, SPAN_WARNING("You can't do that while [src] is scanning!"))
				return FALSE
			closed = !closed
			update_icon()
		else
			return FALSE
	add_fingerprint(user)
	return TRUE
