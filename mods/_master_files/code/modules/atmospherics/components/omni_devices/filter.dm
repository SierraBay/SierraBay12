/obj/machinery/atmospherics/omni/filter/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/omni/filter/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/omni/filter/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/omni/filter/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "OmniFilter", "Omni Filter Control")
		ui.open()

/obj/machinery/atmospherics/omni/filter/tgui_static_data(mob/user)
	var/list/gas_modes = list()
	for(var/gas_name as anything in GLOB.filter_gas_to_mode)
		gas_modes += gas_name
	return list(
		"gas_modes" = gas_modes,
		"max_flow_rate" = max_flow_rate,
	)

/obj/machinery/atmospherics/omni/filter/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/port_data = list()
	for(var/datum/omni_port/P as anything in ports)
		if(!configuring && P.mode == ATM_NONE)
			continue
		var/mode_name = "filter"
		var/filter_type = null
		switch(P.mode)
			if(ATM_NONE)
				mode_name = "none"
			if(ATM_INPUT)
				mode_name = "in"
			if(ATM_OUTPUT)
				mode_name = "out"
			if(ATM_GAS_MIN to ATM_GAS_MAX)
				filter_type = mode_send_switch(P.mode)
		port_data += list(list(
			"dir" = dir_name(P.dir, capitalize = 1),
			"mode" = mode_name,
			"filter_type" = filter_type,
		))
	return list(
		"power" = !!use_power,
		"config" = !!configuring,
		"ports" = port_data,
		"has_output" = !!output,
		"set_flow_rate" = round(set_flow_rate, 0.1),
		"last_flow_rate" = round(last_flow_rate, 0.1),
	)

/obj/machinery/atmospherics/omni/filter/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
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
			if(!port_dir || !(mode_key in list("in", "out")))
				return FALSE
			switch_mode(port_dir, mode_return_switch(mode_key))
		if("switch_filter")
			if(!configuring || use_power)
				return FALSE
			var/port_dir = dir_flag(params["dir"])
			var/gas_name = params["gas"]
			if(!port_dir || !(gas_name in GLOB.filter_gas_to_mode))
				return FALSE
			switch_filter(port_dir, mode_return_switch(gas_name))
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
