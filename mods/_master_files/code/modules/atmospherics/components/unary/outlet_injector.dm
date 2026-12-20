/obj/machinery/atmospherics/unary/outlet_injector/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/unary/outlet_injector/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/unary/outlet_injector/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/unary/outlet_injector/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable())
		return STATUS_CLOSE
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/unary/outlet_injector/tgui_interact(mob/user, datum/tgui/ui)
	if(inoperable())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "OutletInjector", name)
		ui.open()

/obj/machinery/atmospherics/unary/outlet_injector/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!use_power,
		"id" = id || "",
		"frequency" = frequency,
		"flow_rate" = round(volume_rate, 0.1),
		"max_flow_rate" = air_contents.volume,
		"last_flow_rate" = round(last_flow_rate, 0.1),
	)

/obj/machinery/atmospherics/unary/outlet_injector/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("power")
			update_use_power(!use_power)
		if("set_flow_rate")
			var/raw = params["value"]
			if(raw == "max")
				volume_rate = air_contents.volume
			else if(raw == "min")
				volume_rate = 0
			else
				var/new_rate = istext(raw) ? text2num(raw) : raw
				if(!isnum(new_rate))
					return FALSE
				volume_rate = clamp(new_rate, 0, air_contents.volume)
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
