/// Operates NanoUI
/datum/extension/interactive/ntos/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	if(!on || !host_status())
		SStgui.close_uis(src)
		return 0

	for(var/datum/computer_file/program/extra_program in running_program_windows)
		extra_program.ui_interact(user, ui_key, null, force_open)

	if(active_program)
		SStgui.close_uis(src)
		active_program.ui_interact(user, ui_key, null, force_open)
		return 0

	tgui_interact(user)

/datum/extension/interactive/ntos/extension_status(mob/user)
	. = ..()
	if(!on || !host_status())
		return STATUS_CLOSE
	//There is no bypassing the update, mwhahaha
	if(updating)
		. = min(STATUS_UPDATE, .)

/datum/extension/interactive/ntos/CanUseTopic(mob/user, state)
	. = holder.CanUseTopic(user, state)
	. = min(., extension_status(user))

// [SIERRA-ADD]
/datum/extension/interactive/ntos/Topic(href, href_list, datum/topic_state/state)
	if(!state && extension_status(usr) != STATUS_INTERACTIVE)
		return TRUE
	return ..()
// [/SIERRA-ADD]

/// Handles user's GUI input
/datum/extension/interactive/ntos/extension_act(href, href_list, user)
	var/static/list/refresh_actions = list(
		"PC_enable_component",
		"PC_disable_component",
		"PC_enable_update",
		"PC_disable_update",
		"PC_setautorun",
	)
	var/static/list/handled_actions = list(
		"PC_exit",
		"PC_shutdown",
		"PC_minimize",
		"PC_camera",
		"PC_killprogram",
		"PC_runprogram",
		"PC_runprogram_newwindow",
		"PC_terminal",
	)
	for(var/action in refresh_actions)
		if(href_list[action])
			handle_ntos_action(action, href_list[action], user)
			return TOPIC_REFRESH
	for(var/action in handled_actions)
		if(href_list[action])
			handle_ntos_action(action, href_list[action], user)
			return TOPIC_HANDLED

/datum/extension/interactive/ntos/proc/regular_ui_update()
	var/ui_update_needed = FALSE
	var/obj/item/stock_parts/computer/battery_module/battery_module = get_component(PART_BATTERY)
	if(battery_module)
		var/batery_percent = battery_module.battery.percent()
		if(last_battery_percent != batery_percent) //Let's update UI on percent change
			ui_update_needed = TRUE
			last_battery_percent = batery_percent

	if(stationtime2text() != last_world_time)
		last_world_time = stationtime2text()
		ui_update_needed = TRUE

	var/list/current_header_icons = list()
	for(var/datum/computer_file/program/P in running_programs)
		if(!P.ui_header)
			continue
		current_header_icons[P.type] = P.ui_header

	if(!last_header_icons)
		last_header_icons = current_header_icons

	else if(!listequal(last_header_icons, current_header_icons))
		last_header_icons = current_header_icons
		ui_update_needed = TRUE
	else
		for(var/x in last_header_icons|current_header_icons)
			if(last_header_icons[x]!=current_header_icons[x])
				last_header_icons = current_header_icons
				ui_update_needed = TRUE
				break

	if(ui_update_needed)
		update_uis()

/datum/extension/interactive/ntos/proc/update_uis()
	if(active_program) //Should we update program ui or computer ui?
		SSnano.update_uis(active_program)
		if(active_program.NM)
			SSnano.update_uis(active_program.NM)
	for (var/datum/computer_file/program/extra_program in running_program_windows)
		SSnano.update_uis(extra_program)
		if(extra_program.NM)
			SSnano.update_uis(extra_program.NM)
	if(!active_program)
		SStgui.update_uis(src)

/// Function used by NanoUI's to obtain data for header. All relevant entries begin with "PC_"
/datum/extension/interactive/ntos/proc/get_header_data(datum/computer_file/program/program)
	var/list/data = list()

	var/obj/item/stock_parts/computer/battery_module/battery_module = get_component(PART_BATTERY)
	if(battery_module)
		switch(battery_module.battery.percent())
			if(80 to 200) // 100 should be maximal but just in case..
				data["PC_batteryicon"] = "batt_100.gif"
			if(60 to 80)
				data["PC_batteryicon"] = "batt_80.gif"
			if(40 to 60)
				data["PC_batteryicon"] = "batt_60.gif"
			if(20 to 40)
				data["PC_batteryicon"] = "batt_40.gif"
			if(5 to 20)
				data["PC_batteryicon"] = "batt_20.gif"
			else
				data["PC_batteryicon"] = "batt_5.gif"
		data["PC_batterypercent"] = "[round(battery_module.battery.percent())] %"
		data["PC_showbatteryicon"] = TRUE
	else
		data["PC_batteryicon"] = "batt_5.gif"
		data["PC_batterypercent"] = "N/C"
		data["PC_showbatteryicon"] = battery_module ? TRUE : FALSE

	var/obj/item/stock_parts/computer/tesla_link/tesla_link = get_component(PART_TESLA)
	if(tesla_link && tesla_link.enabled)
		data["PC_apclinkicon"] = "charging.gif"

	var/obj/item/stock_parts/computer/network_card/network_card = get_component(PART_NETWORK)
	if(network_card && network_card.is_banned())
		data["PC_ntneticon"] = "sig_warning.gif"
	else
		switch(get_ntnet_status())
			if(0)
				data["PC_ntneticon"] = "sig_none.gif"
			if(1)
				data["PC_ntneticon"] = "sig_low.gif"
			if(2)
				data["PC_ntneticon"] = "sig_high.gif"
			if(3)
				data["PC_ntneticon"] = "sig_lan.gif"

	var/list/program_headers = list()
	for(var/datum/computer_file/program/P in running_programs)
		if(!P.ui_header)
			continue
		program_headers.Add(list(list(
			"icon" = P.ui_header
		)))
	data["PC_programheaders"] = program_headers
	data["PC_activeprogram"] = program?.filename

	data["PC_stationtime"] = stationtime2text()
	data["PC_hasheader"] = !updating
	data["PC_showshutdown"] = (program && active_program != program) ? FALSE : TRUE // Hides "Shutdown" button on extra screens
	data["PC_showexitprogram"] = program ? TRUE : FALSE // Hides "Exit Program" button on mainscreen
	data["PC_stationdate"] = stationdate2text()
	data["PC_device_theme"] = "ntos"
	var/obj/item/modular_computer/computer_item = holder
	data["PC_hascamera"] = istype(computer_item)
	data["in_camera_mode"] = istype(computer_item) ? !!computer_item.in_camera_mode : FALSE
	return data

/datum/extension/interactive/ntos/initial_data(datum/computer_file/program/program)
	return get_header_data(program)

/datum/extension/interactive/ntos/update_layout()
	return TRUE

/datum/extension/interactive/ntos/nano_host()
	return holder.nano_host()

/datum/extension/interactive/ntos/tgui_host(mob/user)
	return nano_host()

/datum/extension/interactive/ntos/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/extension/interactive/ntos/ui_assets(mob/user)
	return list(
		get_asset_datum(/datum/asset/simple/ntos),
		get_asset_datum(/datum/asset/simple/paper),
	)

/datum/extension/interactive/ntos/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !holder || QDELETED(holder) || !on || !host_status())
		return STATUS_CLOSE
	if(!all_predicates_true(list(holder), host_predicates) || !all_predicates_true(list(user), user_predicates))
		return STATUS_CLOSE
	. = istype(holder, /obj/machinery) ? min(..(), holder.tgui_status(user, state)) : ..()
	if(updating)
		. = min(STATUS_UPDATE, .)

/datum/extension/interactive/ntos/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	if(!on || !host_status() || active_program)
		if(ui)
			ui.close()
		return
	var/obj/item/stock_parts/computer/hard_drive/hard_drive = get_component(PART_HDD)
	if(!hard_drive)
		if(ui)
			ui.close()
		else
			show_error(user, "DISK ERROR")
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosMain", "NTOS Main Menu")
		ui.open()

/datum/extension/interactive/ntos/tgui_static_data(mob/user)
	var/list/data = list()
	data["allow_multiple_windows"] = !!allow_multiple_windows
	data["PC_hascamera"] = istype(holder, /obj/item/modular_computer)
	data["PC_stationdate"] = stationdate2text()
	return data

/datum/extension/interactive/ntos/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_tgui_header_data(user)
	data["programs"] = build_programs_data()
	data["updating"] = !!updating
	data["update_progress"] = update_progress || 0
	data["updates"] = updates || 0
	data["has_hdd"] = !!get_component(PART_HDD)
	data["disk_used"] = used_disk_capacity()
	data["disk_size"] = max_disk_capacity()
	data["cpu_used"] = get_used_processing_size()
	data["cpu_max"] = get_program_capacity()
	return data

/datum/extension/interactive/ntos/proc/get_ntos_theme(mob/user)
	if(!user)
		return "ntos"
	var/theme = user.get_preference_value(/datum/client_preference/ntos_theme)
	return istext(theme) && length(theme) ? theme : "ntos"

/datum/extension/interactive/ntos/proc/get_tgui_header_data(mob/user, datum/computer_file/program/program)
	. = get_header_data(program)
	.["PC_device_theme"] = get_ntos_theme(user)

/datum/extension/interactive/ntos/proc/get_used_processing_size()
	var/total = 0
	for(var/datum/computer_file/program/P as anything in running_programs)
		total += P.processing_size
	return total

/datum/extension/interactive/ntos/proc/build_programs_data()
	var/datum/computer_file/data/autorun = get_file("autorun")
	var/list/programs = list()
	for(var/datum/computer_file/program/P in get_all_files())
		var/list/program = list()
		program["name"] = P.filename
		program["desc"] = P.filedesc
		program["extended_desc"] = P.extended_desc
		program["category"] = P.category
		program["icon"] = P.program_menu_icon
		program["autorun"] = (istype(autorun) && (autorun.stored_data == P.filename)) ? TRUE : FALSE
		program["running"] = (P in running_programs) ? TRUE : FALSE
		program["extra_window"] = (P in running_program_windows) ? TRUE : FALSE
		program["requires_ntnet"] = !!P.requires_ntnet
		programs += list(program)
	return programs

/datum/extension/interactive/ntos/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/param = params["name"]
	if(isnull(param))
		param = params["ref"]
	if(isnull(param))
		param = params["param"]
	if(!handle_ntos_action(action, param, ui.user))
		return FALSE
	handle_interact_feedback(ui.user)
	if(action == "PC_shutdown" || action == "PC_runprogram")
		return FALSE
	return TRUE

/datum/extension/interactive/ntos/proc/handle_ntos_action(action, param, mob/user)
	if(!user)
		user = usr
	switch(action)
		if("PC_exit")
			if(!istext(param) || !length(param))
				return FALSE
			var/datum/computer_file/program/program_to_exit = get_file(param)
			if(!istype(program_to_exit) || !(program_to_exit in running_programs))
				return FALSE
			kill_program_remote(program_to_exit, FALSE, user)
			return TRUE
		if("PC_enable_component", "PC_disable_component")
			return handle_component_toggle(param, action == "PC_enable_component")
		if("PC_enable_update")
			receives_updates = TRUE
			return TRUE
		if("PC_disable_update")
			receives_updates = FALSE
			return TRUE
		if("PC_shutdown")
			system_shutdown()
			return TRUE
		if("PC_minimize")
			if(!istext(param) || !length(param))
				return FALSE
			var/datum/computer_file/program/program_to_minimize = get_file(param)
			if(!istype(program_to_minimize) || program_to_minimize.program_state == PROGRAM_STATE_KILLED)
				return FALSE
			minimize_program(program_to_minimize, user)
			return TRUE
		if("PC_camera")
			var/obj/item/modular_computer/computer_item = holder
			if(!istype(computer_item))
				return FALSE
			camera()
			return TRUE
		if("PC_killprogram")
			return handle_kill_program(param, user)
		if("PC_runprogram")
			return handle_run_program(param, user)
		if("PC_runprogram_newwindow")
			return handle_run_program_newwindow(param, user)
		if("PC_setautorun")
			return handle_set_autorun(param)
		if("PC_terminal")
			open_terminal(user)
			return TRUE
	return FALSE

/datum/extension/interactive/ntos/proc/handle_component_toggle(comp_ref, enable_state)
	if(!istext(comp_ref) || !length(comp_ref))
		return FALSE
	var/obj/item/stock_parts/computer/H = locate(comp_ref) in get_all_components()
	if(!istype(H))
		return FALSE
	if(!enable_state && H.critical)
		return FALSE
	if(enable_state)
		if(H.enabled)
			return FALSE
		H.enabled = TRUE
		H.on_enable(src)
		recalc_power_usage()
		return TRUE
	if(!H.enabled)
		return FALSE
	H.enabled = FALSE
	H.on_disable()
	recalc_power_usage()
	return TRUE

/datum/extension/interactive/ntos/proc/handle_kill_program(filename, mob/user)
	if(!istext(filename) || !length(filename))
		return FALSE
	var/datum/computer_file/program/P = get_file(filename)
	if(!istype(P) || P.program_state == PROGRAM_STATE_KILLED || !(P in running_programs))
		return FALSE
	kill_program_remote(P, FALSE, user)
	update_uis()
	if(user)
		to_chat(user, SPAN_NOTICE("Program [P.filename].[P.filetype] with PID [rand(100,999)] has been killed."))
	return TRUE

/datum/extension/interactive/ntos/proc/handle_run_program(filename, mob/user)
	if(!istext(filename) || !length(filename) || active_program)
		return FALSE
	var/datum/computer_file/program/started = run_program(filename, user)
	if(!istype(started))
		return FALSE
	SStgui.close_uis(src)
	started.ui_interact(user)
	return TRUE

/datum/extension/interactive/ntos/proc/handle_run_program_newwindow(filename, mob/user)
	if(!allow_multiple_windows || !istext(filename) || !length(filename))
		return FALSE
	var/datum/computer_file/program/program_to_run = get_file(filename)
	if(!istype(program_to_run))
		return FALSE
	if(program_to_run.program_state == PROGRAM_STATE_ACTIVE && (program_to_run in running_program_windows))
		minimize_program(program_to_run, user)
		return TRUE
	var/datum/computer_file/program/started = run_program_new_window(filename, user)
	if(!istype(started))
		return FALSE
	started.ui_interact(user)
	return TRUE

/datum/extension/interactive/ntos/proc/handle_set_autorun(filename)
	if(!istext(filename) || !length(filename))
		return FALSE
	var/datum/computer_file/program/P = get_file(filename)
	if(!istype(P))
		return FALSE
	var/datum/computer_file/data/autorun = get_file("autorun")
	if(istype(autorun) && autorun.stored_data == P.filename)
		set_autorun()
	else
		set_autorun(P.filename)
	return TRUE

/datum/extension/interactive/ntos/proc/handle_interact_feedback(mob/user)
	return

/datum/extension/interactive/ntos/console/handle_interact_feedback(mob/user)
	var/obj/machinery/M = holder
	if(!istype(M) || !user)
		return
	if(CanPhysicallyInteractWith(user, M))
		if(M.clicksound)
			playsound(M, M.clicksound, 40)
		user.set_machine(M)
	else
		user.unset_machine(M)

/datum/extension/interactive/ntos/device/handle_interact_feedback(mob/user)
	var/obj/item/modular_computer/C = holder
	if(istype(C) && user && LAZYLEN(C.interact_sounds) && CanPhysicallyInteractWith(user, C))
		playsound(C, pick(C.interact_sounds), 40)

/datum/extension/interactive/ntos/device/telescreen/handle_interact_feedback(mob/user)
	..()
	var/obj/item/modular_computer/telescreen/telescreen = holder
	if(!istype(telescreen) || !user)
		return
	if(CanPhysicallyInteractWith(user, telescreen))
		user.set_machine(telescreen)
	else
		user.unset_machine(telescreen)
