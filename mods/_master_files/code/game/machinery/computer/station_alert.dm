/obj/machinery/computer/station_alert/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/station_alert/ui_interact(mob/user)
	tgui_interact(user)

/obj/machinery/computer/station_alert/tgui_interact(mob/user, datum/tgui/ui)
	if(alarm_monitor)
		alarm_monitor.tgui_interact(user, ui)
