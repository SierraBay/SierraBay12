/obj/machinery/computer/ship/disperser/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = TRUE)
	if(!linked)
		display_reconnect_dialog(user, "disperser synchronization")
		return
	tgui_interact(user)

/obj/machinery/computer/ship/disperser/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/computer/ship/disperser/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		var/title = linked ? "[linked.name] Obstruction Field Disperser" : "Obstruction Field Disperser"
		ui = new(user, src, "DisperserControl", title)
		ui.open()

/obj/machinery/computer/ship/disperser/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!linked)
		return list("unlinked" = TRUE, "faillink" = TRUE)
	if(!link_parts())
		return list("unlinked" = FALSE, "faillink" = TRUE)
	var/charge_type = get_charge_type()
	var/obj/structure/ship_munition/disperser_charge/charge = (charge_type != OVERMAP_WEAKNESS_NONE) ? get_charge() : null
	return list(
		"unlinked" = FALSE,
		"faillink" = FALSE,
		"calibration" = islist(calibration) ? calibration.Copy() : list(),
		"cal_count" = cal_count,
		"overmapdir" = overmapdir,
		"t_x" = tx,
		"t_y" = ty,
		"t_z" = tz,
		"max_x" = max(1, world.maxx - TRANSITIONEDGE),
		"max_y" = max(1, world.maxy - TRANSITIONEDGE),
		"max_z" = max(1, world.maxz),
		"coordinates" = !!(tx || ty || tz),
		"cal_accuracy" = cal_accuracy(),
		"strength" = strength,
		"range" = range,
		"next_shot" = round(get_next_shot_seconds()),
		"cooldown_fail_chance" = clamp(round(cool_failchance()), 0, 100),
		"nopower" = (!front.powered() || !middle.powered() || !back.powered()),
		"skill" = (user.get_skill_value(core_skill) > skill_offset),
		"charge_loaded" = !!charge,
		"chargeload" = charge ? strip_improper(charge.chargedesc) : "No valid charge detected.",
	)

/obj/machinery/computer/ship/disperser/proc/tgui_set_coords(list/params)
	var/max_x = max(1, world.maxx - TRANSITIONEDGE)
	var/max_y = max(1, world.maxy - TRANSITIONEDGE)
	var/max_z = max(1, world.maxz)
	if(!isnull(params["x"]))
		var/rx = istext(params["x"]) ? text2num(params["x"]) : params["x"]
		if(!isnum(rx))
			return FALSE
		tx = clamp(round(rx), 0, max_x)
	if(!isnull(params["y"]))
		var/ry = istext(params["y"]) ? text2num(params["y"]) : params["y"]
		if(!isnum(ry))
			return FALSE
		ty = clamp(round(ry), 0, max_y)
	if(!isnull(params["z"]))
		var/rz = istext(params["z"]) ? text2num(params["z"]) : params["z"]
		if(!isnum(rz))
			return FALSE
		tz = clamp(round(rz), 0, max_z)
	return TRUE

/obj/machinery/computer/ship/disperser/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!linked)
		return FALSE
	var/mob/user = ui.user
	switch(action)
		if("choose")
			var/raw_dir = istext(params["dir"]) ? text2num(params["dir"]) : params["dir"]
			if(!isnum(raw_dir) || !(raw_dir in list(0, 1, 2, 4, 5, 6, 8, 9, 10)))
				return FALSE
			overmapdir = raw_dir
			reset_calibration()
		if("set_coords")
			return tgui_set_coords(params)
		if("reset")
			tx = 0
			ty = 0
			tz = 0
		if("calibration")
			var/raw_idx = istext(params["index"]) ? text2num(params["index"]) : params["index"]
			var/raw_val = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw_idx) || !isnum(raw_val) || !islist(calibration))
				return FALSE
			var/idx = round(raw_idx)
			if(idx < 1 || idx > length(calibration))
				return FALSE
			calibration[idx] = clamp(round(raw_val), 0, 9)
		if("skill_calibration")
			if(!islist(calibration) || !islist(calexpected))
				return FALSE
			var/limit = clamp(user.get_skill_value(core_skill) - skill_offset, 0, min(length(calibration), length(calexpected)))
			if(limit <= 0)
				return FALSE
			for(var/i in 1 to limit)
				calibration[i] = calexpected[i]
		if("strength")
			var/raw_str = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw_str) || !link_parts())
				return FALSE
			strength = clamp(round(raw_str), 1, 5)
			middle.idle_power_usage = strength * range * 100
		if("range")
			var/raw_rng = istext(params["value"]) ? text2num(params["value"]) : params["value"]
			if(!isnum(raw_rng) || !link_parts())
				return FALSE
			range = clamp(round(raw_rng), 1, 5)
			middle.idle_power_usage = strength * range * 100
		if("fire")
			if(!link_parts())
				return FALSE
			fire(user)
		else
			return FALSE
	add_fingerprint(user)
	return TRUE
