SUBSYSTEM_DEF(statpanels)
	name = "Stat Panels"
	wait = 4
	init_order = SS_INIT_STATPANELS
	priority = SS_PRIORITY_STATPANELS
	flags = SS_NO_INIT
	runlevels = RUNLEVELS_DEFAULT | RUNLEVEL_LOBBY

	var/list/currentrun = list()
	/// Stuff shown to everyone.
	var/list/global_data
	/// Stuff shown to admins in MC tab.
	var/list/mc_data

	/// How many subsystem fires between most tab updates.
	var/default_wait = 10
	/// How many subsystem fires between updates of the status tab.
	var/status_wait = 6
	/// How many subsystem fires between updates of the MC tab.
	var/mc_wait = 5
	/// How many full runs this subsystem has completed.
	var/num_fires = 0

	/// Cached base64 PNG data URIs keyed by appearance signature for listed_turf icons.
	var/list/icon_cache = list()

/datum/controller/subsystem/statpanels/UpdateStat(time)
	if(PreventUpdateStat(time))
		return ..()
	..("C:[length(GLOB.clients)]")

/datum/controller/subsystem/statpanels/fire(resumed = FALSE)
	if(!resumed)
		num_fires++
		global_data = build_global_data()
		src.currentrun = GLOB.clients.Copy()
		mc_data = null

	var/list/currentrun = src.currentrun
	while(length(currentrun))
		var/client/target = currentrun[length(currentrun)]
		LIST_DEC(currentrun)

		if(!target?.stat_panel?.is_ready())
			continue

		if(target.stat_tab == "Status" && num_fires % status_wait == 0)
			set_status_tab(target)

		if(!target.holder)
			if("MC" in target.panel_tabs)
				target.stat_panel.send_message("remove_mc_tab", TRUE)
		else if(target.mob && check_rights(R_DEBUG, FALSE, target.mob))
			if(!("MC" in target.panel_tabs))
				target.stat_panel.send_message("add_mc_tab", TGUI_REF(target.holder))
			if(target.stat_tab == "MC" && num_fires % mc_wait == 0)
				set_MC_tab(target)

		if(target.mob)
			var/mob/target_mob = target.mob
			var/turf/listed_turf = target_mob.listed_turf
			if(listed_turf && num_fires % default_wait == 0)
				if(!target_mob.TurfAdjacent(listed_turf))
					target_mob.set_listed_turf(null)
				else if(target.stat_tab == listed_turf.name || !(listed_turf.name in target.panel_tabs))
					set_turf_examine_tab(target, target_mob)

			if(num_fires % default_wait == 0)
				sync_custom_tabs(target)

		if(MC_TICK_CHECK)
			return

/datum/controller/subsystem/statpanels/proc/build_global_data()
	var/list/data = list(
		list("Map:", GLOB.using_map?.full_name ? GLOB.using_map.full_name : "Loading..."),
		list("Round ID:", game_id ? "[game_id]" : "NULL"),
		list("Server Time:", "[time2text(world.timeofday, "YYYY-MM-DD hh:mm:ss")]"),
		list("Station Time:", "[stationtime2text()]"),
		list("Station Date:", "[stationdate2text()]"),
		list("Players Connected:", "[length(GLOB.clients)]"),
	)
	if(GAME_STATE >= RUNLEVEL_LOBBY)
		data += list(list("Round Duration:", "[roundduration2text()]"))
	if(evacuation_controller)
		var/eta_status = evacuation_controller.get_status_panel_eta()
		if(eta_status)
			data += list(list("Shuttle:", "[eta_status]"))
	return data

/datum/controller/subsystem/statpanels/proc/set_status_tab(client/target)
	if(!global_data)
		global_data = build_global_data()
	target.stat_panel.send_message("update_stat", list(
		"global_data" = global_data,
		"mob_specific_data" = target.mob ? target.mob.get_status_tab_items(target) : list(),
	))

/datum/controller/subsystem/statpanels/proc/set_MC_tab(client/target)
	var/turf/eye_turf = get_turf(target.eye)
	var/coord_entry = eye_turf ? "([eye_turf.x], [eye_turf.y], [eye_turf.z])" : "Unknown"
	if(!mc_data)
		generate_mc_data()
	target.stat_panel.send_message("update_mc", list(
		"mc_data" = mc_data,
		"coord_entry" = coord_entry,
	))

/datum/controller/subsystem/statpanels/proc/generate_mc_data()
	var/time = uptime()
	if(Master)
		Master.UpdateStat(time)
	if(Failsafe)
		Failsafe.UpdateStat(time)
	mc_data = list(
		list("CPU:", "[round(world.cpu, 0.1)]%"),
		list("Map CPU:", "[round(world.map_cpu, 0.1)]%"),
		list("Instances:", "[num2text(length(world.contents), 10)]"),
		list("World Time:", "[world.time]"),
		list("Server Time:", "[time_stamp()]"),
		list("Config", "Edit", TGUI_REF(config)),
		list("Managed Globals", "Edit", TGUI_REF(GLOB)),
		list("Real Globals", "Edit", TGUI_REF(GLOB.debug_real_globals)),
		list("Master Controller:", Master ? (Master.__stat?.name || "Active") : "ERROR", Master ? TGUI_REF(Master) : null),
		list("Failsafe Controller:", Failsafe ? (Failsafe.__stat?.name || "Active") : (Master?.initializing ? "Waiting for MC" : "ERROR"), Failsafe ? TGUI_REF(Failsafe) : null),
		list("", ""),
	)
	if(!Master)
		return
	for(var/datum/controller/subsystem/sub_system as anything in Master.subsystems)
		sub_system.UpdateStat(time)
		mc_data += list(list("[sub_system.name]", sub_system.__stat?.name || "", TGUI_REF(sub_system)))

/datum/controller/subsystem/statpanels/proc/set_turf_examine_tab(client/target, mob/target_mob)
	var/turf/T = target_mob.listed_turf
	if(!T)
		return
	var/list/atoms_to_display = list(T)
	var/list/alike_counts = list()
	var/list/first_of_alike = list()
	for(var/atom/movable/turf_content as anything in T)
		if(turf_content.mouse_opacity == MOUSE_OPACITY_UNCLICKABLE)
			continue
		if(turf_content.invisibility > target_mob.see_invisible)
			continue
		if(is_type_in_list(turf_content, target_mob.shouldnt_see))
			continue
		if(ismob(turf_content))
			atoms_to_display += turf_content
			continue
		var/alike = "[turf_content.name]|[turf_content.icon]|[turf_content.icon_state]|[turf_content.dir]"
		for(var/image/overlay as anything in turf_content.overlays)
			alike += "|[overlay.icon]|[overlay.icon_state]"
		var/atom/movable/first = first_of_alike[alike]
		if(first)
			alike_counts[first]++
			continue
		first_of_alike[alike] = turf_content
		alike_counts[turf_content] = 1
		atoms_to_display += turf_content

	target.stat_panel_turf_atoms = atoms_to_display
	target.stat_panel_turf_counts = alike_counts
	refresh_client_obj_view(target, target.stat_panel_turf_min, target.stat_panel_turf_max)

/datum/controller/subsystem/statpanels/proc/refresh_client_obj_view(client/target, min_index = 0, max_index = 30)
	if(!target?.mob?.listed_turf)
		return
	var/list/atoms_to_show = target.stat_panel_turf_atoms
	var/list/alike_counts = target.stat_panel_turf_counts
	if(!islist(atoms_to_show))
		return
	var/list/turf_items = list()
	var/i = 0
	var/client_uid = TGUI_REF(target)
	for(var/atom/turf_item as anything in atoms_to_show)
		i++
		if(i <= min_index || i > max_index)
			continue
		var/atom_ref = TGUI_REF(turf_item)
		target.stat_panel_atoms[atom_ref] = turf_item
		var/how_many = alike_counts?[turf_item] || 1
		var/img_data = get_atom_data_uri(turf_item)
		turf_items["[i]"] = list("[turf_item.name]", atom_ref, img_data, "", client_uid, how_many)
	turf_items["total"] = i
	target.stat_panel_turf_min = min_index
	target.stat_panel_turf_max = max_index
	target.stat_panel.send_message("update_listedturf", turf_items)

/datum/controller/subsystem/statpanels/proc/get_atom_data_uri(atom/A)
	if(!A || !A.icon)
		return ""
	var/key = "[istype(A.icon, /icon) ? "\ref[A.icon]" : A.icon]:[A.icon_state]:[A.dir]:[length(A.overlays)]"
	if(ismob(A))
		key = "mob:[TGUI_REF(A)]:[A.icon_state]:[A.dir]:[length(A.overlays)]"
	var/cached = icon_cache[key]
	if(cached)
		return cached
	var/icon/I
	if(ismob(A) || length(A.overlays) > 2)
		I = getFlatIcon(A)
	else
		I = icon(A.icon, A.icon_state, A.dir, 1)
	if(!isicon(I))
		return ""
	var/encoded = icon2base64(I)
	if(!encoded)
		return ""
	var/uri = "data:image/png;base64,[encoded]"
	if(length(icon_cache) > 2000)
		icon_cache.Cut()
	icon_cache[key] = uri
	return uri

/datum/controller/subsystem/statpanels/proc/sync_custom_tabs(client/target)
	var/mob/M = target.mob
	if(!M)
		return
	var/list/tabs = M.get_stat_panel_custom_tabs(target)
	if(!islist(tabs))
		tabs = list()
	// Remove tabs that are no longer present
	for(var/old_tab in target.stat_panel_custom_tabs.Copy())
		if(!(old_tab in tabs))
			target.stat_panel_custom_tabs -= old_tab
			target.stat_panel.send_message("remove_custom_tab", old_tab)
	// Update tabs that are new or currently active
	for(var/tab_name in tabs)
		var/is_new = !(tab_name in target.stat_panel_custom_tabs)
		if(is_new || target.stat_tab == tab_name)
			send_custom_tab(target, tab_name, tabs[tab_name])

/datum/controller/subsystem/statpanels/proc/send_custom_tab(client/target, tab_name, list/raw_rows)
	var/list/serialized = list()
	for(var/list/row as anything in raw_rows)
		var/label = "[row[1]]"
		var/value = length(row) >= 2 && !isnull(row[2]) ? "[row[2]]" : ""
		var/clickable_ref = null
		if(length(row) >= 3 && istype(row[3], /atom))
			var/atom/A = row[3]
			clickable_ref = TGUI_REF(A)
			target.stat_panel_atoms[clickable_ref] = A
		serialized += list(list(label, value, clickable_ref))
	target.stat_panel_custom_tabs[tab_name] = TRUE
	target.stat_panel.send_message("update_custom_tab", list(
		"tab" = tab_name,
		"items" = serialized,
	))

/datum/controller/subsystem/statpanels/proc/immediate_send_stat_data(client/target)
	if(!target?.stat_panel?.is_ready())
		return FALSE
	if(target.stat_tab == "Status")
		set_status_tab(target)
		return TRUE
	var/mob/target_mob = target.mob
	if(target_mob?.listed_turf)
		if(!target_mob.TurfAdjacent(target_mob.listed_turf))
			target_mob.set_listed_turf(null)
		else if(target.stat_tab == target_mob.listed_turf.name || !(target_mob.listed_turf.name in target.panel_tabs))
			set_turf_examine_tab(target, target_mob)
			return TRUE
	if(target_mob)
		var/list/tabs = target_mob.get_stat_panel_custom_tabs(target)
		if(islist(tabs) && (target.stat_tab in tabs))
			send_custom_tab(target, target.stat_tab, tabs[target.stat_tab])
			return TRUE
	if(target.holder && target.stat_tab == "MC" && check_rights(R_DEBUG, FALSE, target_mob))
		set_MC_tab(target)
		return TRUE
	return FALSE
