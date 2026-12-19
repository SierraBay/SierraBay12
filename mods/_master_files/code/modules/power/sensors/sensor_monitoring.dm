/obj/machinery/computer/power_monitor/Destroy()
	QDEL_NULL(power_monitor)
	return ..()

/obj/machinery/computer/power_monitor/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/power_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/power_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!power_monitor)
		power_monitor = new(src)
	power_monitor.tgui_interact(user, ui)
