/obj/machinery/computer/crew/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/crew/interact(mob/user)
	tgui_interact(user)

/obj/machinery/computer/crew/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/computer/crew/tgui_interact(mob/user, datum/tgui/ui)
	if(!crew_monitor)
		crew_monitor = new(src)
	crew_monitor.tgui_interact(user, ui)
