/obj/item/device/gps/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/obj/item/device/gps/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/item/device/gps/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client)
		return STATUS_CLOSE
	if(user.contains(src) || (ismob(loc) && loc.contains(user)))
		return user.shared_tgui_interaction(src)
	return ..()

/obj/item/device/gps/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Gps", name)
		ui.open()

/obj/item/device/gps/proc/tgui_valid_hex_color(raw)
	if(!istext(raw) || length(raw) != 7)
		return FALSE
	if(copytext(raw, 1, 2) != "#")
		return FALSE
	var/static/regex/hex_pattern = regex(@{"^#[0-9a-fA-F]{6}$"})
	return !!hex_pattern.Find(raw)

/obj/item/device/gps/proc/tgui_resolve_gps_ref(raw_ref, allow_tracked_only = FALSE)
	if(!istext(raw_ref) || !length(raw_ref))
		return null
	var/obj/item/device/gps/gps = locate(raw_ref)
	if(istype(gps) && !QDELETED(gps) && (gps in global.all_gps_units))
		return gps
	if(allow_tracked_only && islist(tracking_devices) && (raw_ref in tracking_devices))
		return gps
	return null

/obj/item/device/gps/proc/tgui_build_signal_list(turf/curr, z_level_detection)
	var/list/gps_list = list()
	if(!istype(curr))
		return gps_list
	for(var/obj/item/device/gps/G as anything in global.all_gps_units)
		if(G == src || QDELETED(G) || !can_track(G, z_level_detection))
			continue
		var/turf/T = get_turf(G)
		if(!istype(T))
			continue
		var/area/A = get_area(G)
		var/gps_ref = "\ref[G]"
		var/saved_color = LAZYACCESS(tracking_devices, gps_ref)
		var/color_hex = tgui_valid_hex_color(saved_color) ? saved_color : COLOR_CYAN
		gps_list += list(list(
			"gps_ref" = gps_ref,
			"gps_tag" = G.gps_tag,
			"is_special_gps_marker" = !!G.is_special_gps_marker,
			"being_tracked" = !!(gps_ref in tracking_devices),
			"showing_label" = !!LAZYACCESS(showing_tracked_names, gps_ref),
			"color" = color_hex,
			"area_name" = A ? strip_improper(A.name) : "Unknown Area",
			"direction" = get_compass_direction_string(curr, T),
			"degrees" = round(Get_Angle(curr, T)),
			"distX" = T.x - curr.x,
			"distY" = T.y - curr.y,
			"distance" = round(get_dist(curr, T), 10),
			"local" = (curr.z == T.z),
			"x" = T.x,
			"y" = T.y,
			"z" = T.z,
		))
	return gps_list

/obj/item/device/gps/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/turf/curr = get_turf(src)
	var/area/my_area = get_area(src)
	var/z_level_detection = list()
	if(istype(curr))
		if(long_range)
			z_level_detection = (GLOB.using_map.station_levels | GLOB.using_map.contact_levels | GLOB.using_map.player_levels)
		else
			z_level_detection = GetConnectedZlevels(curr.z)

	var/list/gps_list = tracking && !emped ? tgui_build_signal_list(curr, z_level_detection) : list()
	return list(
		"tracking" = !!tracking,
		"emped" = !!emped,
		"gps_tag" = gps_tag,
		"my_area_name" = my_area ? strip_improper(my_area.name) : "Unknown Area",
		"hide_signal" = !!hide_signal,
		"can_hide_signal" = !!can_hide_signal,
		"has_location" = istype(curr),
		"curr_x" = istype(curr) ? curr.x : 0,
		"curr_y" = istype(curr) ? curr.y : 0,
		"curr_z" = istype(curr) ? curr.z : 0,
		"local_mode" = !!local_mode,
		"gps_list" = gps_list,
	)

/obj/item/device/gps/proc/tgui_handle_waypoint_act(action, list/params, mob/user)
	var/gps_ref = params["ref"]
	if(!istext(gps_ref))
		return FALSE
	switch(action)
		if("start_track")
			var/obj/item/device/gps/gps = tgui_resolve_gps_ref(gps_ref)
			if(!istype(gps))
				return FALSE
			LAZYSET(tracking_devices, gps_ref, COLOR_SILVER)
			LAZYSET(showing_tracked_names, gps_ref, TRUE)
			to_chat(user, SPAN_NOTICE("\The [src] is now tracking [gps.gps_tag]."))
			update_compass()
			return TRUE
		if("stop_track")
			var/obj/item/device/gps/gps = tgui_resolve_gps_ref(gps_ref, allow_tracked_only = TRUE)
			if(!gps && !(gps_ref in tracking_devices))
				return FALSE
			compass?.clear_waypoint(gps_ref)
			LAZYREMOVE(tracking_devices, gps_ref)
			LAZYREMOVE(showing_tracked_names, gps_ref)
			if(istype(gps) && !QDELETED(gps))
				to_chat(user, SPAN_NOTICE("\The [src] is no longer tracking [gps.gps_tag]."))
			update_compass()
			return TRUE
		if("track_label")
			var/obj/item/device/gps/gps = tgui_resolve_gps_ref(gps_ref)
			if(!istype(gps))
				return FALSE
			var/now_showing = !LAZYACCESS(showing_tracked_names, gps_ref)
			if(now_showing)
				LAZYSET(showing_tracked_names, gps_ref, TRUE)
			else
				LAZYREMOVE(showing_tracked_names, gps_ref)
			to_chat(user, SPAN_NOTICE("\The [src] is [now_showing ? "now showing" : "no longer showing"] labels for [gps.gps_tag]."))
			update_compass()
			return TRUE
		if("track_color")
			var/obj/item/device/gps/gps = tgui_resolve_gps_ref(gps_ref)
			if(!istype(gps))
				return FALSE
			var/raw_color = params["color"]
			var/new_color = null
			if(istext(raw_color))
				if(!tgui_valid_hex_color(raw_color))
					return FALSE
				new_color = raw_color
			else
				var/current_color = LAZYACCESS(tracking_devices, gps_ref) || COLOR_CYAN
				new_color = input(user, "Enter a new tracking color.", "GPS Waypoint Color", current_color) as color|null
				if(!new_color || !tgui_valid_hex_color(new_color) || QDELETED(gps) || user.incapacitated() || (!user.contains(src) && !(ismob(loc) && loc.contains(user)) && !in_range(src, user)))
					return FALSE
			LAZYSET(tracking_devices, gps_ref, new_color)
			to_chat(user, SPAN_NOTICE("You adjust the colour \the [src] is using to highlight [gps.gps_tag]."))
			update_compass()
			return TRUE
	return null

/obj/item/device/gps/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(action == "toggle_power")
		toggle_tracking(user)
		return TRUE
	if(emped)
		return FALSE

	var/waypoint_result = tgui_handle_waypoint_act(action, params, user)
	if(!isnull(waypoint_result))
		return waypoint_result

	switch(action)
		if("tag")
			var/raw_tag = params["tag"]
			if(!istext(raw_tag))
				return FALSE
			var/clean = uppertext(copytext_char(sanitizeSafe(raw_tag, 10, encode = 0), 1, 11))
			if(!length(clean))
				return FALSE
			if(!in_range(src, user) && !user.contains(src) && !(ismob(loc) && loc.contains(user)))
				return FALSE
			gps_tag = clean
			name = "[initial(name)] ([gps_tag])"
			to_chat(user, SPAN_NOTICE("You set your GPS's tag to '[gps_tag]'."))
			return TRUE
		if("range")
			local_mode = !local_mode
			to_chat(user, SPAN_NOTICE("You set the signal receiver to [local_mode ? "'NARROW'" : "'BROAD'"]."))
			return TRUE
		if("hide")
			if(!can_hide_signal)
				return FALSE
			hide_signal = !hide_signal
			to_chat(user, SPAN_NOTICE("You set the device to [hide_signal ? "not " : ""]broadcast a signal while scanning for other signals."))
			return TRUE
	return FALSE
