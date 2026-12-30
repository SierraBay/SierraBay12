/datum/computer_file/program/shields_monitor
	filename = "shieldsmonitor"
	filedesc = "Shield Generators Monitoring"
	nanomodule_path = /datum/nano_module/program/shields_monitor
	program_icon_state = "shield"
	program_key_state = "generic_key"
	program_menu_icon = "radio-on"
	extended_desc = "This program connects to shield generators and monitors their statuses."
	ui_header = "shield.gif"
	requires_ntnet = TRUE
	network_destination = "shields monitoring system"
	size = 10
	category = PROG_ENG

/datum/nano_module/program/shields_monitor
	name = "Shields monitor"
	available_to_ai = TRUE
	var/obj/machinery/power/shield_generator/active = null

/datum/nano_module/program/shields_monitor/Destroy()
	. = ..()
	deselect_shield()

/datum/nano_module/program/shields_monitor/proc/get_shields()
	var/list/shields = list()
	var/connected_z_levels = GetConnectedZlevels(get_host_z())
	for(var/obj/machinery/power/shield_generator/S as anything in GLOB.shield_generators)
		if(!(S.z in connected_z_levels))
			continue
		shields.Add(S)

	if(!(active in shields))
		deselect_shield()
	return shields

/datum/nano_module/program/shields_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/shields_monitor/Topic(href, href_list)
	if(..())
		return 1
	if( href_list["refresh"] )
		get_shields()
		return 1
	if( href_list["return"] )
		deselect_shield()
		return 1
	if( href_list["ref"] )
		var/list/shields = get_shields()
		var/obj/machinery/power/shield_generator/S = locate(href_list["ref"]) in shields
		if(S)
			deselect_shield()
			GLOB.destroyed_event.register(S, src, TYPE_PROC_REF(/datum/nano_module/program/shields_monitor, deselect_shield))
			active = S
		return 1

/datum/nano_module/program/shields_monitor/proc/deselect_shield(source)
	if(!active)
		return
	GLOB.destroyed_event.unregister(active, src)
	active = null
	if(source) // source is only set if called by the shield destroyed event, which is the only time we want to update the UI
		SSnano.update_uis(src)

/datum/nano_module/program/shields_monitor/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/shields_monitor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/shields_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosShieldsMonitor", "Shield Generators Monitoring")
		ui.open()

/datum/nano_module/program/shields_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/list/shields = get_shields()

	if(istype(active))
		var/area/A = get_area(active)
		var/max_mj = round(active.max_energy / 1000000, 0.1)
		var/cur_mj = round(active.current_energy / 1000000, 0.1)
		var/total_segments = active.field_segments ? length(active.field_segments) : 0
		var/damaged_count = active.damaged_segments ? length(active.damaged_segments) : 0

		data["active"] = TRUE
		data["area_name"] = A ? A.name : "Unknown"
		data["running"] = active.running
		data["modes"] = active.get_flag_descriptions()
		data["overloaded"] = !!active.overloaded
		data["mitigation_max"] = active.mitigation_max
		data["mitigation_physical"] = round(active.mitigation_physical, 0.1)
		data["mitigation_em"] = round(active.mitigation_em, 0.1)
		data["mitigation_heat"] = round(active.mitigation_heat, 0.1)
		data["field_integrity"] = active.field_integrity()
		data["max_energy"] = max_mj
		data["current_energy"] = cur_mj
		data["percentage_energy"] = (max_mj > 0) ? round(cur_mj / max_mj * 100) : null
		data["total_segments"] = total_segments
		data["functional_segments"] = total_segments - damaged_count
		data["field_radius"] = active.field_radius
		data["input_cap_kw"] = round(active.input_cap / 1000)
		data["upkeep_power_usage"] = round(active.upkeep_power_usage / 1000, 0.1)
		data["power_usage"] = round(active.power_usage / 1000)
		data["hacked"] = !!active.hacked
		data["offline_for"] = active.offline_for * 2
		data["pos_x"] = active.x
		data["pos_y"] = active.y
		data["pos_z"] = active.z
		data["shields"] = list()
		return data

	var/list/shields_info = list()
	for(var/obj/machinery/power/shield_generator/S as anything in shields)
		if(QDELETED(S))
			continue
		var/area/A = get_area(S)
		shields_info += list(list(
			"shield_status" = S.running,
			"overloaded" = !!S.overloaded,
			"shield_ref" = any2ref(S),
			"area" = A ? A.name : "Unknown",
		))

	data["active"] = FALSE
	data["shields"] = shields_info
	return data

/datum/nano_module/program/shields_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("refresh")
			get_shields()
			return TRUE
		if("return")
			deselect_shield()
			return TRUE
		if("ref")
			var/ref_str = params["ref"]
			if(!istext(ref_str))
				return FALSE
			var/list/shields = get_shields()
			var/obj/machinery/power/shield_generator/S = locate(ref_str)
			if(!istype(S) || !(S in shields))
				return FALSE
			deselect_shield()
			GLOB.destroyed_event.register(S, src, TYPE_PROC_REF(/datum/nano_module/program/shields_monitor, deselect_shield))
			active = S
			return TRUE

	return FALSE
