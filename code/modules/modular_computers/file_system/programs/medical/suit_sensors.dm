/datum/computer_file/program/suit_sensors
	filename = "sensormonitor"
	filedesc = "Suit Sensors Monitoring"
	nanomodule_path = /datum/nano_module/program/crew_monitor
	ui_header = "crew_green.gif"
	program_icon_state = "crew"
	program_key_state = "med_key"
	program_menu_icon = "heart"
	extended_desc = "This program connects to life signs monitoring system to provide basic information on crew health."
	required_access = access_medical
	requires_ntnet = TRUE
	network_destination = "crew life signs monitoring system"
	size = 11
	category = PROG_MONITOR
	var/has_alert = FALSE
	var/beeping = FALSE

/datum/computer_file/program/suit_sensors/process_tick()
	..()

	var/datum/nano_module/program/crew_monitor/NMC = NM
	if(istype(NMC) && (NMC.has_alerts() != has_alert))
		if(!has_alert)
			program_icon_state = "crew-red"
			ui_header = "crew_red.gif"
			if(!beeping)
				computer.visible_notification(SPAN_WARNING("Warning: vital signs beyond acceptable parameters."))
				computer.audible_notification("sound/machines/twobeep.ogg")
				beeping = TRUE //For medical sanity purposes, it'll only beep once per emergency.
		else
			program_icon_state = "crew"
			ui_header = "crew_green.gif"
			beeping = FALSE
		update_computer_icon(FALSE)
		has_alert = !has_alert

	return 1

/datum/nano_module/program/crew_monitor
	name = "Crew monitor"
	available_to_ai = TRUE

/datum/nano_module/program/crew_monitor/proc/has_alerts()
	for(var/z_level in GLOB.using_map.map_levels)
		if (crew_repository.has_health_alert(z_level))
			return TRUE
	return FALSE

// [SIERRA-EDIT] - Share the NTOS interface with the standalone console and silicon subsystems.
/datum/nano_module/program/crew_monitor
	var/tgui_interface = "NtosCrewMonitor"

/datum/nano_module/program/crew_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/crew_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, tgui_interface, "Crew Monitoring Computer")
		ui.open()

/datum/nano_module/program/crew_monitor/tgui_state(mob/user)
	return !program && issilicon(host) ? GLOB.tgui_self_state : ..()

/datum/nano_module/program/crew_monitor/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || QDELETED(host))
		return STATUS_CLOSE
	if(program)
		if(QDELETED(program.computer) || !program.can_run(user) || !program.computer.get_ntnet_status())
			return STATUS_CLOSE
	else if(istype(host, /obj/machinery/computer/crew))
		return host.tgui_status(user, state)
	return ..()

/datum/nano_module/program/crew_monitor/ui_assets(mob/user)
	. = ..()
	. += get_asset_datum(/datum/asset/simple/nanomaps)

/datum/nano_module/program/crew_monitor/tgui_static_data(mob/user)
	var/datum/asset/simple/nanomaps/maps = get_asset_datum(/datum/asset/simple/nanomaps)
	var/list/decks = list()
	for(var/z_level in GLOB.using_map.map_levels)
		var/filename = map_image_file_name(z_level)
		// [SIERRA-EDIT]
		var/deck_number = GLOB.using_map.deck_numbers_by_z?["[z_level]"] || z_level
		decks += list(list("z" = z_level, "number" = deck_number, "image" = maps.assets[filename] ? filename : null))
		// [/SIERRA-EDIT]
	return list("decks" = decks)

/datum/nano_module/program/crew_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	if(!program)
		data["PC_hasheader"] = FALSE
		data["PC_device_theme"] = user.get_preference_value(/datum/client_preference/ntos_theme)
	var/host_z = get_host_z()
	var/list/crewmembers = list()
	for(var/list/report as anything in crew_repository.health_data(host_z))
		if(report["sensor_type"] < SUIT_SENSOR_BINARY)
			continue
		var/list/entry = report.Copy()
		entry -= list("stat", "true_oxygenation")
		crewmembers += list(entry)
	data["host_z"] = host_z
	data["is_ai"] = isAI(user)
	data["crewmembers"] = crewmembers
	return data

/datum/nano_module/program/crew_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE
	if(action != "track" || !isAI(ui.user) || !istext(params["ref"]))
		return FALSE
	var/mob/living/carbon/human/target = locate(params["ref"]) in SSmobs.mob_list
	var/host_z = get_host_z()
	if(!can_track_target(target, host_z, params["ref"]))
		return FALSE
	var/mob/living/silicon/ai/ai = ui.user
	ai.ai_actual_track(target)
	return TRUE

/datum/nano_module/program/crew_monitor/proc/can_track_target(mob/living/carbon/human/target, host_z, target_ref)
	if(!istype(target) || QDELETED(target) || !hassensorlevel(target, SUIT_SENSOR_TRACKING))
		return FALSE
	var/obj/item/clothing/under/uniform = target.w_uniform
	var/target_z = get_z(target)
	if(!uniform.has_sensor || !host_z || !target_z || !AreConnectedZLevels(host_z, target_z))
		return FALSE
	for(var/list/report as anything in crew_repository.health_data(host_z))
		if(report["ref"] == target_ref && report["sensor_type"] >= SUIT_SENSOR_TRACKING && report["z"] > 0)
			return TRUE
	return FALSE
// [SIERRA-EDIT]
