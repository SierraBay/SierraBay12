// Returns which access is relevant to passed network. Used by the program.
// A return value of 0 indicates no access reqirement
/proc/get_camera_access(network)
	if(!network)
		return 0
	. = GLOB.using_map.get_network_access(network)
	if(.)
		return

	switch(network)
		if(NETWORK_ENGINEERING, NETWORK_ALARM_ATMOS, NETWORK_ALARM_CAMERA, NETWORK_ALARM_FIRE, NETWORK_ALARM_POWER)
			return access_engine
		if(NETWORK_CRESCENT, NETWORK_ERT)
			return access_cent_specops
		if(NETWORK_MEDICAL)
			return access_medical
		if(NETWORK_MINE)
			return access_mailsorting // Cargo office - all cargo staff should have access here.
		if(NETWORK_RESEARCH)
			return access_research
		if(NETWORK_THUNDER)
			return 0
		if(NETWORK_HELMETS)
			return access_eva

	return access_security // Default for all other networks

/datum/computer_file/program/camera_monitor
	filename = "cammon"
	filedesc = "Camera Monitoring"
	nanomodule_path = /datum/nano_module/program/camera_monitor
	program_icon_state = "cameras"
	program_key_state = "generic_key"
	program_menu_icon = "search"
	extended_desc = "This program allows remote access to the camera system. Some camera networks may have additional access requirements."
	size = 12
	available_on_ntnet = TRUE
	requires_ntnet = FALSE
	category = PROG_MONITOR

/datum/nano_module/program/camera_monitor
	name = "Camera Monitoring program"
	available_to_ai = TRUE
	var/obj/machinery/camera/current_camera = null
	var/current_network = null


/datum/nano_module/program/camera_monitor/Destroy()
	QDEL_NULL(cam_screen)
	last_camera_turf = null
	concurrent_users = null
	reset_current()
	. = ..()


/datum/nano_module/program/camera_monitor/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, state = GLOB.default_state)
	tgui_interact(user)

// Intended to be overriden by subtypes to manually add non-station networks to the list.
/datum/nano_module/program/camera_monitor/proc/modify_networks_list(list/networks)
	return networks

/datum/nano_module/program/camera_monitor/proc/can_access_network(mob/user, network_access)
	// No access passed, or 0 which is considered no access requirement. Allow it.
	if(!network_access)
		return 1

	return check_access(user, access_security) || check_access(user, network_access)

/datum/nano_module/program/camera_monitor/Topic(href, href_list)
	if(..())
		return 1

	if(href_list["switch_camera"])
		var/obj/machinery/camera/C = locate(href_list["switch_camera"]) in cameranet.cameras
		var/datum/extension/interactive/ntos/os = get_extension(nano_host(), /datum/extension/interactive/ntos)
		if(!C)
			return
		if(!(current_network in C.network))
			return
		if(!AreConnectedZLevels(get_z(C), get_z(host)) && !(get_z(C) in GLOB.using_map.admin_levels))
			to_chat(usr, "Unable to establish a connection.")
			return
		//[SIERRA-ADD] - ai bypass
		if(isAI(usr))
			switch_to_camera(usr, C)
			return 1
		//[/SIERRA-ADD]
		if (!os?.get_ntnet_status() && !C.is_helmet_cam)
			to_chat(usr, "Unable to establish a connection.")
			return
		if (C.inoperable(MACHINE_STAT_EMPED))
			to_chat(usr, "Unable to establish a connection.")
			return

		switch_to_camera(usr, C)
		apply_visual(usr) //[SIERRA-ADD] - missing visuals
		return 1

	else if(href_list["switch_network"])
		// Either security access, or access to the specific camera network's department is required in order to access the network.
		if(can_access_network(usr, get_camera_access(href_list["switch_network"])))
			current_network = href_list["switch_network"]
		else
			to_chat(usr, "\The [nano_host()] shows an \"Network Access Denied\" error message.")
		return 1

	else if(href_list["reset"])
		reset_current()
		remove_visual(usr) //[SIERRA-ADD] - missing visuals
		usr.reset_view(current_camera)
		return 1

/datum/nano_module/program/camera_monitor/proc/switch_to_camera(mob/user, obj/machinery/camera/C)
	//don't need to check if the camera works for AI because the AI jumps to the camera location and doesn't actually look through cameras.
	if(isAI(user))
		var/mob/living/silicon/ai/A = user
		// Only allow non-carded AIs to view because the interaction with the eye gets all wonky otherwise.
		if(!A.is_in_chassis())
			return 0

		A.eyeobj.setLoc(get_turf(C))
		A.client.eye = A.eyeobj
		return 1

	set_current(C)
	return 1

/datum/nano_module/program/camera_monitor/proc/set_current(obj/machinery/camera/C)
	if(current_camera == C)
		return

	if(current_camera)
		reset_current()

	current_camera = C
	if(current_camera)
		GLOB.destroyed_event.register(current_camera, src, PROC_REF(reset_current))
		GLOB.moved_event.register(current_camera, src, PROC_REF(camera_moved))
		var/mob/living/L = current_camera.loc
		if(istype(L))
			L.tracking_initiated()

/datum/nano_module/program/camera_monitor/proc/camera_moved(atom/movable/moved_atom, atom/old_loc, atom/new_loc)
	if (AreConnectedZLevels(get_z(old_loc), get_z(new_loc)))
		return
	reset_current()

/datum/nano_module/program/camera_monitor/proc/reset_current()
	if(current_camera)
		GLOB.destroyed_event.unregister(current_camera, src, PROC_REF(reset_current))
		GLOB.moved_event.unregister(current_camera, src, PROC_REF(camera_moved))
		var/mob/living/L = current_camera.loc
		if(istype(L))
			L.tracking_cancelled()
	current_camera = null

/datum/nano_module/program/camera_monitor/check_eye(mob/user as mob)
	if(!current_camera)
		return 0
	var/viewflag = current_camera.check_eye(user)
	if ( viewflag < 0 ) //camera doesn't work
		reset_current()
	return viewflag


// ERT Variant of the program
/datum/computer_file/program/camera_monitor/ert
	filename = "ertcammon"
	filedesc = "SCGDF Camera Monitoring"
	extended_desc = "A special version of the camera monitoring system tailored for SCG's security and defense forces. Has expanded access to a broad encryption key database and is compatible with PDAs."
	nanomodule_path = /datum/nano_module/program/camera_monitor/ert
	required_access = access_ert_responder
	usage_flags = PROGRAM_ALL

/datum/nano_module/program/camera_monitor/ert
	name = "SCGDF Camera Monitoring Program"
	available_to_ai = FALSE

// The ERT variant has access to ERT and crescent cams, but still checks for accesses. ERT members should be able to use it.
/datum/nano_module/program/camera_monitor/ert/modify_networks_list(list/networks)
	..()
	networks.Add(list(list("tag" = NETWORK_ERT, "has_access" = 1)))
	networks.Add(list(list("tag" = NETWORK_CRESCENT, "has_access" = 1)))
	return networks

/datum/nano_module/program/camera_monitor/apply_visual(mob/M)
	if(current_camera)
		current_camera.apply_visual(M)
	else
		remove_visual(M)

/datum/nano_module/program/camera_monitor/remove_visual(mob/M)
	if(current_camera)
		current_camera.remove_visual(M)
	usr.client.reload_fov()

#define CAM_TRACKING_POSSIBLE 0

/datum/nano_module/program/camera_monitor
	var/obj/screen/map_view/camera/cam_screen
	var/turf/last_camera_turf
	var/list/concurrent_users
	var/can_spy = FALSE

/datum/nano_module/program/camera_monitor/proc/ensure_cam_screen()
	if(cam_screen)
		return cam_screen
	var/ref_id = "\ref[src]"
	ref_id = replacetext(replacetext(ref_id, "\[", ""), "\]", "")
	var/map_name = "camera_console_[ref_id]_map"
	cam_screen = new()
	cam_screen.generate_view(map_name)
	return cam_screen

/datum/nano_module/program/camera_monitor/tgui_interact(mob/user, datum/tgui/ui)
	if(tgui_status(user, tgui_state(user)) < STATUS_UPDATE)
		ui?.close()
		return
	if(!current_network)
		select_default_network(user)
	ensure_cam_screen()
	ui = SStgui.try_update_ui(user, src, ui)
	update_active_camera_screen(user)
	if(!ui)
		ui = new(user, src, "CameraConsole", program?.filedesc || name)
		if(ui.open())
			LAZYDISTINCTADD(concurrent_users, "\ref[user]")
			cam_screen?.display_to(user)

/datum/nano_module/program/camera_monitor/tgui_close(mob/user)
	if(user)
		LAZYREMOVE(concurrent_users, "\ref[user]")
	cam_screen?.hide_from(user)
	if(!length(concurrent_users))
		reset_current()
		last_camera_turf = null
		cam_screen?.show_camera_static()
	return ..()

/datum/nano_module/program/camera_monitor/tgui_static_data(mob/user)
	ensure_cam_screen()
	var/list/data = list()
	data["mapRef"] = cam_screen?.assigned_map
	data["can_spy"] = can_spy
	return data

/datum/nano_module/program/camera_monitor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["activeCamera"] = build_active_camera_data(user)
	data["current_network"] = current_network
	data["networks"] = build_networks_list(user)
	data["cameras"] = build_cameras_list()
	return data

/datum/nano_module/program/camera_monitor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	switch(action)
		if("switch_camera")
			return handle_switch_camera(usr, params["camera"])
		if("switch_network")
			return handle_switch_network(usr, params["network"])
		if("reset")
			reset_current()
			last_camera_turf = null
			update_active_camera_screen(usr)
			return TRUE
		if("start_tracking")
			if(!can_spy)
				return FALSE
			return handle_start_tracking(usr)
		if("refresh_map")
			cam_screen?.hide_from(usr)
			cam_screen?.display_to(usr)
			last_camera_turf = null
			update_active_camera_screen(usr)
			return FALSE

/datum/nano_module/program/camera_monitor/proc/select_default_network(mob/user)
	for(var/list/entry as anything in build_networks_list(user))
		if(entry["has_access"])
			current_network = entry["tag"]
			return

/datum/nano_module/program/camera_monitor/proc/build_networks_list(mob/user)
	var/list/all_networks = list()
	for(var/network in GLOB.using_map.station_networks)
		all_networks += list(list(
			"tag" = network,
			"has_access" = can_access_network(user, get_camera_access(network)),
		))
	return modify_networks_list(all_networks)

/datum/nano_module/program/camera_monitor/proc/build_cameras_list()
	var/list/camera_list = list()
	if(!current_network)
		return camera_list
	for(var/obj/machinery/camera/C as anything in cameranet.cameras)
		if(!(current_network in C.network))
			continue
		camera_list += list(list(
			"name" = sanitize(C.c_tag, encode = 0),
			"ref" = "\ref[C]",
			"status" = C.can_use(),
		))
	return camera_list

/datum/nano_module/program/camera_monitor/proc/build_active_camera_data(mob/user)
	if(!current_camera)
		return null
	return list(
		"name" = sanitize(current_camera.c_tag, encode = 0),
		"ref" = "\ref[current_camera]",
		"status" = is_camera_viewable(current_camera, user),
	)

/datum/nano_module/program/camera_monitor/proc/is_camera_viewable(obj/machinery/camera/C, mob/user)
	if(!C || !C.can_use())
		return FALSE
	var/atom/host_atom = nano_host()
	if(!AreConnectedZLevels(get_z(C), get_z(host_atom)) && !(get_z(C) in GLOB.using_map.admin_levels))
		return FALSE
	if(user && isAI(user))
		return TRUE
	var/datum/extension/interactive/ntos/os = get_extension(host_atom, /datum/extension/interactive/ntos)
	if(!os?.get_ntnet_status() && !C.is_helmet_cam)
		return FALSE
	return TRUE

/datum/nano_module/program/camera_monitor/proc/handle_switch_network(mob/user, network_tag)
	if(!istext(network_tag) || !length(network_tag))
		return FALSE
	var/found = FALSE
	for(var/list/entry as anything in build_networks_list(user))
		if(entry["tag"] == network_tag)
			found = TRUE
			break
	if(!found)
		return FALSE
	if(!can_access_network(user, get_camera_access(network_tag)))
		to_chat(user, "\The [nano_host()] shows an \"Network Access Denied\" error message.")
		return FALSE
	current_network = network_tag
	return TRUE

/datum/nano_module/program/camera_monitor/proc/handle_switch_camera(mob/user, camera_ref)
	if(!istext(camera_ref))
		return FALSE
	var/obj/machinery/camera/C = locate(camera_ref) in cameranet.cameras
	if(!istype(C))
		return FALSE
	if(!(current_network in C.network))
		return FALSE
	if(!AreConnectedZLevels(get_z(C), get_z(nano_host())) && !(get_z(C) in GLOB.using_map.admin_levels))
		to_chat(user, "Unable to establish a connection.")
		return FALSE
	if(isAI(user))
		switch_to_camera(user, C)
		set_current(C)
		last_camera_turf = null
		update_active_camera_screen(user)
		return TRUE
	var/datum/extension/interactive/ntos/os = get_extension(nano_host(), /datum/extension/interactive/ntos)
	if(!os?.get_ntnet_status() && !C.is_helmet_cam)
		to_chat(user, "Unable to establish a connection.")
		return FALSE
	switch_to_camera(user, C)
	last_camera_turf = null
	update_active_camera_screen(user)
	return TRUE

/datum/nano_module/program/camera_monitor/proc/handle_start_tracking(mob/user)
	var/list/targets = list()
	var/list/used_names = list()
	for(var/mob/living/M as anything in SSmobs.mob_list)
		if(M == user || M.tracking_status() != CAM_TRACKING_POSSIBLE)
			continue
		var/key = avoid_assoc_duplicate_keys(M.name, used_names)
		if(key)
			targets[key] = M
	if(!length(targets))
		to_chat(user, SPAN_WARNING("No trackable targets found."))
		return FALSE
	var/choice = tgui_input_list(user, "Select a person to track", "Track Person", sortList(targets))
	if(!choice || QDELETED(src) || (program && program.program_state != PROGRAM_STATE_ACTIVE))
		return FALSE
	var/mob/living/target = targets[choice]
	if(QDELETED(target))
		return FALSE
	var/obj/machinery/camera/found = find_camera_for_turf(get_turf(target))
	if(!found)
		to_chat(user, SPAN_WARNING("Target is not visible to any active cameras."))
		return FALSE
	if(length(found.network))
		current_network = found.network[1]
	set_current(found)
	last_camera_turf = null
	update_active_camera_screen(user)
	return TRUE

/datum/nano_module/program/camera_monitor/proc/find_camera_for_turf(turf/T)
	if(!T)
		return null
	var/atom/host_atom = nano_host()
	for(var/obj/machinery/camera/C as anything in cameranet.cameras)
		if(!C.can_use())
			continue
		if(!AreConnectedZLevels(get_z(C), get_z(host_atom)) && !(get_z(C) in GLOB.using_map.admin_levels))
			continue
		if(T in C.can_see())
			return C
	return null

/datum/nano_module/program/camera_monitor/proc/update_active_camera_screen(mob/user)
	if(!cam_screen)
		return
	if(!is_camera_viewable(current_camera, user))
		last_camera_turf = null
		cam_screen.show_camera_static()
		return
	var/turf/new_cam_turf = get_turf(current_camera)
	if(!new_cam_turf)
		last_camera_turf = null
		cam_screen.show_camera_static()
		return
	if(last_camera_turf == new_cam_turf)
		return
	last_camera_turf = new_cam_turf
	var/list/visible_things = current_camera.isXRay() ? range(current_camera.view_range, new_cam_turf) : dview(current_camera.view_range, new_cam_turf, INVISIBILITY_LIGHTING)
	var/list/visible_turfs = collect_visible_turfs(visible_things)
	if(!length(visible_turfs))
		last_camera_turf = null
		cam_screen.show_camera_static()
		return
	var/list/bounds = get_turfs_bbox(visible_turfs)
	var/offset_x = 7 - (new_cam_turf.x - bounds[1])
	var/offset_y = 7 - (new_cam_turf.y - bounds[2])
	cam_screen.show_camera(visible_turfs, offset_x, offset_y)

/datum/nano_module/program/camera_monitor/proc/collect_visible_turfs(list/visible_things)
	var/list/visible_turfs = list()
	for(var/turf/T in visible_things)
		visible_turfs += T
	return visible_turfs

/datum/nano_module/program/camera_monitor/proc/get_turfs_bbox(list/turfs)
	var/min_x = INFINITY
	var/min_y = INFINITY
	var/max_x = -INFINITY
	var/max_y = -INFINITY
	for(var/turf/T as anything in turfs)
		min_x = min(min_x, T.x)
		min_y = min(min_y, T.y)
		max_x = max(max_x, T.x)
		max_y = max(max_y, T.y)
	return list(min_x, min_y, max_x, max_y)

#undef CAM_TRACKING_POSSIBLE
