/obj/machinery/shieldwallgen/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/machinery/shieldwallgen/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/shieldwallgen/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ShieldWallGen", "Shield Generator")
		ui.open()

/obj/machinery/shieldwallgen/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/effective_draw = power ? (clamp(max_stored_power - storedpower, 500, power_draw) + active_power_usage) : 0
	return list(
		"active" = active,
		"online" = (active == 2),
		"initializing" = (active == 1),
		"powered" = !!power,
		"anchored" = !!anchored,
		"locked" = !!locked,
		"draw" = round(power_draw),
		"current_draw" = round(effective_draw),
		"active_power_usage" = round(active_power_usage),
		"power" = round(storedpower),
		"maxpower" = round(max_stored_power),
	)

/obj/machinery/shieldwallgen/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "toggle")
		return FALSE
	if(!anchored || !power || (locked && !issilicon(ui.user)))
		return FALSE
	if(active >= 1)
		active = 0
		update_icon()
		ui.user.visible_message(
			"\The [ui.user] turned the shield generator off.",
			"You turn off the shield generator.",
			"You hear heavy droning fade out."
		)
		for(var/field_dir in list(NORTH, SOUTH, EAST, WEST))
			cleanup(field_dir)
	else
		active = 1
		update_icon()
		ui.user.visible_message(
			"\The [ui.user] turned the shield generator on.",
			"You turn on the shield generator.",
			"You hear heavy droning."
		)
	add_fingerprint(ui.user)
	return TRUE
