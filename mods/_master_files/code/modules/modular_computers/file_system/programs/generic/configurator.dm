/datum/nano_module/program/computer_configurator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_configurator/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	if(!program?.computer?.on || !program.computer.host_status())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosConfiguration", "NTOS Configuration Utility")
		ui.open()

/datum/nano_module/program/computer_configurator/tgui_static_data(mob/user)
	var/list/data = list()
	data["PC_stationdate"] = stationdate2text()
	return data

/datum/nano_module/program/computer_configurator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!program?.computer)
		return list()
	var/datum/extension/interactive/ntos/os = program.computer
	var/list/data = get_ntos_header_data(user)

	data["disk_size"] = os.max_disk_capacity()
	data["disk_used"] = os.used_disk_capacity()
	data["power_usage"] = os.get_power_usage()

	var/obj/item/stock_parts/computer/battery_module/battery_module = os.get_component(PART_BATTERY)
	var/obj/item/cell/battery = battery_module?.battery
	data["battery_exists"] = !!battery
	data["battery_rating"] = battery ? battery.maxcharge : null
	data["battery_percent"] = battery ? round(battery.percent()) : null

	var/obj/item/stock_parts/computer/nano_printer/nano_printer = os.get_component(PART_PRINTER)
	data["printer_exists"] = !!nano_printer
	data["print_language"] = nano_printer?.print_language ? "[nano_printer.print_language]" : null

	var/list/hardware_entries = list()
	for(var/obj/item/stock_parts/computer/part in os.get_all_components())
		hardware_entries += list(list(
			"name" = part.name,
			"desc" = part.desc,
			"enabled" = !!part.enabled,
			"critical" = !!part.critical,
			"powerusage" = part.power_usage,
			"ref" = "\ref[part]",
		))
	data["hardware"] = hardware_entries
	data["receives_updates"] = !!os.receives_updates
	return data

/datum/nano_module/program/computer_configurator/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("edit_language")
			return choose_print_language(ui.user, params["language"], ui, state)
	return FALSE

/datum/nano_module/program/computer_configurator/proc/choose_print_language(mob/user, requested_language, datum/tgui/ui, datum/tgui_state/state)
	if(!user || !program?.computer)
		return FALSE
	var/datum/extension/interactive/ntos/os = program.computer
	var/obj/item/stock_parts/computer/nano_printer/nano_printer = os.get_component(PART_PRINTER)
	if(!nano_printer)
		to_chat(user, SPAN_WARNING("No printer found, unable to update language."))
		return FALSE

	var/list/selectable_languages = list()
	for(var/datum/language/lang in user.languages)
		if(lang.has_written_form)
			selectable_languages[lang.name] = lang.name
	if(!length(selectable_languages))
		to_chat(user, SPAN_WARNING("You do not know any written languages to print in."))
		return FALSE

	var/new_language
	if(!isnull(requested_language))
		if(!istext(requested_language) || !(requested_language in selectable_languages))
			return FALSE
		new_language = selectable_languages[requested_language]
	else
		var/current_language = nano_printer.print_language ? "[nano_printer.print_language]" : null
		if(!(current_language in selectable_languages))
			current_language = null
		var/picked = tgui_input_list(user, "What language do you want to print in?", "Change language", selectable_languages, current_language)
		if(QDELETED(src) || QDELETED(nano_printer) || program?.computer != os || !os.on || !os.host_status())
			return FALSE
		if(ui && state && tgui_status(user, state) != STATUS_INTERACTIVE)
			return FALSE
		if(!istext(picked) || !(picked in selectable_languages))
			return FALSE
		new_language = selectable_languages[picked]

	nano_printer.print_language = new_language
	os.handle_interact_feedback(user)
	return TRUE
