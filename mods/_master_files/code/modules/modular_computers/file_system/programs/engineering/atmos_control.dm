/datum/nano_module/program/atmos_control/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/atmos_control/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/atmos_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/atmos_control/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosAtmosControl", name)
		ui.open()
	ui_ref = ui

/datum/nano_module/program/atmos_control/proc/get_accessible_alarms()
	var/list/source_list = length(monitored_alarms) ? monitored_alarms : SSmachines.get_machinery_of_type(/obj/machinery/alarm)
	var/host_z = get_host_z()
	var/list/result = list()
	for(var/obj/machinery/alarm/alarm as anything in source_list)
		if(QDELETED(alarm))
			continue
		if(!length(monitored_alarms) && (!host_z || !AreConnectedZLevels(host_z, alarm.z)))
			continue
		result += alarm
	return result

/datum/nano_module/program/atmos_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/alarms = list()
	var/list/alarms_alert = list()
	var/list/alarms_danger = list()

	for(var/obj/machinery/alarm/alarm as anything in get_accessible_alarms())
		var/danger_level = max(alarm.danger_level, alarm.alarm_area ? alarm.alarm_area.atmosalm : 0)
		var/list/entry = list(
			"name" = alarm.name,
			"ref" = any2ref(alarm),
			"danger" = danger_level,
		)
		if(danger_level == 2)
			alarms_alert += list(entry)
		else if(danger_level == 1)
			alarms_danger += list(entry)
		else
			alarms += list(entry)

	data["alarms"] = sortByKey(alarms, "name")
	data["alarmsAlert"] = sortByKey(alarms_alert, "name")
	data["alarmsDanger"] = sortByKey(alarms_danger, "name")
	return data

/datum/nano_module/program/atmos_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(action != "alarm")
		return FALSE

	var/alarm_ref = params["alarm"]
	if(!istext(alarm_ref))
		return FALSE

	var/obj/machinery/alarm/alarm = locate(alarm_ref)
	if(!istype(alarm) || !(alarm in get_accessible_alarms()))
		return FALSE

	var/datum/tgui_state/air_alarm/alarm_state = generate_tgui_state(alarm)
	var/datum/tgui/alarm_ui = SStgui.try_update_ui(ui.user, alarm)
	if(!alarm_ui)
		alarm_ui = new(ui.user, alarm, "AirAlarm", alarm.name, ui)
		alarm_ui.state = alarm_state
		alarm_ui.open()
	else
		alarm_ui.state = alarm_state
	return TRUE

/datum/nano_module/program/atmos_control/proc/generate_tgui_state(obj/machinery/alarm/air_alarm)
	var/datum/tgui_state/air_alarm/state = new()
	state.atmos_control = src
	state.air_alarm = air_alarm
	return state

/datum/tgui_state/air_alarm
	var/datum/nano_module/program/atmos_control/atmos_control = null
	var/obj/machinery/alarm/air_alarm = null

/datum/tgui_state/air_alarm/Destroy()
	atmos_control = null
	air_alarm = null
	return ..()

/datum/tgui_state/air_alarm/can_use_topic(src_object, mob/user)
	if(!user || !atmos_control || QDELETED(atmos_control) || !air_alarm || QDELETED(air_alarm))
		return STATUS_CLOSE
	if(alarm_has_access(user))
		return STATUS_INTERACTIVE
	return STATUS_UPDATE

/datum/tgui_state/air_alarm/proc/alarm_has_access(mob/user)
	return user && (isAI(user) || atmos_control.access.allowed(user) || atmos_control.emagged || air_alarm.rcon_setting == RCON_YES || (air_alarm.alarm_area && air_alarm.alarm_area.atmosalm && air_alarm.rcon_setting == RCON_AUTO))
