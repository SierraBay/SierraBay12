/obj/machinery/atmospherics/binary/oxyregenerator/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/atmospherics/binary/oxyregenerator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/atmospherics/binary/oxyregenerator/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/atmospherics/binary/oxyregenerator/tgui_status(mob/user, datum/tgui_state/state)
	return min(..(), CanUseTopic(user))

/obj/machinery/atmospherics/binary/oxyregenerator/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "OxygenRegenerator", "Oxygen Regeneration System")
		ui.open()

/obj/machinery/atmospherics/binary/oxyregenerator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/co2_pct = 0
	var/o2_pct = 0
	if(inner_tank.total_moles > 0)
		co2_pct = round(100 * inner_tank.gas[GAS_CO2] / inner_tank.total_moles)
		o2_pct = round(100 * inner_tank.gas[GAS_OXYGEN] / inner_tank.total_moles)
	return list(
		"on" = !!use_power,
		"power_setting" = power_setting,
		"gas_processed" = round(last_flow_rate, 0.01),
		"air1_pressure" = round(air1.return_pressure()),
		"air2_pressure" = round(air2.return_pressure()),
		"tank_pressure" = round(inner_tank.return_pressure()),
		"target_pressure" = round(target_pressure),
		"phase" = phase,
		"co2" = co2_pct,
		"o2" = o2_pct,
	)

/obj/machinery/atmospherics/binary/oxyregenerator/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("toggle_power")
			update_use_power(!use_power)
			update_icon()
		if("set_power")
			var/new_setting = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(new_setting))
				return FALSE
			power_setting = clamp(round(new_setting), 1, 5)
		else
			return FALSE
	add_fingerprint(ui.user)
	return TRUE
