/obj/machinery/atmospherics/omni/mixer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/omni/mixer/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/omni/mixer/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/omni/mixer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "OmniMixer", "Omni Mixer Control")
		ui.open()

/obj/machinery/atmospherics/omni/mixer/tgui_static_data(mob/user)
	return list(
		"max_flow_rate" = max_flow_rate,
	)

/obj/machinery/atmospherics/omni/mixer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/port_data = list()
	for(var/datum/omni_port/P as anything in ports)
		if(!configuring && P.mode == ATM_NONE)
			continue
		var/mode_name = "none"
		if(P.mode == ATM_INPUT)
			mode_name = "in"
		else if(P.mode == ATM_OUTPUT)
			mode_name = "out"
		port_data += list(list(
			"dir" = dir_name(P.dir, capitalize = 1),
			"mode" = mode_name,
			"concentration" = round(P.concentration * 100, 0.5),
			"con_lock" = !!P.con_lock,
		))
	return list(
		"power" = !!use_power,
		"config" = !!configuring,
		"ports" = port_data,
		"has_output" = !!output,
		"input_count" = length(inputs),
		"set_flow_rate" = round(set_flow_rate, 0.1),
		"last_flow_rate" = round(last_flow_rate, 0.1),
	)

/obj/machinery/atmospherics/omni/mixer/proc/tgui_set_concentration(port_dir, raw_pct)
	tag_north_con = null
	tag_south_con = null
	tag_east_con = null
	tag_west_con = null

	var/non_locked = 0
	var/remain_con = 1
	var/found = FALSE
	for(var/datum/omni_port/P as anything in inputs)
		if(P.dir == port_dir)
			found = TRUE
		else if(!P.con_lock)
			non_locked++
		else
			remain_con -= P.concentration

	if(!found || non_locked < 1)
		return FALSE

	var/new_con = clamp(raw_pct / 100, 0, remain_con)
	remain_con = max(0, remain_con - new_con) / max(1, non_locked)

	for(var/datum/omni_port/P as anything in inputs)
		if(P.dir == port_dir)
			P.concentration = new_con
		else if(!P.con_lock)
			P.concentration = remain_con

	rebuild_mixing_inputs()
	return TRUE

/obj/machinery/atmospherics/omni/mixer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("power")
			if(!configuring)
				update_use_power(!use_power)
			else
				update_use_power(POWER_USE_OFF)
		if("configure")
			configuring = !configuring
			if(configuring)
				update_use_power(POWER_USE_OFF)
		if("set_flow_rate")
			if(!configuring || use_power)
				return FALSE
			var/new_rate = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(new_rate))
				return FALSE
			set_flow_rate = clamp(new_rate, 0, max_flow_rate)
		if("switch_mode")
			if(!configuring || use_power)
				return FALSE
			var/port_dir = dir_flag(params["dir"])
			var/mode_key = params["mode"]
			if(!port_dir || !(mode_key in list("none", "in", "out")))
				return FALSE
			switch_mode(port_dir, mode_key)
		if("set_concentration")
			if(!configuring || use_power)
				return FALSE
			var/port_dir = dir_flag(params["dir"])
			var/raw_pct = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!port_dir || !isnum(raw_pct))
				return FALSE
			if(!tgui_set_concentration(port_dir, raw_pct))
				return FALSE
		if("toggle_conlock")
			if(!configuring || use_power)
				return FALSE
			var/port_dir = dir_flag(params["dir"])
			if(!port_dir)
				return FALSE
			con_lock(port_dir)
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
