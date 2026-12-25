/obj/machinery/vitals_monitor/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/vitals_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/vitals_monitor/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PatientMonitoringConsole", "Vitals Monitor")
		ui.open()

/obj/machinery/vitals_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = tgui_patient_monitoring_data(victim, detailed)
	data["connected_table"] = !!connected_optable
	data["supports_controls"] = TRUE
	data["beep"] = !!beep
	data["read_alerts"] = !!read_alerts

	var/list/active_alerts = list()
	for(var/alert_idx in 1 to length(alerts))
		if(alerts[alert_idx])
			active_alerts += alerts[alert_idx]
	data["alerts"] = active_alerts
	return data

/obj/machinery/vitals_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("toggle_beep")
			beep = !beep
			update_icon()
			return TRUE
		if("toggle_alerts")
			read_alerts = !read_alerts
			update_icon()
			return TRUE
		if("disconnect_table")
			update_optable(null)
			update_victim(null)
			return TRUE
		if("release_patient")
			update_victim(null)
			return TRUE

	return FALSE
