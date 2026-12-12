/obj/machinery/portable_atmospherics/powered/pump/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/portable_atmospherics/powered/pump/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/portable_atmospherics/powered/pump/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PortablePump", "Portable Pump")
		ui.open()

/obj/machinery/portable_atmospherics/powered/pump/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/obj/item/cell/cell = get_cell()
	var/list/data = list(
		"on" = (use_power == POWER_USE_ACTIVE),
		"powered" = !!is_powered(),
		"direction" = !!direction_out,
		"connected" = !!connected_port,
		"pressure" = round(air_contents ? max(air_contents.return_pressure(), 0) : 0),
		"target_pressure" = round(target_pressure),
		"min_pressure" = round(pressuremin),
		"max_pressure" = round(pressuremax),
		"power_draw" = round(last_power_draw),
		"flow_rate" = round(last_flow_rate, 0.1),
		"has_cell" = !!cell,
		"cell_percent" = cell ? round(cell.percent(), 0.1) : 0,
		"holding" = holding ? list(
			"name" = holding.name,
			"pressure" = round(holding.air_contents ? max(holding.air_contents.return_pressure(), 0) : 0)
		) : null,
	)
	return data

/obj/machinery/portable_atmospherics/powered/pump/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("power")
			update_use_power(use_power == POWER_USE_ACTIVE ? POWER_USE_IDLE : POWER_USE_ACTIVE)
			update_icon()
			return TRUE
		if("direction")
			direction_out = !direction_out
			update_icon()
			return TRUE
		if("eject")
			if(holding)
				holding.dropInto(loc)
				holding = null
				update_icon()
				return TRUE
			return FALSE
		if("pressure")
			var/pressure = params["pressure"]
			if(pressure == "reset")
				pressure = ONE_ATMOSPHERE
			else if(pressure == "min")
				pressure = pressuremin
			else if(pressure == "max")
				pressure = pressuremax
			else if(!isnull(params["adj"]))
				var/diff = text2num(params["adj"])
				if(isnull(diff))
					return FALSE
				pressure = target_pressure + diff
			else
				if(istext(pressure))
					pressure = text2num(pressure)
				if(!isnum(pressure))
					return FALSE
			target_pressure = clamp(pressure, pressuremin, pressuremax)
			update_icon()
			return TRUE
