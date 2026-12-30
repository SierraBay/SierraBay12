/datum/computer_file/program/power_monitor
	filename = "powermonitor"
	filedesc = "Power Monitoring"
	nanomodule_path = /datum/nano_module/program/power_monitor
	program_icon_state = "power_monitor"
	program_key_state = "power_key"
	program_menu_icon = "battery-3"
	extended_desc = "This program connects to sensors to provide information about electrical systems"
	ui_header = "power_norm.gif"
	required_access = access_engine
	requires_ntnet = TRUE
	network_destination = "power monitoring system"
	size = 9
	category = PROG_ENG
	var/has_alert = 0

/datum/computer_file/program/power_monitor/process_tick()
	..()
	var/datum/nano_module/program/power_monitor/NMA = NM
	if(istype(NMA) && NMA.has_alarm())
		if(!has_alert)
			program_icon_state = "power_monitor_warn"
			ui_header = "power_warn.gif"
			update_computer_icon(FALSE)
			has_alert = 1
	else
		if(has_alert)
			program_icon_state = "power_monitor"
			ui_header = "power_norm.gif"
			update_computer_icon(FALSE)
			has_alert = 0

/datum/nano_module/program/power_monitor
	name = "Power monitor"
	available_to_ai = TRUE
	var/list/grid_sensors
	var/active_sensor = null	//name_tag of the currently selected sensor

/datum/nano_module/program/power_monitor/New()
	..()
	refresh_sensors()

/datum/nano_module/program/power_monitor/Destroy()
	for(var/grid_sensor in grid_sensors)
		remove_sensor(grid_sensor, FALSE)
	grid_sensors = null
	. = ..()

// Checks whether there is an active alarm, if yes, returns 1, otherwise returns 0.
/datum/nano_module/program/power_monitor/proc/has_alarm()
	for(var/obj/machinery/power/sensor/S in grid_sensors)
		if(S.check_grid_warning())
			return 1
	return 0

// If PC is not null header template is loaded. Use PC.get_header_data() to get relevant nanoui data from it. All data entries begin with "PC_...."
// In future it may be expanded to other modular computer devices.
/datum/nano_module/program/power_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

// Refreshes list of active sensors kept on this computer.
/datum/nano_module/program/power_monitor/proc/refresh_sensors()
	grid_sensors = list()
	var/connected_z_levels = GetConnectedZlevels(get_host_z())
	for(var/obj/machinery/power/sensor/S as anything in SSmachines.get_machinery_of_type(/obj/machinery/power/sensor))
		if((S.long_range) || (S.loc.z in connected_z_levels)) // Consoles have range on their Z-Level. Sensors with long_range var will work between Z levels.
			if(S.name_tag == "#UNKN#") // Default name. Shouldn't happen!
				warning("Powernet sensor with unset ID Tag! [S.x]X [S.y]Y [S.z]Z")
			else
				grid_sensors += S
				GLOB.destroyed_event.register(S, src, TYPE_PROC_REF(/datum/nano_module/program/power_monitor, remove_sensor))

/datum/nano_module/program/power_monitor/proc/remove_sensor(removed_sensor, update_ui = TRUE)
	if(active_sensor == removed_sensor)
		active_sensor = null
		if(update_ui)
			SSnano.update_uis(src)
	grid_sensors -= removed_sensor
	GLOB.destroyed_event.unregister(removed_sensor, src, TYPE_PROC_REF(/datum/nano_module/program/power_monitor, remove_sensor))

// Allows us to process UI clicks, which are relayed in form of hrefs.
/datum/nano_module/program/power_monitor/Topic(href, href_list)
	if(..())
		return 1
	if( href_list["clear"] )
		active_sensor = null
		. = 1
	if( href_list["refresh"] )
		refresh_sensors()
		. = 1
	else if( href_list["setsensor"] )
		active_sensor = href_list["setsensor"]
		. = 1

/datum/nano_module/program/power_monitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/power_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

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
