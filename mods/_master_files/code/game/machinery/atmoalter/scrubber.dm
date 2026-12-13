/obj/machinery/portable_atmospherics/powered/scrubber/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/portable_atmospherics/powered/scrubber/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/portable_atmospherics/powered/scrubber/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PortableScrubber", "Portable Scrubber")
		ui.open()

/obj/machinery/portable_atmospherics/powered/scrubber/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/obj/item/cell/cell = get_cell()
	return list(
		"on" = (use_power == POWER_USE_ACTIVE),
		"powered" = !!is_powered(),
		"connected" = !!connected_port,
		"pressure" = round(air_contents ? max(air_contents.return_pressure(), 0) : 0),
		"rate" = round(volume_rate),
		"min_rate" = round(minrate),
		"max_rate" = round(maxrate),
		"power_draw" = round(last_power_draw),
		"has_cell" = !!cell,
		"cell_percent" = cell ? round(cell.percent(), 0.1) : 0,
		"holding" = holding ? list(
			"name" = holding.name,
			"pressure" = round(holding.air_contents ? max(holding.air_contents.return_pressure(), 0) : 0),
		) : null,
	)

/obj/machinery/portable_atmospherics/powered/scrubber/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("power")
			update_use_power(use_power == POWER_USE_ACTIVE ? POWER_USE_IDLE : POWER_USE_ACTIVE)
			update_icon()
			return TRUE
		if("eject")
			if(holding)
				holding.dropInto(loc)
				holding = null
				update_icon()
				return TRUE
			return FALSE
		if("rate")
			var/target_rate = params["rate"]
			if(target_rate == "min")
				target_rate = minrate
			else if(target_rate == "max")
				target_rate = maxrate
			else if(target_rate == "reset")
				target_rate = initial(volume_rate)
			else if(!isnull(params["adj"]))
				var/diff = text2num(params["adj"])
				if(isnull(diff))
					return FALSE
				target_rate = volume_rate + diff
			else
				if(istext(target_rate))
					target_rate = text2num(target_rate)
				if(!isnum(target_rate))
					return FALSE
			volume_rate = clamp(target_rate, minrate, maxrate)
			update_icon()
			return TRUE
