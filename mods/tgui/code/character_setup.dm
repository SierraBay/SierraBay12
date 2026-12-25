/// Core TGUI Character Setup window lifecycle and state management.
/datum/preferences
	var/tgui_preview_map_name = null
	var/tgui_preview_is_tall = FALSE
	var/tgui_preview_bg_color = "#000000"
	var/tgui_initial_modal = null
	var/tgui_modal_nonce = 0
	var/tgui_loadout_category = "General"
	var/tgui_loadout_hide_unavailable = FALSE
	var/tgui_loadout_hide_donate = FALSE
	var/tgui_selected_gear_name = null
	var/list/tgui_selected_gear_tweaks = list()
	var/tgui_selected_aug_region = null
	var/tgui_skill_job_title = null
	var/datum/tgui_skill_info/tgui_skill_info_ui = null
	var/tgui_active_picker = null
	var/tgui_picker_extra = null
	var/tgui_persist_help = FALSE
	var/tgui_med_help = FALSE
	var/tgui_show_persist_med_record = FALSE

GLOBAL_TYPED_NEW(tgui_character_setup_state, /datum/tgui_state/character_setup)

/datum/tgui_state/character_setup/can_use_topic(datum/src_object, mob/user)
	if(!istype(user) || !user.client)
		return STATUS_CLOSE
	var/datum/preferences/prefs = src_object
	if(!istype(prefs))
		return STATUS_CLOSE
	if(user.client.prefs == prefs || check_rights(R_ADMIN, 0, user))
		return STATUS_INTERACTIVE
	return STATUS_CLOSE

/datum/preferences/proc/tgui_get_setup_item(item_type)
	if(!player_setup)
		return null
	for(var/datum/category_group/player_setup_category/group as anything in player_setup.categories)
		for(var/datum/category_item/player_setup_item/item as anything in group.items)
			if(istype(item, item_type))
				return item
	return null

/datum/preferences/proc/tgui_category_id(datum/category_group/player_setup_category/group)
	if(!istype(group))
		return "physical"
	return lowertext(group.name)

/datum/preferences/open_setup_window(mob/user)
	if(!SScharacter_setup.initialized || !istype(user) || !user.client)
		return
	tgui_ensure_preview_map()
	tgui_interact(user)

/datum/preferences/update_setup_window(mob/user)
	if(!SScharacter_setup.initialized)
		return
	SStgui.update_uis(src)

/datum/preferences/open_load_dialog(mob/user, details)
	if(!SScharacter_setup.initialized || !istype(user) || !user.client)
		return
	tgui_initial_modal = "load_slot"
	tgui_modal_nonce++
	tgui_ensure_preview_map()
	tgui_interact(user)

/datum/preferences/open_prefs_ordering_panel(mob/user)
	if(!SScharacter_setup.initialized || !istype(user) || !user.client)
		return
	tgui_initial_modal = "slot_priority"
	tgui_modal_nonce++
	tgui_ensure_preview_map()
	tgui_interact(user)

/datum/preferences/tgui_state(mob/user)
	return GLOB.tgui_character_setup_state

/datum/preferences/tgui_host(mob/user)
	return src

/datum/preferences/tgui_interact(mob/user, datum/tgui/ui)
	if(!SScharacter_setup.initialized || !user?.client)
		return
	tgui_ensure_preview_map()
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		user.client.clear_tgui_character_previews()
		ui = new(user, src, "CharacterSetup", "Character Setup")
		ui.set_autoupdate(FALSE)
		ui.open()

/datum/preferences/tgui_close(mob/user)
	if(user?.client)
		user.client.clear_tgui_character_previews()
	else if(client)
		client.clear_tgui_character_previews()
	preview_icon = null
	tgui_active_picker = null
	tgui_picker_extra = null
	tgui_initial_modal = null
	if(tgui_skill_info_ui)
		SStgui.close_uis(tgui_skill_info_ui)
		QDEL_NULL(tgui_skill_info_ui)
	return ..()

/datum/preferences/tgui_static_data(mob/user)
	var/list/data = list()
	data["mapRef"] = tgui_ensure_preview_map()
	data["tabs"] = tgui_build_tabs_static()
	data["maxSlots"] = config.character_slots
	data["maxQueued"] = config.maximum_queued_characters
	data["maxLoadoutSlots"] = config.loadout_slots
	data["maxGearCost"] = config.max_gear_cost < INFINITY ? config.max_gear_cost : null
	data["starmapInfo"] = tgui_build_starmap_info()
	data["hasDonLoadout"] = FALSE
	#ifdef MODPACK_DON_LOADOUT
	data["hasDonLoadout"] = TRUE
	#endif
	return data

/datum/preferences/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/active_tab = tgui_category_id(player_setup?.selected_category)
	data["activeTab"] = active_tab
	data["isGuest"] = !!is_guest
	data["loadFailed"] = load_failed ? "[load_failed]" : null
	var/bg_color = get_preview_bgcolor()
	tgui_preview_bg_color = bg_color
	data["preview"] = list(
		"bgState" = bgstate,
		"bgColor" = bg_color,
		"isTall" = !!tgui_preview_is_tall,
		"showJob" = !!preview_job,
		"showGear" = !!preview_gear,
	)
	data["initialModal"] = tgui_initial_modal
	data["modalNonce"] = tgui_modal_nonce
	data["slots"] = tgui_build_slots_data()
	data["persistLocked"] = !!character_persist_is_locked()
	data["persistMedLocked"] = !!character_persist_med_locked()
	data["skillModal"] = tgui_skill_job_title ? tgui_build_skill_modal_data(tgui_skill_job_title) : null
	data["picker"] = tgui_active_picker ? tgui_build_picker_data(user, tgui_active_picker, tgui_picker_extra) : null

	switch(active_tab)
		if("physical")
			data["physical"] = tgui_build_physical_data(user)
		if("background")
			data["background"] = tgui_build_background_data(user)
			data["starmap"] = tgui_build_starmap_dynamic()
		if("occupation")
			data["occupation"] = tgui_build_occupation_data(user)
		if("roles")
			data["roles"] = tgui_build_roles_data(user)
		if("cybernetics")
			data["cybernetics"] = tgui_build_cybernetics_data(user)
		if("loadout")
			data["loadout"] = tgui_build_loadout_data(user)
		if("global")
			data["global"] = tgui_build_global_data(user)
		if("laws")
			data["laws"] = tgui_build_laws_data()
		if("controls")
			data["controls"] = tgui_build_controls_data()
		if("psionics")
			data["psionics"] = tgui_build_psionics_data(user)
	return data

/datum/preferences/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui?.user || usr
	if(!istype(user) || !user.client)
		return FALSE
	return tgui_handle_act(action, params, user, ui)
