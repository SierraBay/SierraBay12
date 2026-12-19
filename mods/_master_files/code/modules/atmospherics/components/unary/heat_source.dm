/obj/machinery/atmospherics/unary/heater/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/unary/heater/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "GasHeater", "Gas Heating System")
		ui.open()

/obj/machinery/atmospherics/unary/heater/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/unary/heater/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return list(
		"on" = !!use_power,
		"pressure" = round(air_contents.return_pressure()),
		"temperature" = round(air_contents.temperature),
		"hot" = air_contents.temperature > T20C + 40,
		"target" = round(set_temperature),
		"maximum" = round(max_temperature),
		"power" = power_setting,
	)

/obj/machinery/atmospherics/unary/heater/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/value = params["value"]
	switch(action)
		if("set_power")
			if(!(value in list(0, 1)))
				return FALSE
			update_use_power(value ? POWER_USE_IDLE : POWER_USE_OFF)
		if("power_level")
			if(!(value in list(20, 40, 60, 80, 100)))
				return FALSE
			set_power_level(value)
		if("temperature")
			if(!(value in list(-100, -10, -1, 1, 10, 100)))
				return FALSE
			set_temperature = clamp(set_temperature + value, 0, max_temperature)
		if("target")
			var/target_temp = istext(value) ? text2num(value) : value
			if(!isnum(target_temp))
				return FALSE
			set_temperature = clamp(round(target_temp), 0, max_temperature)
		else
			return FALSE
	update_icon()
	add_fingerprint(ui.user)
	return TRUE
