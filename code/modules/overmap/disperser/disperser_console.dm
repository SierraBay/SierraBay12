/obj/machinery/computer/ship/disperser
	name = "obstruction field disperser control"
	icon = 'icons/obj/machines/computer.dmi'
	icon_state = "computer"

	core_skill = SKILL_PILOT
	/// After which skill level it starts to matter. -1, because we have to index from zero
	var/skill_offset = SKILL_TRAINED - 1

	icon_keyboard = "rd_key"
	icon_screen = "teleport"

	var/obj/machinery/disperser/front/front
	var/obj/machinery/disperser/middle/middle
	var/obj/machinery/disperser/back/back
	/// How far can the disperser's front/mid/back sections be apart from eachother before we start complaining
	var/const/link_range = 10

	var/overmapdir = 0
	/// Coordinates for target
	var/tx = 0
	var/ty = 0
	var/tz = 0

	var/accuracy = 0

	/// What it is
	var/list/calibration
	/// what is should be
	var/list/calexpected

	/// Range of the explosion
	var/range = 1
	/// Strength of the explosion
	var/strength = 1
	/// Round time where the next shot can start from
	var/next_shot = 0
	/// Time to wait between safe shots in deciseconds

	// [SIERRA-EDIT] - IMPULSE_CANNON
	// var/const/coolinterval = 2 MINUTES

	// var/const/cal_count = 4

	var/coolinterval = 2 MINUTES

	var/cal_count = 4
	// [SIERRA-EDIT]

/obj/machinery/computer/ship/disperser/Initialize()
	. = ..()
	link_parts()
	reset_calibration()

/obj/machinery/computer/ship/disperser/Destroy()
	release_links()
	. = ..()

/**
 * Used to handle linking of OFD parts.
 * If the parts are too far apart from eachother, it won't work.
 */
/obj/machinery/computer/ship/disperser/proc/link_parts()
	if(is_valid_setup())
		return TRUE

	for(var/obj/machinery/disperser/front/F as anything in SSmachines.get_machinery_of_type(/obj/machinery/disperser/front))
		if(get_dist(src, F) >= link_range)
			continue
		var/backwards = turn(F.dir, 180)
		var/obj/machinery/disperser/middle/M = locate() in get_step(F, backwards)
		if(!M || get_dist(src, M) >= link_range)
			continue
		var/obj/machinery/disperser/back/B = locate() in get_step(M, backwards)
		if(!B || get_dist(src, B) >= link_range)
			continue
		front = F
		middle = M
		back = B
		if(is_valid_setup())
			GLOB.destroyed_event.register(F, src, PROC_REF(release_links))
			GLOB.destroyed_event.register(M, src, PROC_REF(release_links))
			GLOB.destroyed_event.register(B, src, PROC_REF(release_links))
			return TRUE
	return FALSE

/**
 * Checks order of parts.
 */
/obj/machinery/computer/ship/disperser/proc/is_valid_setup()
	if(front && middle && back)
		var/everything_in_range = (get_dist(src, front) < link_range) && (get_dist(src, middle) < link_range) && (get_dist(src, back) < link_range)
		var/everything_in_order = (middle.Adjacent(front) && middle.Adjacent(back)) && (front.dir == middle.dir && middle.dir == back.dir)
		return everything_in_order && everything_in_range
	return FALSE

/**
 * Used for destroying links when unlinked.
 */
/obj/machinery/computer/ship/disperser/proc/release_links()
	GLOB.destroyed_event.unregister(front, src, PROC_REF(release_links))
	GLOB.destroyed_event.unregister(middle, src, PROC_REF(release_links))
	GLOB.destroyed_event.unregister(back, src, PROC_REF(release_links))
	front = null
	middle = null
	back = null

/**
 * Calculating calibration.
 */
/obj/machinery/computer/ship/disperser/proc/get_calibration()
	var/list/calresult = new(cal_count)
	for(var/i = 1 to cal_count)
		if(calibration[i] == calexpected[i])
			calresult[i] = 2
		else if(calibration[i] in calexpected)
			calresult[i] = 1
		else
			calresult[i] = 0
	return calresult

/**
 * Resetting calibration.
 */
/obj/machinery/computer/ship/disperser/proc/reset_calibration()
	calexpected = new(cal_count)
	calibration = new(cal_count)
	for(var/i = 1 to cal_count)
		calexpected[i] = rand(0, 9)
		calibration[i] = 0

/**
 * Calculating accuracy from calibration.
 */
/obj/machinery/computer/ship/disperser/proc/cal_accuracy()
	var/top = 0
	// Maximum possible value, aka 100% accuracy
	var/divisor = cal_count * 2
	for(var/i in get_calibration())
		top += i
	accuracy = round(top * 100 / divisor)
	return round(top * 100 / divisor)

/obj/machinery/computer/ship/disperser/proc/get_next_shot_seconds()
	return max(0, (next_shot - world.time) / 10)

/obj/machinery/computer/ship/disperser/proc/cool_failchance()
	return get_next_shot_seconds() * 1000 / coolinterval

/obj/machinery/computer/ship/disperser/proc/get_charge_type()
	var/obj/structure/ship_munition/disperser_charge/charge = get_charge()
	if (charge)
		return charge.chargetype
	return OVERMAP_WEAKNESS_NONE

/obj/machinery/computer/ship/disperser/proc/get_charge()
	return locate(/obj/structure/ship_munition/disperser_charge) in get_turf(back)

/obj/machinery/computer/ship/disperser/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = TRUE)
	if(!linked)
		display_reconnect_dialog(user, "disperser synchronization")
		return
	tgui_interact(user)

/obj/machinery/computer/ship/disperser/OnTopic(mob/user, list/href_list, state)
	. = ..()
	if(.)
		return

	if(!linked)
		return TOPIC_HANDLED

	if (href_list["choose"])
		overmapdir = sanitize_integer(text2num(href_list["choose"]), 0, 10, 0)
		reset_calibration()

	if (href_list["setx"])
		var/newx = input("Input new target x coordinate", "Coordinate input", tx) as num|null
		if(!CanInteract(user,state))
			return
		if (newx)
			tx = clamp(newx, 1, world.maxx - TRANSITIONEDGE)

	if (href_list["sety"])
		var/newy = input("Input new target y coordinate", "Coordinate input", ty) as num|null
		if(!CanInteract(user,state))
			return
		if (newy)
			ty = clamp(newy, 1, world.maxy - TRANSITIONEDGE)

	if (href_list["setz"])
		var/newz = input("Input new target z coordinate", "Coordinate input", tz) as num|null
		if(!CanInteract(user,state))
			return
		if (newz)
			tz = clamp(newz, 1, world.maxz)

	if (href_list["reset"])
		tx = 0
		ty = 0
		tz = 0

	if(href_list["calibration"])
		var/input = input("0-9", "disperser calibration", 0) as num|null
		if(!isnull(input))
			var/calnum = sanitize_integer(text2num(href_list["calibration"]), 0, cal_count - 1)
			calibration[calnum + 1] = sanitize_integer(input, 0, 9, 0)

	if(href_list["skill_calibration"])
		for(var/i = 1 to clamp(user.get_skill_value(core_skill) - skill_offset, 1, cal_count))
			calibration[i] = calexpected[i]

	if(href_list["strength"])
		var/input = input("1-5", "disperser strength", 1) as num|null
		if(input && CanInteract(user, state))
			strength = sanitize_integer(input, 1, 5, 1)
			middle.idle_power_usage = strength * range * 100

	if(href_list["range"])
		var/input = input("1-5", "disperser radius", 1) as num|null
		if(input && CanInteract(user, state))
			range = sanitize_integer(input, 1, 5, 1)
			middle.idle_power_usage = strength * range * 100

	if(href_list["fire"])
		fire(user)

	return TOPIC_REFRESH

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
