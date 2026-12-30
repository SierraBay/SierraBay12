LEGACY_RECORD_STRUCTURE(all_waypoints, waypoint)

GLOBAL_LIST_EMPTY(overmap_helm_computers)

/obj/machinery/computer/ship/helm
	name = "helm control console"
	icon_keyboard = "teleport_key"
	icon_screen = "helm"
	light_color = "#7faaff"
	core_skill = SKILL_PILOT
	silicon_restriction = STATUS_UPDATE
	machine_name = "helm control console"
	machine_desc = "A navigation system used to control spacecraft big and small, allowing for configuration of heading and autopilot as well as providing navigational data."
	var/autopilot = 0
	var/list/known_sectors = list()
	var/dx		//desitnation
	var/dy		//coordinates
	var/speedlimit = 1/(20 SECONDS) //top speed for autopilot, 5
	var/accellimit = 0.001 //manual limiter for acceleration
	/// The mob currently operating the helm - The last one to click one of the movement buttons and be on the overmap screen. Set to `null` for autopilot or when the mob isn't in range.
	var/mob/current_operator


/obj/machinery/computer/ship/helm/Initialize()
	. = ..()
	LAZYADD(GLOB.overmap_helm_computers, src)
	for(var/obj/overmap/visitable/sector as anything in GLOB.known_overmap_sectors)
		add_known_sector(sector)

/obj/machinery/computer/ship/helm/Destroy()
	. = ..()
	LAZYREMOVE(GLOB.overmap_helm_computers, src)

/obj/machinery/computer/ship/helm/proc/add_known_sector(obj/overmap/visitable/sector/S, notify = FALSE)
	var/datum/computer_file/data/waypoint/R = new()
	R.fields["name"] = S.name
	R.fields["x"] = S.x
	R.fields["y"] = S.y
	known_sectors[S.name] = R

	if (notify)
		audible_message(SPAN_NOTICE("\The [src] pings with a new known sector: [S] at coordinates [S.x] by [S.y]."))

/obj/machinery/computer/ship/helm/Process()
	..()

	if (!linked)
		if (current_operator)
			to_chat(current_operator, SPAN_DANGER("\The [src]'s controls lock up with an error flashing across the screen: Connection to vessel lost!"))
			set_operator(null, TRUE)
		return

	if (current_operator && (!Adjacent(current_operator) || CanUseTopic(current_operator) != STATUS_INTERACTIVE || !viewing_overmap(current_operator)))
		set_operator(null)

	if (autopilot && dx && dy)
		var/turf/T = locate(dx,dy,GLOB.using_map.overmap_z)
		if(linked.loc == T)
			if(!linked.is_moving())
				autopilot = 0
			else
				linked.decelerate(accellimit)
		else
			var/brake_path = linked.get_brake_path() / HALF_UNIT_DIAGONAL //get_dist is steps, not hypotenuse
			var/direction = get_dir(linked.loc, T)
			var/acceleration = min(linked.get_acceleration(), accellimit)
			var/speed = linked.get_speed()
			var/heading = linked.get_heading()

			// Destination is current grid or speedlimit is exceeded
			if ((get_dist(linked.loc, T) <= brake_path) || speed > speedlimit)
				linked.decelerate(accellimit)
			// Heading does not match direction
			else if (heading & ~direction)
				linked.accelerate(turn(heading & ~direction, 180), accellimit)
			// All other cases, move toward direction
			else if (speed + acceleration <= speedlimit)
				linked.accelerate(direction, accellimit)

		if (current_operator)
			to_chat(current_operator, SPAN_DANGER("\The [src]'s autopilot is active and wrests control from you!"))
			set_operator(null, TRUE, TRUE)

		return

/obj/machinery/computer/ship/helm/relaymove(mob/user, direction)
	if(viewing_overmap(user) && linked)
		if(prob(user.skill_fail_chance(SKILL_PILOT, 50, linked.skill_needed, factor = 1)))
			direction = turn(direction,pick(90,-90))
		linked.relaymove(user, direction, accellimit)
		set_operator(user)
		return 1

/obj/machinery/computer/ship/helm/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	var/data[0]

	if(!linked)
		display_reconnect_dialog(user, "helm")
	else
		var/turf/T = get_turf(linked)
		var/obj/overmap/visitable/sector/current_sector = locate() in T

		var/mob/living/silicon/silicon = user
		data["viewing_silicon"] = ismachinerestricted(silicon)

		data["sector"] = current_sector ? current_sector.name : "Deep Space"
		data["sector_info"] = current_sector ? current_sector.desc : "Not Available"
		data["landed"] = linked.get_landed_info()
		data["s_x"] = linked.x
		data["s_y"] = linked.y
		data["dest"] = dy && dx
		data["d_x"] = dx
		data["d_y"] = dy
		data["speedlimit"] = speedlimit ? speedlimit*1000 : "Halted"
		data["accel"] = min(round(linked.get_acceleration()*1000, 0.01),accellimit*1000)
		data["heading"] = linked.get_heading_angle() ? linked.get_heading_angle() : 0
		data["autopilot"] = autopilot
		data["manual_control"] = viewing_overmap(user)
		data["canburn"] = linked.can_burn()
		data["accellimit"] = accellimit*1000

		var/speed = round(linked.get_speed()*1000, 0.01)
		if(linked.get_speed() < SHIP_SPEED_SLOW)
			speed = SPAN_GOOD("[speed]")
		if(linked.get_speed() > SHIP_SPEED_FAST)
			speed = SPAN_CLASS("average", "[speed]")
		data["speed"] = speed

		if(linked.get_speed())
			data["ETAnext"] = "[round(linked.ETA()/10)] seconds"
		else
			data["ETAnext"] = "N/A"

		var/list/locations[0]
		for (var/key in known_sectors)
			var/datum/computer_file/data/waypoint/R = known_sectors[key]
			var/list/rdata[0]
			rdata["name"] = R.fields["name"]
			rdata["x"] = R.fields["x"]
			rdata["y"] = R.fields["y"]
			rdata["reference"] = "\ref[R]"
			locations.Add(list(rdata))

		data["locations"] = locations

		ui = SSnano.try_update_ui(user, src, ui_key, ui, data, force_open)
		if (!ui)
			ui = new(user, src, ui_key, "helm.tmpl", "[linked.name] Helm Control", 565, 545)
			ui.set_initial_data(data)
			ui.open()
			ui.set_auto_update(1)

/obj/machinery/computer/ship/helm/OnTopic(mob/user, list/href_list, state)
	if(..())
		return TOPIC_HANDLED

	if(!linked)
		return TOPIC_HANDLED

	if (href_list["add"])
		var/datum/computer_file/data/waypoint/R = new()
		var/sec_name = input("Input naviation entry name", "New navigation entry", "Sector #[length(known_sectors)]") as text
		if(!CanInteract(user,state))
			return TOPIC_NOACTION
		if(!sec_name)
			sec_name = "Sector #[length(known_sectors)]"
		R.fields["name"] = sec_name
		if(sec_name in known_sectors)
			to_chat(user, SPAN_WARNING("Sector with that name already exists, please input a different name."))
			return TOPIC_REFRESH
		switch(href_list["add"])
			if("current")
				R.fields["x"] = linked.x
				R.fields["y"] = linked.y
			if("new")
				var/newx = input("Input new entry x coordinate", "Coordinate input", linked.x) as num
				if(!CanInteract(user,state))
					return TOPIC_REFRESH
				var/newy = input("Input new entry y coordinate", "Coordinate input", linked.y) as num
				if(!CanInteract(user,state))
					return TOPIC_NOACTION
				R.fields["x"] = clamp(newx, 1, world.maxx)
				R.fields["y"] = clamp(newy, 1, world.maxy)
		known_sectors[sec_name] = R

	if (href_list["remove"])
		var/datum/computer_file/data/waypoint/R = locate(href_list["remove"])
		if(R)
			known_sectors.Remove(R.fields["name"])
			qdel(R)

	if (href_list["setx"])
		var/newx = input("Input new destination x coordinate", "Coordinate input", dx) as num|null
		if(!CanInteract(user,state))
			return
		if (newx)
			dx = clamp(newx, 1, world.maxx)

	if (href_list["sety"])
		var/newy = input("Input new destination y coordinate", "Coordinate input", dy) as num|null
		if(!CanInteract(user,state))
			return
		if (newy)
			dy = clamp(newy, 1, world.maxy)

	if (href_list["x"] && href_list["y"])
		dx = text2num(href_list["x"])
		dy = text2num(href_list["y"])

	if (href_list["reset"])
		dx = 0
		dy = 0

	if (href_list["speedlimit"])
		var/newlimit = input("Autopilot Speed Limit (0 ~ [round(linked.max_autopilot * 1000, 0.1)])", "Autopilot speed limit", speedlimit * 1000) as num|null
		if (!isnull(newlimit))
			speedlimit = round(clamp(newlimit, 0, linked.max_autopilot * 1000), 0.1) * 0.001

	if (href_list["accellimit"])
		var/newlimit = input("Input new acceleration limit (0 ~ 10)", "Acceleration limit", accellimit * 1000) as num|null
		if (!isnull(newlimit))
			accellimit = round(clamp(newlimit, 0, 10)) * 0.001

	if (href_list["move"])
		var/ndir = text2num(href_list["move"])
		if(prob(user.skill_fail_chance(SKILL_PILOT, 50, linked.skill_needed, factor = 1)))
			ndir = turn(ndir,pick(90,-90))
		linked.relaymove(user, ndir, accellimit)

	if (href_list["brake"])
		linked.decelerate(accellimit)

	if (href_list["apilot"])
		autopilot = !autopilot
		if (autopilot)
			set_operator(null, autopilot = TRUE)
		else if (viewing_overmap(user))
			set_operator(user)

	if (href_list["manual"])
		viewing_overmap(user) ? unlook(user) : look(user)
	//[SIERRA-ADD]
	if(href_list["Throw off"])
		Throw_off_the_pursuers(user)
	//[SIERRA-ADD]
	add_fingerprint(user)
	updateUsrDialog()


/obj/machinery/computer/ship/helm/unlook(mob/user)
	. = ..()
	if (current_operator == user)
		if (user.client)
			user.client.pixel_x = 0
			user.client.pixel_y = 0
		set_operator(null)


/obj/machinery/computer/ship/helm/look(mob/user)
	. = ..()
	if (!autopilot)
		set_operator(user)


/**
 * Updates `current_operator` to the new user, or `null` and ejects the old operator from the overmap view - Only one person on a helm at a time!
 * Will call `display_operator_change_message()` if `silent` is `FALSE`.
 * `autopilot` will prevent ejection from the overmap (You want to monitor your autopilot right?) and by passed on to `display_operator_change_message()`.
 * Skips ghosts and observers to prevent accidental external influencing of flight.
 */
/obj/machinery/computer/ship/helm/proc/set_operator(mob/user, silent, autopilot)
	if (isobserver(user) || user == current_operator)
		return

	var/mob/old_operator = current_operator
	current_operator = user
	linked.update_operator_skill(current_operator)
	if (!autopilot && old_operator && viewing_overmap(old_operator))
		unlook(old_operator)

	if (!silent)
		display_operator_change_message(old_operator, current_operator, autopilot)


/**
 * Displays visible messages indicating a change in operator.
 * `autopilot` will affect the displayed message.
 */
/obj/machinery/computer/ship/helm/proc/display_operator_change_message(mob/old_operator, mob/new_operator, autopilot)
	if (!old_operator)
		new_operator.visible_message(
			SPAN_NOTICE("\The [new_operator] takes \the [src]'s controls."),
			SPAN_NOTICE("You take \the [src]'s controls.")
		)
	else if (!new_operator)
		if (autopilot)
			old_operator.visible_message(
				SPAN_NOTICE("\The [old_operator] engages \the [src]'s autopilot and releases the controls."),
				SPAN_NOTICE("You engage \the [src]'s autopilot and release the controls.")
			)
		else
			old_operator.visible_message(
				SPAN_WARNING("\The [old_operator] releases \the [src]'s controls."),
				SPAN_WARNING("You release \the [src]'s controls.")
			)
	else
		old_operator.visible_message(
			SPAN_WARNING("\The [new_operator] takes \the [src]'s controls from \the [old_operator]."),
			SPAN_DANGER("\The [new_operator] takes \the [src]'s controls from you!")
		)


/obj/machinery/computer/ship/helm/emag_act(remaining_charges, mob/user, emag_source)
	if (user)
		var/user_message = "You swipe \the [emag_source] against \the [src],"
		if (emagged)
			user_message = SPAN_WARNING("[user_message] achieving nothing new.")
		else
			user_message = SPAN_NOTICE("[user_message] frying the access locks.")
		user.visible_message(
			SPAN_ITALIC("\The [user] swipes \an [emag_source] against \the [src]."),
			user_message,
			range = 5
		)
	if (emagged)
		return
	emagged = TRUE
	if (req_access)
		req_access.Cut()
	return 1

/obj/machinery/computer/ship/helm/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/computer/ship/helm/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/computer/ship/helm/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client)
		return STATUS_CLOSE
	if(!viewing_overmap(user) || !user?.Adjacent(src))
		return ..()
	if(!user.client || MACHINE_IS_BROKEN(src) || (!interact_offline && !is_powered()))
		return STATUS_CLOSE
	if(user.direct_machine_interface(src))
		if(isobserver(user))
			return GLOB.tgui_default_state.can_use_topic(src, user)
		var/mob/living/silicon/silicon = user
		if(silicon_restriction && ismachinerestricted(silicon))
			return silicon_restriction
		return user.shared_tgui_interaction(src)
	if(GET_FLAGS(stat, MACHINE_STAT_NOSCREEN))
		return STATUS_CLOSE
	if(req_access && !allowed(user))
		return STATUS_UPDATE
	if(GET_FLAGS(stat, MACHINE_STAT_NOINPUT))
		return STATUS_UPDATE
	return user.shared_tgui_interaction(src)

/obj/machinery/computer/ship/helm/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		var/title = linked ? "[linked.name] Helm Control" : "Helm Control"
		ui = new(user, src, "NtosHelm", title)
		ui.open()

/obj/machinery/computer/ship/helm/check_eye(mob/user)
	if(!user || !user.Adjacent(src) || user.blinded || !linked)
		unlook(user)
		return -1
	return 0

/obj/machinery/computer/ship/helm/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/mob/living/silicon/silicon = user
	var/theme = user?.get_preference_value(/datum/client_preference/ntos_theme)
	var/list/data = list(
		"PC_device_theme" = (istext(theme) && length(theme)) ? theme : "ntos",
		"PC_hasheader" = TRUE,
		"PC_showshutdown" = FALSE,
		"PC_showexitprogram" = FALSE,
		"PC_stationdate" = stationdate2text(),
		"PC_stationtime" = stationtime2text(),
		"has_ship_interface" = TRUE,
		"connected" = !!linked,
		"viewing_silicon" = ismachinerestricted(silicon),
		"max_x" = world.maxx,
		"max_y" = world.maxy,
	)
	if(!linked)
		return data
	data += get_helm_flight_data()
	data += get_helm_navigation_data(user)
	return data

/obj/machinery/computer/ship/helm/proc/get_helm_flight_data()
	var/turf/ship_turf = get_turf(linked)
	var/obj/overmap/visitable/sector/current_sector = locate() in ship_turf
	var/speed = round(linked.get_speed() * 1000, 0.01)
	return list(
		"sector" = current_sector ? current_sector.name : "Deep Space",
		"sector_info" = current_sector ? current_sector.desc : "Not Available",
		"landed" = linked.get_landed_info(),
		"ship_x" = linked.x,
		"ship_y" = linked.y,
		"speed" = speed,
		"speed_slow" = linked.get_speed() < SHIP_SPEED_SLOW,
		"speed_fast" = linked.get_speed() > SHIP_SPEED_FAST,
		"eta" = linked.get_speed() ? "[round(linked.ETA() / 10)] seconds" : "N/A",
	)

/obj/machinery/computer/ship/helm/proc/get_helm_navigation_data(mob/user)
	var/heading = linked.get_heading_angle()
	var/remaining_throw_off_cd = max(0, ceil((throw_off_cooldown - (world.time - last_throw_off)) / 10))
	return list(
		"has_destination" = !!(dx && dy),
		"destination_x" = dx,
		"destination_y" = dy,
		"max_speed_limit" = round(linked.max_autopilot * 1000, 0.1),
		"speed_limit" = speedlimit * 1000,
		"acceleration_limit" = accellimit * 1000,
		"acceleration" = min(round(linked.get_acceleration() * 1000, 0.01), accellimit * 1000),
		"heading" = heading ? heading : 0,
		"autopilot" = !!autopilot,
		"manual_control" = viewing_overmap(user),
		"can_burn" = !!linked.can_burn(),
		"can_throw_off" = !!linked.can_throw_off,
		"has_pursuers" = !!LAZYLEN(linked.contents),
		"throw_off_cooldown" = last_throw_off ? remaining_throw_off_cd : 0,
		"waypoints" = get_helm_waypoint_data(),
	)

/obj/machinery/computer/ship/helm/proc/get_helm_waypoint_data()
	var/list/waypoints = list()
	for(var/key in known_sectors)
		var/datum/computer_file/data/waypoint/waypoint = known_sectors[key]
		waypoints += list(list(
			"key" = key,
			"name" = waypoint.fields["name"],
			"x" = waypoint.fields["x"],
			"y" = waypoint.fields["y"],
		))
	return waypoints

/obj/machinery/computer/ship/helm/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(action != "reconnect" && !linked)
		return FALSE
	var/handled = FALSE
	if(action == "reconnect")
		sync_linked()
		handled = TRUE
	else if(action in list("move", "brake", "manual_control", "autopilot"))
		handled = handle_helm_flight_action(action, params, ui.user)
	else if(action in list("set_destination", "clear_destination", "speed_limit", "acceleration_limit"))
		handled = handle_helm_navigation_action(action, params)
	else if(action in list("add_waypoint", "remove_waypoint", "plot_waypoint"))
		handled = handle_helm_waypoint_action(action, params, ui.user)
	else if(action == "throw_off" && istype(ui.user, /mob/living))
		var/mob/living/living_user = ui.user
		Throw_off_the_pursuers(living_user)
		handled = TRUE
	if(!handled)
		return FALSE
	add_fingerprint(ui.user)
	return TRUE

/obj/machinery/computer/ship/helm/proc/handle_helm_flight_action(action, list/params, mob/user)
	if(action == "move")
		var/direction = params["direction"]
		if(!isnum(direction) || !(direction in list(NORTH, SOUTH, EAST, WEST, NORTHEAST, NORTHWEST, SOUTHEAST, SOUTHWEST)))
			return FALSE
		if(prob(user.skill_fail_chance(SKILL_PILOT, 50, linked.skill_needed, factor = 1)))
			direction = turn(direction, pick(90, -90))
		linked.relaymove(user, direction, accellimit)
	else if(action == "brake")
		linked.decelerate(accellimit)
	else if(action == "manual_control")
		viewing_overmap(user) ? unlook(user) : look(user)
	else
		if(!(dx && dy))
			return FALSE
		autopilot = !autopilot
		if(autopilot)
			set_operator(null, autopilot = TRUE)
		else if(viewing_overmap(user))
			set_operator(user)
	return TRUE

/obj/machinery/computer/ship/helm/proc/handle_helm_navigation_action(action, list/params)
	if(action == "clear_destination")
		dx = 0
		dy = 0
		return TRUE
	if(action == "set_destination")
		var/new_x = params["x"]
		var/new_y = params["y"]
		if(!isnum(new_x) || !isnum(new_y))
			return FALSE
		dx = clamp(round(new_x), 1, world.maxx)
		dy = clamp(round(new_y), 1, world.maxy)
		return TRUE
	var/new_limit = params["value"]
	if(!isnum(new_limit))
		return FALSE
	if(action == "speed_limit")
		speedlimit = round(clamp(new_limit, 0, linked.max_autopilot * 1000), 0.1) * 0.001
	else
		accellimit = round(clamp(new_limit, 0, 10)) * 0.001
	return TRUE

/obj/machinery/computer/ship/helm/proc/handle_helm_waypoint_action(action, list/params, mob/user)
	if(action == "plot_waypoint")
		var/key = params["key"]
		if(!istext(key) || !known_sectors[key])
			return FALSE
		var/datum/computer_file/data/waypoint/waypoint = known_sectors[key]
		dx = waypoint.fields["x"]
		dy = waypoint.fields["y"]
		return TRUE
	if(action == "remove_waypoint")
		var/remove_key = params["key"]
		if(!istext(remove_key) || !known_sectors[remove_key])
			return FALSE
		var/datum/computer_file/data/waypoint/removed = known_sectors[remove_key]
		known_sectors.Remove(remove_key)
		qdel(removed)
		return TRUE
	return add_helm_waypoint(params, user)

/obj/machinery/computer/ship/helm/proc/add_helm_waypoint(list/params, mob/user)
	var/waypoint_name = params["name"]
	if(!istext(waypoint_name) || !isnum(params["x"]) || !isnum(params["y"]))
		return FALSE
	waypoint_name = copytext(trimtext(sanitize(waypoint_name, encode = 0)), 1, 41)
	if(!length(waypoint_name))
		waypoint_name = "Sector #[length(known_sectors)]"
	if(waypoint_name in known_sectors)
		to_chat(user, SPAN_WARNING("Sector with that name already exists, please input a different name."))
		return FALSE
	var/datum/computer_file/data/waypoint/new_waypoint = new()
	new_waypoint.fields["name"] = waypoint_name
	new_waypoint.fields["x"] = clamp(round(params["x"]), 1, world.maxx)
	new_waypoint.fields["y"] = clamp(round(params["y"]), 1, world.maxy)
	known_sectors[waypoint_name] = new_waypoint
	return TRUE
