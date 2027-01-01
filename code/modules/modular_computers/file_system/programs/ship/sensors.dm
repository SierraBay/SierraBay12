/datum/computer_file/program/ship/sensors
	filename = "sensors"
	filedesc = "Sensors Control"
	nanomodule_path = /datum/nano_module/program/ship/sensors
	program_icon_state = "sensors"
	program_key_state = "teleport_key"
	program_menu_icon = "eject"
	extended_desc = "Used to activate, monitor, and configure a spaceship's sensors. Higher range means higher temperature; dangerously high temperatures may fry the delicate equipment."
	usage_flags = PROGRAM_CONSOLE|PROGRAM_TELESCREEN
	size = 5

/datum/nano_module/program/ship/sensors
	name = "Sensors Control"
	extra_view = 4
	var/weakref/sensor_ref
	var/list/last_scan
	var/muted = FALSE
	var/sound_off = FALSE
	var/print_language = LANGUAGE_HUMAN_EURO
	var/working_sound = 'sound/machines/sensors/sensorloop.ogg'
	var/datum/sound_token/sound_token
	var/sound_id
// [SIERRA-EDIT]
	var/modify_access_req = null
// [/SIERRA-EDIT]

/datum/computer_file/program/ship/sensors/spacer
	nanomodule_path = /datum/nano_module/program/ship/sensors/spacer
	available_on_ntnet = FALSE

// [SIERRA-ADD] - PAN-SLAVIC MODULES
/datum/computer_file/program/ship/sensors/russian
	nanomodule_path = /datum/nano_module/program/ship/sensors/russian
	available_on_ntnet = FALSE
// [/SIERRA-ADD] - PAN-SLAVIC MODULES

/datum/computer_file/program/ship/sensors/process_tick()
	..()
	var/datum/nano_module/program/ship/sensors/sensors_program = NM
	if(!istype(sensors_program))
		return
	sensors_program.relayed_process()

/datum/nano_module/program/ship/sensors/spacer
	print_language = LANGUAGE_SPACER
	modify_access_req = null

/datum/nano_module/program/ship/sensors/russian
	print_language = LANGUAGE_HUMAN_RUSSIAN
	modify_access_req = null

/datum/nano_module/program/ship/sensors/proc/get_sensors()
	var/obj/machinery/shipsensors/sensors = sensor_ref?.resolve()
	if (!istype(sensors) || QDELETED(sensors))
		sensor_ref = null
	return sensors

/datum/nano_module/program/ship/sensors/sync_linked()
	if (!(. = ..()))
		return .
	find_sensors()

/datum/nano_module/program/ship/sensors/proc/find_sensors()
	if (!linked)
		return
	for (var/obj/machinery/shipsensors/sensors in SSmachines.machinery)
		if (linked.check_ownership(sensors))
			LAZYDISTINCTADD(sensors.linked_programs, src)
			sensors.link_ship(linked)
			sensor_ref = weakref(sensors)
			break

/datum/nano_module/program/ship/sensors/Destroy()
	if (sensor_ref)
		var/obj/machinery/shipsensors/sensor = sensor_ref.resolve()
		LAZYREMOVE(sensor.linked_programs, src)
		sensor_ref = null

	if (LAZYLEN(viewers))
		for(var/weakref/W in viewers)
			var/M = W.resolve()
			if (M)
				unlook(M)

	if (sound_token)
		QDEL_NULL(sound_token)

	. = ..()

/datum/nano_module/program/ship/sensors/proc/relayed_process()
	update_sound()

/datum/nano_module/program/ship/sensors/proc/update_sound()
	if (sound_off)
		if (sound_token)
			QDEL_NULL(sound_token)
		return
	if (!working_sound)
		return
	if (!sound_id)
		sound_id = "[type]_[sequential_id(/datum/nano_module/program/ship/sensors)]"
	var/obj/machinery/shipsensors/sensors = get_sensors()
	if (sensors && linked && sensors.use_power ** sensors.powered() && program.computer.get_component(/obj/item/stock_parts/computer/ship_interface))
		var/volume = 8
		if (!sound_token)
			sound_token = GLOB.sound_player.PlayLoopingSound(nano_host(), sound_id, working_sound, volume = volume, range = 10)
		sound_token.SetVolume(volume)
	else if (sound_token)
		QDEL_NULL(sound_token)

/datum/nano_module/program/ship/sensors/proc/state_visible(text)
	program.computer.visible_notification(text)

/datum/nano_module/program/ship/sensors/proc/alert_unknown_contact(contact_id, bearing, bearing_variability)
	if (muted)
		return
	state_visible("Unknown contact designation '[contact_id]' detected nearby, bearing [bearing], error +/- [bearing_variability]. Beginning trace.")
	program.computer.audible_notification("sound/machines/sensors/contactgeneric.ogg") //Let players know there's something nearby

/datum/nano_module/program/ship/sensors/proc/alert_contact_identified(contact_name, bearing)
	if (muted)
		return
	state_visible("New contact identified, designation [contact_name], bearing [bearing].")
	program.computer.audible_notification("sound/machines/sensors/newcontact.ogg")

/datum/nano_module/program/ship/sensors/proc/alert_contact_lost(contact_name)
	if (muted)
		return
	state_visible("Contact lost with [contact_name].")
	program.computer.audible_notification("sound/machines/sensors/contact_lost.ogg")

/datum/nano_module/program/ship/sensors/check_eye(mob/user as mob)
	// [SIERRA-EDIT] - HELM_TGUI_VIEW_STATE
	// if (!user) // SIERRA-EDIT - ORIGINAL
	// 	return -1 // SIERRA-EDIT - ORIGINAL
	// if (CanUseTopic(user, GLOB.default_state) != STATUS_INTERACTIVE || !linked) // SIERRA-EDIT - ORIGINAL
	// 	unlook(user) // SIERRA-EDIT - ORIGINAL
	// 	return -1 // SIERRA-EDIT - ORIGINAL
	// else // SIERRA-EDIT - ORIGINAL
	// 	return 0 // SIERRA-EDIT - ORIGINAL
	if (!user)
		return -1
	var/atom/host = program?.computer?.get_physical_host()
	if (!linked || !host || !user.Adjacent(host))
		unlook(user)
		return -1
	return 0
	// [/SIERRA-EDIT]

/datum/nano_module/program/ship/sensors/proc/can_modify(mob/user)
	return program.computer.get_component(/obj/item/stock_parts/computer/ship_interface) && check_access(user, modify_access_req) && program.computer.get_hardware_flag() == PROGRAM_CONSOLE

/datum/nano_module/program/ship/sensors/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/ship/sensors/Topic(href, href_list)
	if (..())
		return TOPIC_HANDLED

	if (!linked)
		return TOPIC_NOACTION

	var/mob/user = usr

	if (href_list["viewing"])
		if (user)
			viewing_overmap(user) ? unlook(user) : look(user)
		return TOPIC_REFRESH

	if (href_list["link"])
		find_sensors()
		return TOPIC_REFRESH

	if (href_list["mute"])
		muted = !muted
		return TOPIC_REFRESH

	if (href_list["sound_off"])
		sound_off = !sound_off
		return TOPIC_REFRESH

	var/obj/machinery/shipsensors/sensors = get_sensors()
	if (sensors)
		if (href_list["range"] && can_modify(user))
			var/nrange = input("Set new sensors range", "Sensor range", sensors.range) as num|null
			if (!can_still_topic())
				return TOPIC_NOACTION
			if (nrange)
				sensors.set_range(clamp(round(nrange), 1, world.view))
			return TOPIC_REFRESH
		if (href_list["toggle"] && can_modify(user))
			sensors.toggle()
			return TOPIC_REFRESH

	if (href_list["scan"])
		var/obj/overmap/O = locate(href_list["scan"])
		if (istype(O) && !QDELETED(O) && !O.is_docked_shuttle()) // [SIERRA-EDIT]
			if ((O in view(7,linked))|| (O in sensors.contact_datums))
				program.computer.audible_notification("sound/effects/ping.ogg")
				LAZYSET(last_scan, "data", O.get_scan_data(user))
				LAZYSET(last_scan, "location", "[O.x],[O.y]")
				LAZYSET(last_scan, "name", "[O]")
				state_visible("Successfully scanned \the [O].")
				return TOPIC_HANDLED

		state_visible(SPAN_WARNING("Could not get a scan from \the [O]!"))
		return TOPIC_HANDLED

	if (href_list["print"])
		var/scan_data = ""
		for (var/scan in last_scan["data"])
			scan_data += scan + "\n\n"
		if (!program.computer.print_paper(scan_data, "paper (Sensor Scan - [last_scan["name"]])"))
			to_chat(usr, SPAN_NOTICE("Hardware Error: Printer was unable to print the selected file."))
		return TOPIC_HANDLED

/datum/nano_module/program/ship/sensors/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/ship/sensors/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/ship/sensors/tgui_status(mob/user, datum/tgui_state/state)
	if (!user?.client)
		return STATUS_CLOSE
	if (program && program.program_state != PROGRAM_STATE_ACTIVE)
		return STATUS_CLOSE
	if (program?.computer && !program.computer.host_status())
		return STATUS_CLOSE
	if (viewing_overmap(user) && user.Adjacent(nano_host()))
		if (isobserver(user))
			return GLOB.tgui_default_state.can_use_topic(nano_host(), user)
		var/mob/living/silicon/silicon = user
		if (ismachinerestricted(silicon))
			return STATUS_UPDATE
		return user.shared_tgui_interaction(nano_host())
	return ..()

/datum/nano_module/program/ship/sensors/tgui_interact(mob/user, datum/tgui/ui)
	if (!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if (!ui)
		ui = new(user, src, "NtosShipSensors", "[linked ? linked.name : "Ship"] Sensors Control")
		ui.open()

/datum/nano_module/program/ship/sensors/tgui_close(mob/user)
	unlook(user)
	return ..()

/datum/nano_module/program/ship/sensors/look(mob/user)
	var/obj/console = program?.computer?.get_physical_host()
	if (console && user.machine != console)
		// Vision updates preserve the camera while the user is operating the console.
		user.set_machine(console)
	return ..()

/datum/nano_module/program/ship/sensors/unlook(mob/user)
	var/obj/console = program?.computer?.get_physical_host()
	if (console && user.machine == console && (weakref(user) in viewers))
		user.unset_machine()
	return ..()

/datum/nano_module/program/ship/sensors/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/obj/machinery/shipsensors/sensors = get_sensors()

	data["synced"] = !isnull(linked)
	data["viewing"] = viewing_overmap(user)
	data["muted"] = muted
	data["sound_off"] = sound_off
	data["allowchange"] = can_modify(user)
	data["max_range"] = world.view
	var/mob/living/silicon/silicon = user
	data["viewing_silicon"] = ismachinerestricted(silicon)
	if (sensors && linked)
		data["on"] = sensors.use_power
		data["range"] = sensors.range
		data["health"] = sensors.get_current_health()
		data["max_health"] = sensors.get_max_health()
		data["heat"] = sensors.heat
		data["critical_heat"] = sensors.critical_heat
		if (sensors.health_dead())
			data["status"] = "DESTROYED"
		else if (!sensors.powered())
			data["status"] = "NO POWER"
		else if (!sensors.in_vacuum())
			data["status"] = "VACUUM SEAL BROKEN"
		else
			data["status"] = "OK"

		var/list/known_contacts = list()
		var/list/unknown_contacts = list()
		var/list/potential_contacts = list()

		if (sensors.use_power)
			for (var/obj/overmap/nearby in view(round(sensors.range, 1), linked))
				if (nearby.requires_contact || nearby.is_docked_shuttle())
					continue
				potential_contacts |= nearby

		for (var/obj/overmap/visitable/contact in sensors.objects_in_view)
			if (contact.is_docked_shuttle())
				continue
			if (contact.scannable)
				if (contact in sensors.contact_datums)
					potential_contacts |= contact
				else
					var/bearing_variability = round(300 / sensors.sensor_strength, 5)
					unknown_contacts.Add(list(list(
						"name" = contact.unknown_id,
						"bearing" = inaccurate_bearing(get_bearing(linked, contact), bearing_variability),
						"variability" = bearing_variability,
						"progress" = sensors.objects_in_view[contact],
					)))

		for (var/obj/overmap/contact in potential_contacts)
			if (linked == contact)
				continue
			known_contacts.Add(list(list(
				"name" = contact.name,
				"color" = contact.get_color(),
				"ref" = "\ref[contact]",
				"bearing" = get_bearing(linked, contact),
			)))

		data["unknown_contacts"] = unknown_contacts
		data["known_contacts"] = known_contacts
		data["last_scan"] = last_scan
	else
		data["status"] = "MISSING"
		data["range"] = "N/A"
		data["on"] = 0
		data["unknown_contacts"] = list()
		data["known_contacts"] = list()

	return data

/datum/nano_module/program/ship/sensors/proc/clean_scan_text(text)
	if (!istext(text))
		return ""
	var/cleaned = text
	cleaned = replacetext(cleaned, "<br>", "\n")
	cleaned = replacetext(cleaned, "</br>", "\n")
	cleaned = replacetext(cleaned, "<br/>", "\n")
	cleaned = replacetext(cleaned, "<br />", "\n")
	cleaned = strip_html_properly(cleaned)
	for (var/tag in list("\[i\]", "\[/i\]", "\[b\]", "\[/b\]", "\[u\]", "\[/u\]"))
		cleaned = replacetext(cleaned, tag, "")
	return trim_left(trim_right(cleaned))

/datum/nano_module/program/ship/sensors/proc/build_structured_scan_data(obj/overmap/target, list/raw_scan_data, mob/user)
	var/list/structured = list()
	var/list/notes = list()

	structured["contact_name"] = "[target]"
	if (istype(target, /obj/overmap/visitable/ship))
		structured["contact_type"] = "Vessel"
	else if (istype(target, /obj/overmap/visitable/sector/exoplanet))
		structured["contact_type"] = "Exoplanet"
	else if (istype(target, /obj/overmap/visitable/star))
		structured["contact_type"] = "Star"
	else if (istype(target, /obj/overmap/radio))
		structured["contact_type"] = "Signal"
	else if (istype(target, /obj/overmap/projectile))
		structured["contact_type"] = "Projectile"
	else
		structured["contact_type"] = "Overmap Object"

	if (target.scanner_desc)
		var/normalized_desc = clean_scan_text(target.scanner_desc)
		var/list/desc_lines = splittext(normalized_desc, "\n")
		for (var/line in desc_lines)
			var/trimmed = trim_left(trim_right(line))
			if (!length(trimmed))
				continue
			if (lowertext(trimmed) == "property of nanotrasen corporation:")
				continue
			if (findtext(trimmed, "Registration:") == 1)
				var/reg_val = trim_left(trim_right(copytext(trimmed, 14)))
				if (length(reg_val))
					structured["registration"] = reg_val
				continue
			if (findtext(trimmed, "Transponder:") == 1)
				var/tr_val = trim_left(trim_right(copytext(trimmed, 13)))
				if (length(tr_val))
					structured["transponder"] = tr_val
				continue
			if (findtext(trimmed, "Class:") == 1 && istype(target, /obj/overmap/visitable/ship))
				if (!structured["classification"])
					structured["classification"] = trim_left(trim_right(copytext(trimmed, 7)))
				continue
			notes += trimmed

	for (var/id in target.scans)
		var/datum/sector_scan/scan = target.scans[id]
		var/scan_text = null
		if (!scan.required_skill || user.skill_check(scan.required_skill, scan.required_skill_level))
			scan_text = scan.description
		else if (scan.low_skill_description)
			scan_text = scan.low_skill_description
		if (scan_text)
			var/cleaned_scan = clean_scan_text(scan_text)
			if (length(cleaned_scan) && !(cleaned_scan in notes))
				notes += cleaned_scan

	if (istype(target, /obj/overmap/visitable/ship))
		var/obj/overmap/visitable/ship/ship = target
		var/decl/ship_contact_class/ship_class = ship.contact_class
		structured["classification"] = ship_class?.class_long || ship.class
		structured["mass"] = ship.vessel_mass
		structured["moving"] = ship.is_moving() ? TRUE : FALSE
		if (ship.is_moving())
			structured["heading"] = ship.get_heading_angle()
			structured["speed"] = ship.get_speed() * 1000
		structured["distress"] = ship.instant_contact ? TRUE : FALSE
		var/life = 0
		for (var/mob/living/L in GLOB.alive_mobs)
			if (L.z in ship.map_z)
				life++
		structured["life_signs"] = life
	else if (LAZYLEN(raw_scan_data))
		var/start_idx = 2
		if (istype(target, /obj/overmap/radio))
			start_idx = 1
		if (length(raw_scan_data) >= start_idx)
			for (var/i = start_idx to length(raw_scan_data))
				var/entry = raw_scan_data[i]
				var/cleaned_entry = clean_scan_text(entry)
				if (!length(cleaned_entry))
					continue
				for (var/subline in splittext(cleaned_entry, "\n"))
					var/trimmed_sub = trim_left(trim_right(subline))
					if (length(trimmed_sub) && !(trimmed_sub in notes))
						notes += trimmed_sub

	if (length(notes))
		structured["notes"] = notes

	return structured

/datum/nano_module/program/ship/sensors/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if (.)
		return

	if (action == "sync")
		sync_linked()
		return TRUE

	if (!linked)
		return FALSE

	var/mob/user = ui.user
	switch (action)
		if ("viewing")
			if (user)
				viewing_overmap(user) ? unlook(user) : look(user)
			return TRUE
		if ("link")
			find_sensors()
			return TRUE
		if ("mute")
			muted = !muted
			return TRUE
		if ("sound_off")
			sound_off = !sound_off
			return TRUE
		if ("range")
			if (!can_modify(user))
				return FALSE
			var/obj/machinery/shipsensors/sensors = get_sensors()
			if (!sensors)
				return FALSE
			var/nrange = params["range"]
			if (!isnum(nrange))
				nrange = tgui_input_number(user, "Set new sensors range", "Sensor range", sensors.range, world.view, 1)
			if (isnum(nrange) && !QDELETED(sensors) && !QDELETED(src))
				sensors.set_range(clamp(round(nrange), 1, world.view))
			return TRUE
		if ("toggle")
			if (!can_modify(user))
				return FALSE
			var/obj/machinery/shipsensors/sensors = get_sensors()
			if (sensors)
				sensors.toggle()
				return TRUE
			return FALSE
		if ("scan")
			var/obj/machinery/shipsensors/sensors = get_sensors()
			var/obj/overmap/O = istext(params["ref"]) ? locate(params["ref"]) : null
			if (istype(O) && !QDELETED(O) && !O.is_docked_shuttle())
				if ((O in view(7, linked)) || (sensors && (O in sensors.contact_datums)))
					program.computer.audible_notification("sound/effects/ping.ogg")
					var/list/raw_scan_data = O.get_scan_data(user)
					LAZYSET(last_scan, "data", raw_scan_data)
					LAZYSET(last_scan, "location", "[O.x],[O.y]")
					LAZYSET(last_scan, "name", "[O]")
					LAZYSET(last_scan, "ref", "\ref[O]")
					LAZYSET(last_scan, "timestamp", "[stationtime2text()] [stationdate2text()]")
					LAZYSET(last_scan, "structured", build_structured_scan_data(O, raw_scan_data, user))
					state_visible("Successfully scanned \the [O].")
					return TRUE
			state_visible(SPAN_WARNING("Could not get a scan from \the [O]!"))
			return TRUE
		if ("print")
			if (!LAZYLEN(last_scan))
				return FALSE
			var/scan_data = ""
			for (var/scan in last_scan["data"])
				scan_data += scan + "\n\n"
			if (!program.computer.print_paper(scan_data, "paper (Sensor Scan - [last_scan["name"]])"))
				to_chat(user, SPAN_NOTICE("Hardware Error: Printer was unable to print the selected file."))
			return TRUE
