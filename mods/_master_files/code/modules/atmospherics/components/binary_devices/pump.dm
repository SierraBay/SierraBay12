/obj/machinery/atmospherics/binary/pump/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/binary/pump/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/binary/pump/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/binary/pump/tgui_status(mob/user, datum/tgui_state/state)
	if(inoperable())
		return STATUS_CLOSE
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/binary/pump/tgui_interact(mob/user, datum/tgui/ui)
	if(inoperable())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GasPump", name)
		ui.open()

/obj/machinery/atmospherics/binary/pump/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!use_power,
		"pressure_set" = round(target_pressure, 0.01),
		"max_pressure" = max_pressure_setting,
		"default_pressure" = ONE_ATMOSPHERE,
		"last_flow_rate" = round(last_flow_rate, 0.1),
		"last_power_draw" = round(last_power_draw),
		"max_power_draw" = power_rating,
	)

/obj/machinery/atmospherics/binary/pump/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("power")
			update_use_power(!use_power)
		if("pressure")
			var/raw = params["value"]
			if(raw == "min")
				target_pressure = 0
			else if(raw == "max")
				target_pressure = max_pressure_setting
			else if(raw == "default")
				target_pressure = min(ONE_ATMOSPHERE, max_pressure_setting)
			else
				var/new_pressure = istext(raw) ? text2num(raw) : raw
				if(!isnum(new_pressure))
					return FALSE
				target_pressure = clamp(new_pressure, 0, max_pressure_setting)
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
