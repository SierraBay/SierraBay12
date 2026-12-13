/obj/machinery/computer/atmos_alert/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/atmos_alert/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/computer/atmos_alert/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/atmos_alert/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AtmosAlert", name)
		ui.open()

/obj/machinery/computer/atmos_alert/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/list/major_alarms = list()
	var/list/minor_alarms = list()
	var/host_z = get_z(src)

	for(var/datum/alarm/alarm as anything in GLOB.atmosphere_alarm.major_alarms(host_z))
		major_alarms += list(list(
			"name" = alarm.alarm_name(),
			"ref" = any2ref(alarm),
		))

	for(var/datum/alarm/alarm as anything in GLOB.atmosphere_alarm.minor_alarms(host_z))
		minor_alarms += list(list(
			"name" = alarm.alarm_name(),
			"ref" = any2ref(alarm),
		))

	data["priority_alarms"] = major_alarms
	data["minor_alarms"] = minor_alarms
	return data

/obj/machinery/computer/atmos_alert/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(action != "clear_alarm")
		return FALSE

	var/alarm_ref = params["ref"]
	if(!istext(alarm_ref))
		return FALSE

	var/host_z = get_z(src)
	var/datum/alarm/alarm = locate(alarm_ref) in (GLOB.atmosphere_alarm.major_alarms(host_z) + GLOB.atmosphere_alarm.minor_alarms(host_z))
	if(!istype(alarm))
		return FALSE

	for(var/datum/alarm_source/alarm_source as anything in alarm.sources)
		var/obj/machinery/alarm/air_alarm = alarm_source.source
		if(!istype(air_alarm) || QDELETED(air_alarm))
			continue
		if(air_alarm.buildstage != 2 || air_alarm.inoperable() || air_alarm.shorted)
			continue
		if(air_alarm.aidisabled && issilicon(ui.user))
			continue
		if(air_alarm.alarm_area?.atmosalert(0, air_alarm))
			air_alarm.apply_danger_level(0)
		air_alarm.update_icon()
	return TRUE
