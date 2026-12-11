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
