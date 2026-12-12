/datum/nano_module/program/power_monitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/power_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/power_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/power_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosPowerMonitor", "Power Monitoring Console")
		ui.open()

/datum/nano_module/program/power_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	if(!islist(grid_sensors))
		refresh_sensors()

	var/list/sensors = list()
	var/obj/machinery/power/sensor/focus = null

	for(var/obj/machinery/power/sensor/S as anything in grid_sensors)
		if(QDELETED(S))
			continue
		sensors += list(list(
			"name" = S.name_tag,
			"alarm" = !!S.check_grid_warning(),
		))
		if(!isnull(active_sensor) && S.name_tag == active_sensor)
			focus = S

	if(!focus && !isnull(active_sensor))
		active_sensor = null

	data["all_sensors"] = sensors
	data["focus"] = focus ? focus.return_reading_data() : null
	return data

/datum/nano_module/program/power_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("clear")
			active_sensor = null
			return TRUE
		if("refresh")
			refresh_sensors()
			return TRUE
		if("setsensor")
			var/target_name = params["setsensor"]
			if(!istext(target_name) || !length(target_name))
				return FALSE
			for(var/obj/machinery/power/sensor/S as anything in grid_sensors)
				if(!QDELETED(S) && S.name_tag == target_name)
					active_sensor = target_name
					return TRUE
			return FALSE

	return FALSE
