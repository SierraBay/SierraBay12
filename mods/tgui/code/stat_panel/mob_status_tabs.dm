/mob/proc/get_status_tab_items(client/C)
	var/list/items = list()
	if(C && (C.holder || isghost(src)))
		items += list(list("Location:", "([x], [y], [z]) [loc]"))
	if(C?.is_stealthed())
		items += list(list("Stealth:", "Engaged [C.holder.stealthy_ == 2 ? "(Auto)" : "(Manual)"]")) // 2 == STEALTH_AUTO
	return items

/mob/living/get_status_tab_items(client/C)
	var/list/items = ..()
	items += list(
		list("Intent:", "[a_intent]"),
		list("Move Mode:", "[move_intent?.name]"),
	)
	var/obj/item/device/gps/G = locate() in src
	if(istype(G))
		items += list(list("Coordinates:", "[G.fetch_coordinates()]"))
	var/obj/item/clothing/under/U = locate() in src
	if(istype(U))
		var/obj/item/clothing/accessory/wristwatch/W = locate() in U.accessories
		if(istype(W))
			items += list(
				list("Local Time:", "[stationtime2text()]"),
				list("Local Date:", "[stationdate2text()]"),
			)
	return items

/mob/living/silicon/get_status_tab_items(client/C)
	var/list/items = ..()
	if(!stat)
		items += list(list("System Integrity:", "[round((health / maxHealth) * 100)]%"))
	else
		items += list(list("System Integrity:", "Systems nonfunctional"))
	return items

/mob/living/silicon/robot/get_status_tab_items(client/C)
	var/list/items = ..()
	if(cell)
		items += list(
			list("Charge Left:", "[round(cell.percent())]%"),
			list("Cell Rating:", "[round(cell.maxcharge)]"),
			list("Power Cell Load:", "[round(used_power_this_tick)]W"),
		)
	else
		items += list(list("Power:", "No Cell Inserted!"))
	var/obj/item/tank/jetpack/current_jetpack = installed_jetpack()
	if(current_jetpack)
		items += list(
			list("Internal Atmosphere Info:", current_jetpack.name),
			list("Tank Pressure:", "[current_jetpack.air_contents.return_pressure()]"),
		)
	items += list(list("Lights:", "[lights_on ? "ON" : "OFF"]"))
	if(module)
		for(var/datum/matter_synth/ms in module.synths)
			items += list(list("[ms.name]:", "[ms.energy]/[ms.max_energy_multiplied]"))
	items += list(
		list("Local Time:", "[stationtime2text()]"),
		list("Local Date:", "[stationdate2text()]"),
	)
	return items

/mob/living/silicon/pai/get_status_tab_items(client/C)
	var/list/items = ..()
	if(silence_time)
		var/timeleft = round((silence_time - world.timeofday) / 10, 1)
		items += list(list("Comms Reboot:", "-[(timeleft / 60) % 60]:[pad_left(num2text(timeleft % 60), 2, "0")]"))
	return items

/mob/living/simple_animal/get_status_tab_items(client/C)
	var/list/items = ..()
	if(show_stat_health)
		items += list(list("Health:", "[round((health / maxHealth) * 100)]%"))
	if(projectiletype && needs_reload)
		items += list(list("Ammo:", "[max(0, reload_max - reload_count)]/[reload_max]"))
	if(!isnull(special_attack_min_range))
		if(!isnull(special_attack_charges) && special_attack_charges <= 0)
			items += list(list("Special:", "depleted"))
		else if(!isnull(special_attack_cooldown) && last_special_attack && (last_special_attack + special_attack_cooldown > world.time))
			items += list(list("Special:", "[max(1, round((last_special_attack + special_attack_cooldown - world.time) / 10))]s"))
		else
			items += list(list("Special:", "ready (Middle-click)"))
	return items

/mob/living/simple_animal/borer/get_status_tab_items(client/C)
	var/list/items = ..()
	items += list(list("Chemicals:", "[chemicals]"))
	return items

/mob/living/carbon/slime/get_status_tab_items(client/C)
	var/list/items = ..()
	items += list(
		list("Health:", "[round((health / maxHealth) * 100)]%"),
		list("Nutrition:", "[nutrition]/[get_max_nutrition()]"),
		list("Power Level:", "[powerlevel]"),
	)
	if(amount_grown >= 10)
		items += list(list("Status:", is_adult ? "You can reproduce!" : "You can evolve!"))
	return items

/mob/observer/ghost/get_status_tab_items(client/C)
	var/list/items = ..()
	items += list(
		list("Local Time:", "[stationtime2text()]"),
		list("Local Date:", "[stationdate2text()]"),
	)
	return items

/mob/proc/get_stat_panel_custom_tabs(client/C)
	var/list/tabs = list()
	// Preferences tab
	var/list/prefs_list = client_preference_stats_for_usr(src)
	if(length(prefs_list))
		var/list/pref_rows = list()
		for(var/pref_desc in prefs_list)
			var/stat_client_preference/scp = prefs_list[pref_desc]
			pref_rows += list(list(scp.client_preference.description, scp.name, scp))
		tabs["Preferences"] = pref_rows
	// Hardsuit Modules tab
	if(istype(back, /obj/item/rig))
		var/obj/item/rig/R = back
		if(!R.canremove && length(R.installed_modules))
			var/list/rig_rows = list(
				list("Suit Charge:", R.cell ? "[R.cell.charge]/[R.cell.maxcharge]" : "ERROR"),
				list("Tank Pressure:", R.air_supply ? (R.air_supply.air_contents ? "[round(R.air_supply.air_contents.return_pressure())] kPa" : "0 kPa") : "NOT FOUND"),
			)
			for(var/obj/item/rig_module/module in R.installed_modules)
				for(var/stat_rig_module/SRM in module.stat_modules)
					if(SRM.CanUse())
						rig_rows += list(list(SRM.module.interface_name, SRM.name, SRM))
			tabs["Hardsuit Modules"] = rig_rows
	// Spell panels
	if(ability_master && ability_master.spell_objects)
		for(var/obj/screen/ability/spell/screen in ability_master.spell_objects)
			var/spell/S = screen.spell
			if(!S?.connected_button || !S.panel)
				continue
			var/status_str = ""
			switch(S.charge_type)
				if(Sp_RECHARGE)
					status_str = "[S.charge_counter / 10.0]/[S.charge_max / 10]"
				if(Sp_CHARGES)
					status_str = "[S.charge_counter]/[S.charge_max]"
				if(Sp_HOLDVAR)
					status_str = "[S.holder_var_type] [S.holder_var_amount]"
			if(!tabs[S.panel])
				tabs[S.panel] = list()
			tabs[S.panel] += list(list(S.connected_button.name, status_str, S.connected_button))
	return tabs

/mob/new_player/get_stat_panel_custom_tabs(client/C)
	var/list/tabs = ..()
	var/list/lobby_rows = list()
	if(check_rights(R_INVESTIGATE, FALSE, src))
		lobby_rows += list(list("Game Mode:", "[SSticker.mode ? SSticker.mode.name : SSticker.master_mode] ([SSticker.master_mode])"))
	else
		lobby_rows += list(list("Game Mode:", PUBLIC_GAME_MODE))
	var/extra_antags = list2params(additional_antag_types)
	lobby_rows += list(
		list("Added Antagonists:", extra_antags ? extra_antags : "None"),
		list("Initial Continue Vote:", "[config.vote_autotransfer_initial] minutes"),
		list("Additional Vote Every:", "[config.vote_autotransfer_interval] minutes"),
	)
	if(GAME_STATE <= RUNLEVEL_LOBBY)
		lobby_rows += list(list("Time To Start:", "[round(SSticker.pregame_timeleft / 10)][SSticker.round_progressing ? "" : " (DELAYED)"]"))
		var/list/player_rows = list()
		var/total_players = 0
		var/total_ready = 0
		for(var/mob/new_player/player in GLOB.player_list)
			var/stealthed = player.is_stealthed()
			var/highjob = ""
			if(player.client)
				var/show_ready = player.client.get_preference_value(/datum/client_preference/show_ready) == GLOB.PREF_SHOW
				var/datum/preferences/prefs = player.client.prefs
				if(prefs.use_slot_priority_list && length(prefs.slot_priority_list))
					var/datum/preferences_slot/slot = prefs.slot_priority_list[1]
					if(slot.job_high)
						highjob = " as [slot.job_high]"
				else if(prefs.job_high)
					highjob = " as [prefs.job_high]"
				if(!stealthed)
					var/can_see_hidden = check_rights(R_INVESTIGATE, FALSE, src)
					var/datum/game_mode/mode = SSticker.pick_mode(SSticker.master_mode)
					var/list/readied_antag_roles = list()
					if(mode && can_see_hidden)
						for(var/role in prefs.be_special_role)
							if(role in mode.antag_tags)
								readied_antag_roles += role
					var/antag_role_text = length(readied_antag_roles) ? "Readied for ([english_list(readied_antag_roles)])" : ""
					var/status_txt = (player.ready && (show_ready || can_see_hidden)) ? "(Playing[highjob]) [(can_see_hidden && !show_ready) ? "(Hidden)" : ""] [antag_role_text]" : ""
					player_rows += list(list("[player.key]", status_txt))
					total_players++
			if(player.ready && !stealthed)
				total_ready++
		lobby_rows += list(list("Players: [total_players]", "Players Ready: [total_ready]"))
		lobby_rows += player_rows
	else
		lobby_rows += list(list("Next Continue Vote:", "[SSroundend.vote_cache] minutes"))
	tabs["Lobby"] = lobby_rows
	return tabs

/mob/living/silicon/get_stat_panel_custom_tabs(client/C)
	var/list/tabs = ..()
	if(length(silicon_subsystems))
		var/list/sub_rows = list()
		for(var/subsystem_type in silicon_subsystems)
			var/stat_silicon_subsystem/SSS = silicon_subsystems[subsystem_type]
			sub_rows += list(list(SSS.name, "Open", SSS))
		tabs["Subsystems"] = sub_rows
	return tabs

/mob/proc/set_listed_turf(turf/new_turf)
	listed_turf = new_turf
	if(!client?.stat_panel)
		return
	if(listed_turf)
		client.stat_panel.send_message("create_listedturf", listed_turf.name)
		client.stat_panel_turf_min = 0
		client.stat_panel_turf_max = 30
		SSstatpanels.set_turf_examine_tab(client, src)
	else
		client.stat_panel.send_message("remove_listedturf")
		client.stat_panel_turf_atoms = null
		client.stat_panel_turf_counts = null
