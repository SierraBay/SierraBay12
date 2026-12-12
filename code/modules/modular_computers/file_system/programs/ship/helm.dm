/datum/computer_file/program/ship/helm
	filename = "helm"
	filedesc = "Helm Control"
	nanomodule_path = /datum/nano_module/program/ship/helm
	program_icon_state = "helm"
	program_key_state = "teleport_key"
	program_menu_icon = "shuffle"
	extended_desc = "A navigation system used to control spacecraft big and small, allowing for configuration of heading and autopilot as well as providing navigational data."
	required_parts = list(/obj/item/stock_parts/computer/ship_interface)
	size = 5

/datum/computer_file/program/ship/helm/process_tick()
	..()
	var/datum/nano_module/program/ship/helm/helm_program = NM
	if(!istype(helm_program))
		return
	helm_program.relayed_process()

/datum/nano_module/program/ship/helm
	name = "Helm Control"
	var/autopilot = FALSE
	var/list/known_sectors = list()
	var/dx = 0
	var/dy = 0
	var/speedlimit = 1 / (20 SECONDS)
	var/accellimit = 0.001
	var/mob/current_operator
	var/last_throw_off = 0
	var/throw_off_cooldown = 10 SECONDS

/datum/nano_module/program/ship/helm/New()
	..()
	for(var/obj/overmap/visitable/sector as anything in GLOB.known_overmap_sectors)
		add_known_sector(sector)

/datum/nano_module/program/ship/helm/Destroy()
	if(LAZYLEN(viewers))
		for(var/weakref/viewer_ref as anything in viewers)
			var/mob/viewer = viewer_ref.resolve()
			if(viewer)
				unlook(viewer)
	set_operator(null, TRUE)
	for(var/key in known_sectors)
		qdel(known_sectors[key])
	known_sectors.Cut()
	. = ..()

/datum/nano_module/program/ship/helm/proc/add_known_sector(obj/overmap/visitable/sector/sector, notify = FALSE)
	if(!istype(sector))
		return
	var/datum/computer_file/data/waypoint/waypoint = new()
	waypoint.fields["name"] = sector.name
	waypoint.fields["x"] = sector.x
	waypoint.fields["y"] = sector.y
	known_sectors[sector.name] = waypoint
	if(notify && program?.computer)
		program.computer.audible_notification(null)
		program.computer.visible_notification("New known sector: [sector] at coordinates [sector.x] by [sector.y].")

/datum/nano_module/program/ship/helm/proc/relayed_process()
	if(!linked)
		if(current_operator)
			to_chat(current_operator, SPAN_DANGER("\The [nano_host()]'s controls lock up with an error flashing across the screen: Connection to vessel lost!"))
			set_operator(null, TRUE)
		return

	var/atom/host = program?.computer?.get_physical_host()
	if(current_operator && (!host || !current_operator.Adjacent(host) || !viewing_overmap(current_operator)))
		set_operator(null)

	if(autopilot && dx && dy)
		process_autopilot()

/datum/nano_module/program/ship/helm/proc/process_autopilot()
	var/turf/target_turf = locate(dx, dy, GLOB.using_map.overmap_z)
	if(!target_turf)
		autopilot = FALSE
		return
	if(linked.loc == target_turf)
		if(!linked.is_moving())
			autopilot = FALSE
		else
			linked.decelerate(accellimit)
	else
		var/brake_path = linked.get_brake_path() / HALF_UNIT_DIAGONAL
		var/direction = get_dir(linked.loc, target_turf)
		var/acceleration = min(linked.get_acceleration(), accellimit)
		var/speed = linked.get_speed()
		var/heading = linked.get_heading()

		if((get_dist(linked.loc, target_turf) <= brake_path) || speed > speedlimit)
			linked.decelerate(accellimit)
		else if(heading & ~direction)
			linked.accelerate(turn(heading & ~direction, 180), accellimit)
		else if(speed + acceleration <= speedlimit)
			linked.accelerate(direction, accellimit)

	if(current_operator)
		to_chat(current_operator, SPAN_DANGER("\The [nano_host()]'s autopilot is active and wrests control from you!"))
		set_operator(null, TRUE, TRUE)

/datum/nano_module/program/ship/helm/tgui_host(mob/user)
	return nano_host()

/datum/nano_module/program/ship/helm/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/nano_module/program/ship/helm/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client)
		return STATUS_CLOSE
	if(program && program.program_state != PROGRAM_STATE_ACTIVE)
		return STATUS_CLOSE
	if(program?.computer && !program.computer.host_status())
		return STATUS_CLOSE
	if(viewing_overmap(user) && user.Adjacent(nano_host()))
		if(isobserver(user))
			return GLOB.tgui_default_state.can_use_topic(nano_host(), user)
		var/mob/living/silicon/silicon = user
		if(ismachinerestricted(silicon))
			return STATUS_UPDATE
		return user.shared_tgui_interaction(nano_host())
	return ..()

/datum/nano_module/program/ship/helm/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/ship/helm/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		var/title = linked ? "[linked.name] Helm Control" : "Helm Control"
		ui = new(user, src, "NtosHelm", title)
		ui.open()

/datum/nano_module/program/ship/helm/tgui_close(mob/user)
	unlook(user)
	return ..()

/datum/nano_module/program/ship/helm/check_eye(mob/user)
	if(!user)
		return -1
	var/atom/host = program?.computer?.get_physical_host()
	if(!linked || !host || !user.Adjacent(host) || user.blinded)
		unlook(user)
		return -1
	return 0

/datum/nano_module/program/ship/helm/tgui_static_data(mob/user)
	var/list/data = list()
	data["max_x"] = world.maxx
	data["max_y"] = world.maxy
	return data

/datum/nano_module/program/ship/helm/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/mob/living/silicon/silicon = user
	data["connected"] = !!linked
	data["viewing_silicon"] = ismachinerestricted(silicon)
	data["has_ship_interface"] = !!program?.computer?.get_component(/obj/item/stock_parts/computer/ship_interface)
	data["max_x"] = world.maxx
	data["max_y"] = world.maxy
	if(!linked)
		return data
	data += get_helm_flight_data()
	data += get_helm_navigation_data(user)
	return data

/datum/nano_module/program/ship/helm/proc/get_helm_flight_data()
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

/datum/nano_module/program/ship/helm/proc/get_helm_navigation_data(mob/user)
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

/datum/nano_module/program/ship/helm/proc/get_helm_waypoint_data()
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

/datum/nano_module/program/ship/helm/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE
	if(action == "reconnect")
		sync_linked()
		return TRUE
	if(!linked)
		return FALSE
	var/mob/living/silicon/silicon = ui.user
	if(ismachinerestricted(silicon))
		return FALSE
	if(!program?.computer?.get_component(/obj/item/stock_parts/computer/ship_interface))
		return FALSE

	var/handled = FALSE
	if(action in list("move", "brake", "manual_control", "autopilot"))
		handled = handle_helm_flight_action(action, params, ui.user)
	else if(action in list("set_destination", "clear_destination", "speed_limit", "acceleration_limit"))
		handled = handle_helm_navigation_action(action, params)
	else if(action in list("add_waypoint", "remove_waypoint", "plot_waypoint"))
		handled = handle_helm_waypoint_action(action, params, ui.user)
	else if(action == "throw_off" && istype(ui.user, /mob/living))
		var/mob/living/living_user = ui.user
		throw_off_pursuers(living_user)
		handled = TRUE
	return handled

/datum/nano_module/program/ship/helm/proc/handle_helm_flight_action(action, list/params, mob/user)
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
			set_operator(null, autopilot_engaged = TRUE)
		else if(viewing_overmap(user))
			set_operator(user)
	return TRUE

/datum/nano_module/program/ship/helm/proc/handle_helm_navigation_action(action, list/params)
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

/datum/nano_module/program/ship/helm/proc/handle_helm_waypoint_action(action, list/params, mob/user)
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

/datum/nano_module/program/ship/helm/proc/add_helm_waypoint(list/params, mob/user)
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

/datum/nano_module/program/ship/helm/look(mob/user)
	. = ..()
	if(!autopilot)
		set_operator(user)

/datum/nano_module/program/ship/helm/unlook(mob/user)
	. = ..()
	if(current_operator == user)
		if(user.client)
			user.client.pixel_x = 0
			user.client.pixel_y = 0
		set_operator(null)

/datum/nano_module/program/ship/helm/proc/set_operator(mob/user, silent = FALSE, autopilot_engaged = FALSE)
	if(isobserver(user) || user == current_operator)
		return

	var/mob/old_operator = current_operator
	current_operator = user
	if(linked)
		linked.update_operator_skill(current_operator)
	if(!autopilot_engaged && old_operator && viewing_overmap(old_operator))
		unlook(old_operator)

	if(!silent)
		display_operator_change_message(old_operator, current_operator, autopilot_engaged)

/datum/nano_module/program/ship/helm/proc/display_operator_change_message(mob/old_operator, mob/new_operator, autopilot_engaged = FALSE)
	var/atom/host = nano_host()
	if(!old_operator && new_operator)
		new_operator.visible_message(
			SPAN_NOTICE("\The [new_operator] takes \the [host]'s controls."),
			SPAN_NOTICE("You take \the [host]'s controls.")
		)
	else if(!new_operator && old_operator)
		if(autopilot_engaged)
			old_operator.visible_message(
				SPAN_NOTICE("\The [old_operator] engages \the [host]'s autopilot and releases the controls."),
				SPAN_NOTICE("You engage \the [host]'s autopilot and release the controls.")
			)
		else
			old_operator.visible_message(
				SPAN_WARNING("\The [old_operator] releases \the [host]'s controls."),
				SPAN_WARNING("You release \the [host]'s controls.")
			)
	else if(old_operator && new_operator)
		old_operator.visible_message(
			SPAN_WARNING("\The [new_operator] takes \the [host]'s controls from \the [old_operator]."),
			SPAN_DANGER("\The [new_operator] takes \the [host]'s controls from you!")
		)

/datum/nano_module/program/ship/helm/proc/throw_off_pursuers(mob/living/user)
	if(!linked.can_throw_off)
		to_chat(user, SPAN_BAD("This ship cant use this maneuver."))
		return
	if(!LAZYLEN(linked.contents))
		to_chat(user, SPAN_BAD("No ships close to our ship."))
		return

	var/initiator_pilot_skill = user.get_skill_value(SKILL_PILOT)
	switch(initiator_pilot_skill)
		if(1)
			throw_off_cooldown = 120 SECONDS
		if(2)
			throw_off_cooldown = 90 SECONDS
		if(3)
			throw_off_cooldown = 60 SECONDS
		if(4)
			throw_off_cooldown = 45 SECONDS
		if(5)
			throw_off_cooldown = 30 SECONDS

	if(world.time - last_throw_off <= throw_off_cooldown)
		to_chat(user, SPAN_BAD("Ship still not ready for throw-off maneuver"))
		return
	last_throw_off = world.time

	for(var/obj/overmap/visitable/ship/landable/picked_shuttle in linked.contents)
		var/mob/living/opponent_pilot
		var/success = FALSE
		for(var/obj/machinery/computer/ship/helm/picked_control_console in picked_shuttle.consoles)
			opponent_pilot = picked_control_console.current_operator
			break

		if(!opponent_pilot)
			success = TRUE
		else
			var/opponent_skill = opponent_pilot.get_skill_value(SKILL_PILOT)
			if((initiator_pilot_skill - opponent_skill) > 2)
				success = TRUE
			else if((opponent_skill - initiator_pilot_skill) > 2)
				success = FALSE
			else if(!prob(50 + (initiator_pilot_skill - opponent_skill * 25)))
				success = TRUE

		if(success)
			if(opponent_pilot)
				to_chat(opponent_pilot, SPAN_BAD("You were thrown off the tail!"))
			to_chat(user, SPAN_GOOD("You successfully threw off [picked_shuttle.shuttle]."))
			linked.burn()
			var/datum/shuttle/shuttle_datum = SSshuttle.shuttles[picked_shuttle.shuttle]
			shuttle_datum.attempt_move(picked_shuttle.landmark)
		else
			if(opponent_pilot)
				to_chat(opponent_pilot, SPAN_GOOD("They tried to throw you off, but you managed to hold position."))
			to_chat(user, SPAN_BAD("You failed to throw off [picked_shuttle.shuttle]."))
