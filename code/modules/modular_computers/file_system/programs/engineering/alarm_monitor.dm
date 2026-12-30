/datum/computer_file/program/alarm_monitor
	filename = "alarmmonitor"
	filedesc = "Alarm Monitoring"
	nanomodule_path = /datum/nano_module/program/alarm_monitor/engineering
	ui_header = "alarm_green.gif"
	program_icon_state = "alert-green"
	program_key_state = "atmos_key"
	program_menu_icon = "alert"
	extended_desc = "This program provides visual interface for the alarm system."
	requires_ntnet = TRUE
	network_destination = "alarm monitoring network"
	size = 5
	category = PROG_MONITOR
	var/has_alert = 0

/datum/computer_file/program/alarm_monitor/process_tick()
	..()
	var/datum/nano_module/program/alarm_monitor/NMA = NM
	if(istype(NMA) && NMA.has_major_alarms())
		if(!has_alert)
			program_icon_state = "alert-red"
			ui_header = "alarm_red.gif"
			update_computer_icon(FALSE)
			has_alert = 1
	else
		if(has_alert)
			program_icon_state = "alert-green"
			ui_header = "alarm_green.gif"
			update_computer_icon(FALSE)
			has_alert = 0
	return 1

/datum/nano_module/program/alarm_monitor
	name = "Alarm monitor"
	var/list_cameras = 0						// Whether or not to list camera references. A future goal would be to merge this with the enginering/security camera console. Currently really only for AI-use.
	var/list/datum/alarm_handler/alarm_handlers // The particular list of alarm handlers this alarm monitor should present to the user.
	available_to_ai = FALSE

/datum/nano_module/program/alarm_monitor/New()
	..()
	alarm_handlers = list()

/datum/nano_module/program/alarm_monitor/all
	available_to_ai = TRUE

/datum/nano_module/program/alarm_monitor/all/New()
	..()
	alarm_handlers = SSalarm.alarm_handlers

/datum/nano_module/program/alarm_monitor/engineering/New()
	..()
	alarm_handlers = list(GLOB.atmosphere_alarm, GLOB.camera_alarm, GLOB.fire_alarm, GLOB.power_alarm)

/datum/nano_module/program/alarm_monitor/security/New()
	..()
	alarm_handlers = list(GLOB.camera_alarm, GLOB.motion_alarm)

/datum/nano_module/program/alarm_monitor/proc/register_alarm(object, procName)
	for(var/datum/alarm_handler/AH in alarm_handlers)
		AH.register_alarm(object, procName)

/datum/nano_module/program/alarm_monitor/proc/unregister_alarm(object)
	for(var/datum/alarm_handler/AH in alarm_handlers)
		AH.unregister_alarm(object)

/datum/nano_module/program/alarm_monitor/proc/all_alarms()
	var/list/all_alarms = new()
	for(var/datum/alarm_handler/AH in alarm_handlers)
		all_alarms += AH.alarms(get_host_z())

	return all_alarms

/datum/nano_module/program/alarm_monitor/proc/major_alarms()
	var/list/all_alarms = new()
	for(var/datum/alarm_handler/AH in alarm_handlers)
		all_alarms += AH.major_alarms(get_host_z())

	return all_alarms

// Modified version of above proc that uses slightly less resources, returns 1 if there is a major alarm, 0 otherwise.
/datum/nano_module/program/alarm_monitor/proc/has_major_alarms()
	for(var/datum/alarm_handler/AH in alarm_handlers)
		if(AH.has_major_alarms(get_host_z()))
			return 1

	return 0

/datum/nano_module/program/alarm_monitor/proc/minor_alarms()
	var/list/all_alarms = new()
	for(var/datum/alarm_handler/AH in alarm_handlers)
		all_alarms += AH.minor_alarms(get_host_z())


	return all_alarms

/datum/nano_module/program/alarm_monitor/Topic(ref, href_list)
	if(..())
		return 1
	if(href_list["switchTo"])
		var/obj/machinery/camera/C = locate(href_list["switchTo"]) in cameranet.cameras
		if(!C)
			return

		usr.switch_to_camera(C)
		return 1

/datum/nano_module/program/alarm_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/alarm_monitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/alarm_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/alarm_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosAlarmMonitor", "Alarm Monitoring Console")
		ui.open()

/datum/nano_module/program/alarm_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/categories = list()
	var/host_z = get_host_z()
	var/src_z = get_z(src)
	var/user_is_ai = isAI(user)

	for(var/datum/alarm_handler/AH as anything in alarm_handlers)
		var/list/category_alarms = list()
		for(var/datum/alarm/A as anything in AH.major_alarms(src_z))
			if(!length(A.sources))
				continue
			var/datum/alarm_source/first_source = A.sources[1]
			if(!first_source?.source || !AreConnectedZLevels(host_z, get_z(first_source.source)))
				continue

			var/list/cameras = list()
			if(user_is_ai)
				for(var/obj/machinery/camera/C as anything in A.cameras())
					if(QDELETED(C))
						continue
					cameras += list(list(
						"name" = C.c_tag,
						"deact" = !C.can_use(),
						"camera" = any2ref(C),
					))

			var/list/lost_sources = list()
			for(var/datum/alarm_source/AS as anything in A.sources)
				if(!AS.source)
					lost_sources += AS.source_name

			category_alarms += list(list(
				"name" = A.alarm_name(),
				"origin_lost" = isnull(A.origin),
				"has_cameras" = !!length(cameras),
				"cameras" = cameras,
				"lost_sources" = length(lost_sources) ? english_list(lost_sources, nothing_text = "", and_text = ", ") : "",
			))

		categories += list(list(
			"category" = AH.category,
			"alarms" = category_alarms,
		))

	data["categories"] = categories
	return data

/datum/nano_module/program/alarm_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(action != "switchTo")
		return FALSE

	if(!isAI(ui.user))
		return FALSE

	var/cam_ref = params["ref"]
	if(!istext(cam_ref))
		return FALSE

	var/obj/machinery/camera/C = locate(cam_ref)
	if(!istype(C) || !(C in cameranet.cameras))
		return FALSE

	ui.user.switch_to_camera(C)
	return TRUE
