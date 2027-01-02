/datum/computer_file/program/atmos_control
	filename = "atmoscontrol"
	filedesc = "Atmosphere Control"
	nanomodule_path = /datum/nano_module/program/atmos_control
	program_icon_state = "atmos_control"
	program_key_state = "atmos_key"
	program_menu_icon = "shuffle"
	extended_desc = "This program allows remote control of air alarms. This program can not be run on tablet computers."
	required_access = access_atmospherics
	requires_ntnet = TRUE
	network_destination = "atmospheric control system"
	requires_ntnet_feature = NTNET_SYSTEMCONTROL
	usage_flags = PROGRAM_LAPTOP | PROGRAM_CONSOLE
	category = PROG_ENG
	size = 17

/datum/nano_module/program/atmos_control
	name = "Atmospherics Control"
	available_to_ai = TRUE
	var/obj/access = new()
	var/emagged = FALSE
	var/ui_ref
	var/list/monitored_alarms = list()

/datum/nano_module/program/atmos_control/New(atmos_computer, req_access, monitored_alarm_ids)
	// [SIERRA-EDIT]
	// Standalone /obj/machinery/computer/atmoscontrol passes (src, req_access, monitored_alarm_ids),
	// whereas modular computers pass (program, topic_manager, program). Guard before forwarding to ..().
	var/datum/topic_manager/TM = istype(req_access, /datum/topic_manager) ? req_access : null
	var/datum/computer_file/program/PRG = istype(monitored_alarm_ids, /datum/computer_file/program) ? monitored_alarm_ids : null
	..(atmos_computer, TM, PRG)

	if(islist(req_access))
		access.req_access = req_access
	else if(req_access && !TM)
		log_debug("\The [src] was given an unexpected req_access: [req_access]")

	if(islist(monitored_alarm_ids))
		for(var/obj/machinery/alarm/alarm as anything in SSmachines.get_machinery_of_type(/obj/machinery/alarm))
			if(alarm.alarm_id && (alarm.alarm_id in monitored_alarm_ids))
				monitored_alarms += alarm
		// machines may not yet be ordered at this point
		monitored_alarms = dd_sortedObjectList(monitored_alarms)
	// [/SIERRA-EDIT]

/datum/nano_module/program/atmos_control/Topic(href, href_list)
	if(..())
		return 1

	if(href_list["alarm"])
		if(ui_ref)
			var/obj/machinery/alarm/alarm = locate(href_list["alarm"]) in (length(monitored_alarms) ? monitored_alarms : SSmachines.machinery)
			if(alarm)
				var/datum/topic_state/TS = generate_state(alarm)
				alarm.ui_interact(usr, master_ui = ui_ref, state = TS)
		return 1

/datum/nano_module/program/atmos_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/atmos_control/proc/generate_state(air_alarm)
	var/datum/topic_state/air_alarm/state = new()
	state.atmos_control = src
	state.air_alarm = air_alarm
	return state

/datum/topic_state/air_alarm
	var/datum/nano_module/program/atmos_control/atmos_control	= null
	var/obj/machinery/alarm/air_alarm					= null

/datum/topic_state/air_alarm/can_use_topic(src_object, mob/user)
	if(alarm_has_access(user))
		return STATUS_INTERACTIVE
	return STATUS_UPDATE

/datum/topic_state/air_alarm/href_list(mob/user)
	var/list/extra_href = list()
	extra_href["remote_connection"] = 1
	extra_href["remote_access"] = alarm_has_access(user)

	return extra_href

/datum/topic_state/air_alarm/proc/alarm_has_access(mob/user)
	return user && (isAI(user) || atmos_control.access.allowed(user) || atmos_control.emagged || air_alarm.rcon_setting == RCON_YES || (air_alarm.alarm_area.atmosalm && air_alarm.rcon_setting == RCON_AUTO))

/datum/nano_module/program/atmos_control/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/atmos_control/tgui_state(mob/user)
	return GLOB.tgui_default_state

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
		)
		if(danger_level == 2)
			alarms_alert += list(entry)
		else if(danger_level == 1)
			alarms_danger += list(entry)
		else
			alarms += list(entry)

	data["alarms"] = sortByKey(alarms, "name")
	data["alarmsAlert"] = alarms_alert
	data["alarmsDanger"] = alarms_danger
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
