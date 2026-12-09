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

/datum/nano_module/program/ship/sensors/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/ship/sensors/tgui_interact(mob/user, datum/tgui/ui)
	if (!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if (!ui)
		ui = new(user, src, "ShipSensors", "[linked ? linked.name : "Ship"] Sensors Control")
		ui.open()

/datum/nano_module/program/ship/sensors/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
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
				if (nearby.requires_contact)
					continue
				potential_contacts |= nearby

		for (var/obj/overmap/visitable/contact in sensors.objects_in_view)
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

		if (length(unknown_contacts))
			data["unknown_contacts"] = unknown_contacts
		if (length(known_contacts))
			data["known_contacts"] = known_contacts
		data["last_scan"] = last_scan
	else
		data["status"] = "MISSING"
		data["range"] = "N/A"
		data["on"] = 0

	return data

/datum/nano_module/program/ship/sensors/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if (.)
		return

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
			if (istype(O) && !QDELETED(O))
				if ((O in view(7, linked)) || (sensors && (O in sensors.contact_datums)))
					program.computer.audible_notification("sound/effects/ping.ogg")
					LAZYSET(last_scan, "data", O.get_scan_data(user))
					LAZYSET(last_scan, "location", "[O.x],[O.y]")
					LAZYSET(last_scan, "name", "[O]")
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
