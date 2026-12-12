/datum/nano_module/program/ship/engine_control/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/ship/engine_control/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/ship/engine_control/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/ship/engine_control/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		var/title = linked ? "[linked.name] Engines Control" : "Engines Control"
		ui = new(user, src, "NtosEnginesControl", title)
		ui.open()

/datum/nano_module/program/ship/engine_control/proc/parse_status_lines(raw_status)
	var/list/lines = list()
	if(!istext(raw_status) || !length(raw_status))
		return lines
	var/normalized = raw_status
	normalized = replacetext(normalized, "</br>", "\n")
	normalized = replacetext(normalized, "<br/>", "\n")
	normalized = replacetext(normalized, "<br />", "\n")
	normalized = replacetext(normalized, "<br>", "\n")
	for(var/raw_line in splittext(normalized, "\n"))
		var/is_warning = findtext(raw_line, "class='average'") || findtext(raw_line, "class=\"average\"") || findtext(raw_line, "class='bad'") || findtext(raw_line, "class=\"bad\"")
		var/cleaned = trim_left(trim_right(strip_html_properly(raw_line)))
		if(!length(cleaned))
			continue
		lines += list(list(
			"text" = cleaned,
			"warning" = !!is_warning,
		))
	return lines

/datum/nano_module/program/ship/engine_control/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["synced"] = !isnull(linked)
	data["ship_name"] = linked ? linked.name : null
	data["state"] = (display_state == "engines") ? "engines" : "status"
	data["global_state"] = linked ? !!linked.engines_state : FALSE
	data["global_limit"] = linked ? round(linked.thrust_limit * 100) : 0

	var/total_thrust = 0
	var/list/enginfo = list()
	for(var/datum/ship_engine/E in linked?.engines)
		var/thrust = E.get_thrust()
		total_thrust += thrust
		enginfo += list(list(
			"eng_type" = E.name,
			"eng_on" = E.is_on(),
			"eng_thrust" = thrust,
			"eng_thrust_limiter" = round(E.get_thrust_limit() * 100),
			"eng_status" = parse_status_lines(E.get_status()),
			"eng_reference" = "\ref[E]",
			"can_burn" = !!E.can_burn(),
		))

	data["engines_info"] = enginfo
	data["total_thrust"] = total_thrust
	return data

/datum/nano_module/program/ship/engine_control/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(action == "sync")
		sync_linked()
		return TRUE

	if(!linked)
		return FALSE

	var/mob/user = ui.user
	switch(action)
		if("state")
			var/next_state = params["state"]
			if(next_state in list("status", "engines"))
				display_state = next_state
				return TRUE
			return FALSE

		if("global_toggle")
			linked.engines_state = !linked.engines_state
			for(var/datum/ship_engine/E in linked.engines)
				if(linked.engines_state == !E.is_on())
					E.toggle()
			return TRUE

		if("global_limit")
			var/delta = isnum(params["delta"]) ? params["delta"] : text2num(params["delta"])
			if(isnull(delta))
				return FALSE
			linked.thrust_limit = clamp(linked.thrust_limit + delta, 0, 1)
			for(var/datum/ship_engine/E in linked.engines)
				E.set_thrust_limit(linked.thrust_limit)
			return TRUE

		if("set_global_limit")
			var/new_limit = isnum(params["limit"]) ? params["limit"] : text2num(params["limit"])
			if(isnull(new_limit))
				new_limit = tgui_input_number(user, "Input new thrust limit (0..100%)", "Thrust limit", round(linked.thrust_limit * 100), 100, 0)
				if(isnull(new_limit) || QDELETED(src) || QDELETED(ui) || !linked || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			linked.thrust_limit = clamp(new_limit / 100, 0, 1)
			for(var/datum/ship_engine/E in linked.engines)
				E.set_thrust_limit(linked.thrust_limit)
			return TRUE

		if("toggle")
			var/datum/ship_engine/E = istext(params["engine"]) ? locate(params["engine"]) : null
			if(!istype(E) || !(E in linked.engines))
				return FALSE
			E.toggle()
			return TRUE

		if("limit")
			var/datum/ship_engine/E = istext(params["engine"]) ? locate(params["engine"]) : null
			var/delta = isnum(params["delta"]) ? params["delta"] : text2num(params["delta"])
			if(!istype(E) || !(E in linked.engines) || isnull(delta))
				return FALSE
			E.set_thrust_limit(clamp(E.get_thrust_limit() + delta, 0, 1))
			return TRUE

		if("set_limit")
			var/datum/ship_engine/E = istext(params["engine"]) ? locate(params["engine"]) : null
			if(!istype(E) || !(E in linked.engines))
				return FALSE
			var/new_limit = isnum(params["limit"]) ? params["limit"] : text2num(params["limit"])
			if(isnull(new_limit))
				new_limit = tgui_input_number(user, "Input new thrust limit (0..100%)", "Thrust limit", round(E.get_thrust_limit() * 100), 100, 0)
				if(isnull(new_limit) || QDELETED(src) || QDELETED(ui) || !linked || !(E in linked.engines) || tgui_status(user, state) != STATUS_INTERACTIVE)
					return FALSE
			E.set_thrust_limit(clamp(new_limit / 100, 0, 1))
			return TRUE

	return FALSE
