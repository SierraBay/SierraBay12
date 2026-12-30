/datum/computer_file/program/rcon_console
	filename = "rconconsole"
	filedesc = "RCON Remote Control"
	nanomodule_path = /datum/nano_module/program/rcon
	program_icon_state = "generic"
	program_key_state = "rd_key"
	program_menu_icon = "power"
	extended_desc = "This program allows remote control of power distribution systems. This program can not be run on tablet computers."
	required_access = access_engine
	requires_ntnet = TRUE
	network_destination = "RCON remote control system"
	requires_ntnet_feature = NTNET_SYSTEMCONTROL
	usage_flags = PROGRAM_LAPTOP | PROGRAM_CONSOLE
	size = 19
	category = PROG_ENG

/datum/nano_module/program/rcon
	name = "Power RCON"
	available_to_ai = TRUE
	var/list/known_SMESs = null
	var/list/known_breakers = null
	// Allows you to hide specific parts of the UI
	var/hide_SMES = 0
	var/hide_SMES_details = 0
	var/hide_breakers = 0

/datum/nano_module/program/rcon/ui_interact(mob/user, ui_key = "rcon", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

// Proc: Topic()
// Parameters: 2 (href, href_list - allows us to process UI clicks)
// Description: Allows us to process UI clicks, which are relayed in form of hrefs.
/datum/nano_module/program/rcon/Topic(href, href_list)
	if(..())
		return

	if(href_list["smes_in_toggle"])
		var/obj/machinery/power/smes/buildable/SMES = GetSMESByTag(href_list["smes_in_toggle"])
		if(SMES)
			SMES.toggle_input()
	if(href_list["smes_out_toggle"])
		var/obj/machinery/power/smes/buildable/SMES = GetSMESByTag(href_list["smes_out_toggle"])
		if(SMES)
			SMES.toggle_output()
	if(href_list["smes_in_set"])
		var/obj/machinery/power/smes/buildable/SMES = GetSMESByTag(href_list["smes_in_set"])
		if(SMES)
			var/inputset = (input(usr, "Enter new input level (0-[SMES.input_level_max/1000] kW)", "SMES Input Power Control", SMES.input_level/1000) as num) * 1000
			SMES.set_input(inputset)
	if(href_list["smes_out_set"])
		var/obj/machinery/power/smes/buildable/SMES = GetSMESByTag(href_list["smes_out_set"])
		if(SMES)
			var/outputset = (input(usr, "Enter new output level (0-[SMES.output_level_max/1000] kW)", "SMES Input Power Control", SMES.output_level/1000) as num) * 1000
			SMES.set_output(outputset)

	if(href_list["toggle_breaker"])
		var/obj/machinery/power/breakerbox/toggle = null
		for(var/obj/machinery/power/breakerbox/breaker in known_breakers)
			if(breaker.RCon_tag == href_list["toggle_breaker"])
				toggle = breaker
		if(toggle)
			if(toggle.update_locked)
				to_chat(usr, "The breaker box was recently toggled. Please wait before toggling it again.")
			else
				toggle.auto_toggle()
	if(href_list["hide_smes"])
		hide_SMES = !hide_SMES
	if(href_list["hide_smes_details"])
		hide_SMES_details = !hide_SMES_details
	if(href_list["hide_breakers"])
		hide_breakers = !hide_breakers


// Proc: GetSMESByTag()
// Parameters: 1 (tag - RCON tag of SMES we want to look up)
// Description: Looks up and returns SMES which has matching RCON tag
/datum/nano_module/program/rcon/proc/GetSMESByTag(tag)
	if(!tag)
		return

	for(var/obj/machinery/power/smes/buildable/S in known_SMESs)
		if(S.RCon_tag == tag)
			return S

// Proc: FindDevices()
// Parameters: None
// Description: Refreshes local list of known devices.
/datum/nano_module/program/rcon/proc/FindDevices()
	known_SMESs = list()
	for(var/obj/machinery/power/smes/buildable/SMES as anything in SSmachines.get_machinery_of_type(/obj/machinery/power/smes/buildable))
		if(AreConnectedZLevels(get_host_z(), get_z(SMES)) && SMES.RCon_tag && (SMES.RCon_tag != "NO_TAG") && SMES.RCon)
			known_SMESs.Add(SMES)

	known_breakers = list()
	for(var/obj/machinery/power/breakerbox/breaker as anything in SSmachines.get_machinery_of_type(/obj/machinery/power/breakerbox))
		if(AreConnectedZLevels(get_host_z(), get_z(breaker)) && breaker.RCon_tag != "NO_TAG")
			known_breakers.Add(breaker)

/datum/nano_module/program/rcon/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/rcon/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/rcon/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosRconConsole", "RCON Console")
		ui.open()

/datum/nano_module/program/rcon/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	FindDevices()
	var/list/data = get_ntos_header_data(user)

	var/list/smes_list = list()
	for(var/obj/machinery/power/smes/buildable/SMES as anything in known_SMESs)
		if(QDELETED(SMES))
			continue
		smes_list += list(list(
			"charge" = round(SMES.Percentage()),
			"input_set" = !!SMES.input_attempt,
			"input_val" = round(SMES.input_level / 1000, 0.1),
			"input_max" = round(SMES.input_level_max / 1000, 0.1),
			"input_load" = round(SMES.input_available / 1000, 0.1),
			"output_set" = !!SMES.output_attempt,
			"output_val" = round(SMES.output_level / 1000, 0.1),
			"output_max" = round(SMES.output_level_max / 1000, 0.1),
			"output_load" = round(SMES.output_used / 1000, 0.1),
			"RCON_tag" = SMES.RCon_tag,
		))

	var/list/breaker_list = list()
	for(var/obj/machinery/power/breakerbox/BR as anything in known_breakers)
		if(QDELETED(BR))
			continue
		breaker_list += list(list(
			"RCON_tag" = BR.RCon_tag,
			"enabled" = !!BR.on,
			"update_locked" = !!BR.update_locked,
		))

	data["smes_info"] = sortByKey(smes_list, "RCON_tag")
	data["breaker_info"] = sortByKey(breaker_list, "RCON_tag")
	data["hide_smes"] = !!hide_SMES
	data["hide_smes_details"] = !!hide_SMES_details
	data["hide_breakers"] = !!hide_breakers
	return data

/datum/nano_module/program/rcon/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(!islist(known_SMESs) || !islist(known_breakers))
		FindDevices()

	var/mob/user = ui.user
	switch(action)
		if("smes_in_toggle")
			var/tag = params["tag"]
			var/obj/machinery/power/smes/buildable/SMES = istext(tag) ? GetSMESByTag(tag) : null
			if(!istype(SMES) || QDELETED(SMES))
				return FALSE
			SMES.toggle_input()
			return TRUE

		if("smes_out_toggle")
			var/tag = params["tag"]
			var/obj/machinery/power/smes/buildable/SMES = istext(tag) ? GetSMESByTag(tag) : null
			if(!istype(SMES) || QDELETED(SMES))
				return FALSE
			SMES.toggle_output()
			return TRUE

		if("smes_in_set")
			var/tag = params["tag"]
			var/obj/machinery/power/smes/buildable/SMES = istext(tag) ? GetSMESByTag(tag) : null
			if(!istype(SMES) || QDELETED(SMES))
				return FALSE
			var/max_kw = SMES.input_level_max / 1000
			var/new_kw = isnum(params["value"]) ? params["value"] : text2num(params["value"])
			if(isnull(new_kw))
				new_kw = tgui_input_number(user, "Enter new input level (0-[max_kw] kW)", "SMES Input Power Control", SMES.input_level / 1000, max_kw, 0)
				if(isnull(new_kw) || QDELETED(src) || QDELETED(ui) || QDELETED(SMES) || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			SMES.set_input(clamp(new_kw, 0, max_kw) * 1000)
			return TRUE

		if("smes_out_set")
			var/tag = params["tag"]
			var/obj/machinery/power/smes/buildable/SMES = istext(tag) ? GetSMESByTag(tag) : null
			if(!istype(SMES) || QDELETED(SMES))
				return FALSE
			var/max_kw = SMES.output_level_max / 1000
			var/new_kw = isnum(params["value"]) ? params["value"] : text2num(params["value"])
			if(isnull(new_kw))
				new_kw = tgui_input_number(user, "Enter new output level (0-[max_kw] kW)", "SMES Output Power Control", SMES.output_level / 1000, max_kw, 0)
				if(isnull(new_kw) || QDELETED(src) || QDELETED(ui) || QDELETED(SMES) || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			SMES.set_output(clamp(new_kw, 0, max_kw) * 1000)
			return TRUE

		if("toggle_breaker")
			var/tag = params["tag"]
			if(!istext(tag))
				return FALSE
			var/obj/machinery/power/breakerbox/target = null
			for(var/obj/machinery/power/breakerbox/breaker as anything in known_breakers)
				if(!QDELETED(breaker) && breaker.RCon_tag == tag)
					target = breaker
					break
			if(!istype(target))
				return FALSE
			if(target.update_locked)
				to_chat(user, "The breaker box was recently toggled. Please wait before toggling it again.")
				return FALSE
			target.auto_toggle()
			return TRUE

		if("hide_smes")
			hide_SMES = !hide_SMES
			return TRUE

		if("hide_smes_details")
			hide_SMES_details = !hide_SMES_details
			return TRUE

		if("hide_breakers")
			hide_breakers = !hide_breakers
			return TRUE

	return FALSE
