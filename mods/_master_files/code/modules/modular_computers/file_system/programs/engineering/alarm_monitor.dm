/datum/nano_module/program/alarm_monitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/alarm_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/alarm_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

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
