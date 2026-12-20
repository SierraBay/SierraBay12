/obj/machinery/atmospherics/unary/gas_extractor/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/unary/gas_extractor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/unary/gas_extractor/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/unary/gas_extractor/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable())
		return STATUS_CLOSE
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/unary/gas_extractor/tgui_interact(mob/user, datum/tgui/ui)
	if(inoperable())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GasExtractor", name)
		ui.open()

/obj/machinery/atmospherics/unary/gas_extractor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!use_power,
		"id" = id || "",
		"target_pressure" = round(target_pressure, 0.01),
		"max_pressure" = MAX_PUMP_PRESSURE,
		"external_mode" = !!external_mode,
		"frequency" = frequency,
		"last_flow_rate" = round(last_flow_rate, 0.1),
	)

/obj/machinery/atmospherics/unary/gas_extractor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("power")
			update_use_power(!use_power)
		if("toggle_mode")
			external_mode = !external_mode
			update_use_power(POWER_USE_OFF)
		if("set_pressure")
			var/raw = params["value"]
			if(raw == "max")
				target_pressure = MAX_PUMP_PRESSURE
			else if(raw == "min")
				target_pressure = 0
			else
				var/new_pressure = istext(raw) ? text2num(raw) : raw
				if(!isnum(new_pressure))
					return FALSE
				target_pressure = clamp(new_pressure, 0, MAX_PUMP_PRESSURE)
		if("set_tag")
			var/raw = params["value"]
			if(!istext(raw))
				return FALSE
			id = sanitizeSafe(raw, MAX_NAME_LEN)
			radio_connection?.invalidate_receiver_index(RADIO_ATMOSIA)
		if("set_frequency")
			var/raw = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw))
				return FALSE
			set_frequency(clamp(round(raw), 1200, 1600))
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
