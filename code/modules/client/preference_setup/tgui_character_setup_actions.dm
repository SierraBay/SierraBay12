/// Action handlers for the TGUI CharacterSetup interface.
#define TGUI_JOB_LEVEL_NEVER  4
#define TGUI_JOB_LEVEL_LOW    3
#define TGUI_JOB_LEVEL_MEDIUM 2
#define TGUI_JOB_LEVEL_HIGH   1

/datum/preferences/proc/tgui_handle_act(action, list/params, mob/user, datum/tgui/ui)
	if(!islist(params))
		params = list()

	switch(action)
		if("refresh_preview")
			tgui_update_preview_map(force_rebind = TRUE)
			return TRUE
		if("clear_initial_modal")
			tgui_initial_modal = null
			return FALSE
		if("switch_tab")
			return tgui_act_switch_tab(params["tab"])
		if("open_picker")
			tgui_active_picker = istext(params["key"]) ? params["key"] : null
			tgui_picker_extra = params["extra"]
			return TRUE
		if("close_picker")
			tgui_active_picker = null
			tgui_picker_extra = null
			return TRUE
		if("close_skills")
			tgui_skill_job_title = null
			if(tgui_skill_info_ui)
				SStgui.close_uis(tgui_skill_info_ui)
			return TRUE

	if(tgui_act_slots(action, params, user))
		return TRUE
	if(tgui_act_physical(action, params, user))
		return TRUE
	if(tgui_act_background(action, params, user))
		return TRUE
	if(tgui_act_occupation(action, params, user, ui))
		return TRUE
	if(tgui_act_roles(action, params, user))
		return TRUE
	if(tgui_act_cybernetics(action, params, user))
		return TRUE
	if(tgui_act_loadout(action, params, user))
		return TRUE
	if(tgui_act_global(action, params, user))
		return TRUE
	if(tgui_act_laws(action, params, user))
		return TRUE
	if(tgui_act_controls(action, params, user))
		return TRUE
	if(tgui_act_psionics(action, params, user))
		return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_switch_tab(tab_id)
	if(!istext(tab_id) || !player_setup)
		return FALSE
	for(var/datum/category_group/player_setup_category/group as anything in player_setup.categories)
		if(tgui_category_id(group) == tab_id)
			player_setup.selected_category = group
			tgui_active_picker = null
			tgui_picker_extra = null
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_slots(action, list/params, mob/user)
	switch(action)
		if("save_slot")
			save_preferences()
			save_character()
			if(istype(client?.mob, /mob/new_player))
				var/mob/new_player/np = client.mob
				np.new_player_panel()
			to_chat(user, SPAN_NOTICE("Character slot [default_slot] saved."))
			return TRUE
		if("reload_slot")
			load_preferences()
			load_character()
			sanitize_preferences()
			tgui_update_preview_map()
			return TRUE
		if("change_slot")
			var/slot_num = round(text2num(params["slot"]))
			if(isnum(slot_num) && slot_num >= 1 && slot_num <= config.character_slots)
				load_character(slot_num)
				sanitize_preferences()
				tgui_update_preview_map()
				return TRUE
			return FALSE
		if("reset_slot")
			var/confirm_name = tgui_input_text(user, "This will permanently reset the current slot.\nEnter the character's full name ([real_name]) to confirm:", "Reset Character Slot", "", max(MAX_NAME_LEN, length_char(real_name)), FALSE, FALSE)
			if(isnull(confirm_name))
				return FALSE
			if(confirm_name != real_name)
				to_chat(user, SPAN_WARNING("Character name did not match. Reset cancelled."))
				return FALSE
			load_character(SAVE_RESET)
			sanitize_preferences()
			tgui_update_preview_map()
			return TRUE
		if("add_priority_slot")
			var/slot_num = round(text2num(params["slot"]))
			if(!isnum(slot_num) || slot_num < 1 || slot_num > config.character_slots)
				return FALSE
			if(length(slot_priority_list) >= config.maximum_queued_characters)
				return FALSE
			for(var/datum/preferences_slot/existing as anything in slot_priority_list)
				if(existing.slot == slot_num)
					return FALSE
			var/datum/preferences_slot/new_slot = new()
			new_slot.slot = slot_num
			load_slot(new_slot)
			slot_priority_list.Add(new_slot)
			save_preferences()
			return TRUE
		if("remove_priority_slot")
			var/slot_num = round(text2num(params["slot"]))
			if(length(slot_priority_list) <= 1)
				return FALSE
			for(var/datum/preferences_slot/slot as anything in slot_priority_list.Copy())
				if(slot.slot == slot_num)
					slot_priority_list.Remove(slot)
			save_preferences()
			return TRUE
		if("move_priority_slot")
			var/pos = round(text2num(params["pos"]))
			var/dir_delta = round(text2num(params["delta"]))
			var/target = pos + dir_delta
			if(pos >= 1 && pos <= length(slot_priority_list) && target >= 1 && target <= length(slot_priority_list))
				slot_priority_list.Swap(pos, target)
				save_preferences()
				return TRUE
			return FALSE
	return FALSE

/datum/preferences/proc/tgui_body_locked_guard(mob/user)
	if(character_persist_is_locked())
		to_chat(user, SPAN_WARNING("Appearance is locked by saved persistence state. Disable persistence to reset it."))
		return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_physical(action, list/params, mob/user)
	var/datum/category_item/player_setup_item/physical/body/body_item = tgui_get_setup_item(/datum/category_item/player_setup_item/physical/body)
	var/singleton/species/mob_species = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]

	switch(action)
		if("set_name")
			var/raw_name = tgui_input_text(user, "Choose your character's name (2-[MAX_NAME_LEN] characters: A-Z, a-z, -, ', .):", "Character Name", real_name, MAX_NAME_LEN, FALSE, FALSE)
			if(isnull(raw_name))
				return FALSE
			var/singleton/cultural_info/check = SSculture.get_culture(cultural_info[TAG_CULTURE])
			var/new_name = check ? check.sanitize_name(raw_name, species) : sanitizeName(raw_name)
			if(!new_name)
				to_chat(user, SPAN_WARNING("Invalid name. Must be 2-[MAX_NAME_LEN] characters (A-Z, a-z, -, ', .)."))
				return FALSE
			real_name = new_name
			return TRUE
		if("random_name")
			real_name = random_name(gender, species)
			return TRUE
		if("random_body")
			if(tgui_body_locked_guard(user))
				return FALSE
			randomize_appearance_and_body_for()
			tgui_update_preview_map()
			return TRUE
		if("set_species")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/choice = params["species"]
			var/singleton/species/target = GLOB.species_by_name[choice]
			if(!target || !(choice in GLOB.playable_species))
				return FALSE
			if(!GLOB.skip_allow_lists && !check_rights(R_ADMIN, 0, user) && config.usealienwhitelist)
				if(!(target.spawn_flags & SPECIES_CAN_JOIN))
					return FALSE
				if((target.spawn_flags & SPECIES_IS_WHITELISTED) && !is_alien_whitelisted(user, target))
					return FALSE
			if(choice != species)
				species = choice
				if(!(gender in target.genders))
					gender = target.genders[1]
				if(!(pronouns in target.pronouns))
					pronouns = target.pronouns[1]
				if(body_item)
					body_item.ResetAllHair()
					body_item.reset_limbs()
					body_item.prune_occupation_prefs()
					body_item.sanitize_organs()
				head_hair_color = "#000000"
				skin_tone = 0
				age = clamp(age, target.min_age, target.max_age)
				body_markings.Cut()
				picked_traits.Cut()
				mod_traits.Cut()
				skills_allocated = sanitize_skills(skills_allocated)
				cultural_info = target.default_cultural_info.Copy()
				if(!(target.appearance_flags & SPECIES_APPEARANCE_HAS_UNDERWEAR))
					all_underwear.Cut()
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_gender")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/val = params["value"]
			if(!(val in mob_species.genders))
				return FALSE
			gender = val
			if(body_item && !(facial_hair_style in mob_species.get_facial_hair_styles(gender)))
				body_item.ResetFacialHair()
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_pronouns")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/val = params["value"]
			if(!(val in mob_species.pronouns))
				return FALSE
			pronouns = val
			tgui_active_picker = null
			return TRUE
		if("set_age")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/new_age = tgui_input_number(user, "Choose your character's age:\n([mob_species.min_age]-[mob_species.max_age])", "Character Age", clamp(age, mob_species.min_age, mob_species.max_age), mob_species.max_age, mob_species.min_age)
			if(isnull(new_age))
				return FALSE
			age = clamp(round(new_age), mob_species.min_age, mob_species.max_age)
			for(var/datum/preferences_slot/slot as anything in slot_priority_list)
				if(slot.slot == default_slot)
					slot.age = age
			skills_allocated = sanitize_skills(skills_allocated)
			return TRUE
		if("set_blood_type")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/val = params["value"]
			if(!(val in valid_bloodtypes))
				return FALSE
			b_type = val
			tgui_active_picker = null
			return TRUE
		if("toggle_glasses")
			if(tgui_body_locked_guard(user))
				return FALSE
			disabilities ^= NEARSIGHTED
			tgui_update_preview_map()
			return TRUE
		if("set_descriptor")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/desc_id = params["id"]
			var/val = round(text2num(params["value"]))
			var/datum/mob_descriptor/desc = mob_species.descriptors?[desc_id]
			if(!desc || !isnum(val))
				return FALSE
			val = clamp(val, 1, length(desc.standalone_value_descriptors))
			body_descriptors[desc_id] = val
			if(desc_id == "height" && val <= length(GLOB.heights_list))
				height = GLOB.heights_list[val]
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_eye_color")
			if(tgui_body_locked_guard(user) || !(mob_species.appearance_flags & SPECIES_APPEARANCE_HAS_EYE_COLOR))
				return FALSE
			var/raw = input(user, "Choose your character's eye color:", "Eye Color", eye_color) as color|null
			if(!raw)
				return FALSE
			eye_color = sanitize_hexcolor(raw, eye_color)
			tgui_update_preview_map()
			return TRUE
		if("set_hair_color")
			if(tgui_body_locked_guard(user) || !(mob_species.appearance_flags & SPECIES_APPEARANCE_HAS_HAIR_COLOR))
				return FALSE
			var/raw = input(user, "Choose your character's hair color:", "Hair Color", head_hair_color) as color|null
			if(!raw)
				return FALSE
			head_hair_color = sanitize_hexcolor(raw, head_hair_color)
			tgui_update_preview_map()
			return TRUE
		if("set_hair_style")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/list/valid = mob_species.get_hair_styles()
			var/new_style = tgui_step_or_pick_style(valid, head_hair_style, params)
			if(!new_style)
				return FALSE
			head_hair_style = new_style
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_facial_color")
			if(tgui_body_locked_guard(user) || !(mob_species.appearance_flags & SPECIES_APPEARANCE_HAS_HAIR_COLOR))
				return FALSE
			var/raw = input(user, "Choose your character's facial hair color:", "Facial Hair Color", facial_hair_color) as color|null
			if(!raw)
				return FALSE
			facial_hair_color = sanitize_hexcolor(raw, facial_hair_color)
			tgui_update_preview_map()
			return TRUE
		if("set_facial_style")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/list/valid = mob_species.get_facial_hair_styles(gender)
			var/new_style = tgui_step_or_pick_style(valid, facial_hair_style, params)
			if(!new_style)
				return FALSE
			facial_hair_style = new_style
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_base_skin")
			if(tgui_body_locked_guard(user) || !(mob_species.appearance_flags & SPECIES_APPEARANCE_HAS_BASE_SKIN_COLOURS))
				return FALSE
			var/val = params["value"]
			if(!(val in mob_species.base_skin_colours))
				return FALSE
			base_skin = val
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_skin_color")
			if(tgui_body_locked_guard(user) || !(mob_species.appearance_flags & SPECIES_APPEARANCE_HAS_SKIN_COLOR))
				return FALSE
			var/raw = input(user, "Choose your character's skin color:", "Skin Color", skin_color) as color|null
			if(!raw)
				return FALSE
			skin_color = sanitize_hexcolor(raw, skin_color)
			tgui_update_preview_map()
			return TRUE
		if("set_skin_tone")
			if(tgui_body_locked_guard(user) || !(mob_species.appearance_flags & SPECIES_APPEARANCE_HAS_A_SKIN_TONE))
				return FALSE
			var/max_tone = mob_species.max_skin_tone()
			var/cur_tone = clamp((-skin_tone) + 35, 1, max_tone)
			var/val = tgui_input_number(user, "Choose skin tone (lower is lighter, higher is darker):\n(1-[max_tone])", "Skin Tone", cur_tone, max_tone, 1)
			if(isnull(val))
				return FALSE
			skin_tone = 35 - clamp(round(val), 1, max_tone)
			tgui_update_preview_map()
			return TRUE
		if("add_marking")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/mname = params["name"]
			var/datum/sprite_accessory/marking/ms = GLOB.body_marking_styles_list[mname]
			if(!ms)
				return FALSE
			body_markings[mname] = "#000000"
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("remove_marking")
			if(tgui_body_locked_guard(user))
				return FALSE
			body_markings -= params["name"]
			tgui_update_preview_map()
			return TRUE
		if("color_marking")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/mname = params["name"]
			if(!(mname in body_markings))
				return FALSE
			var/raw = input(user, "Choose color for [mname]:", "Marking Color", body_markings[mname] || "#000000") as color|null
			if(!raw)
				return FALSE
			body_markings[mname] = sanitize_hexcolor(raw, body_markings[mname])
			tgui_update_preview_map()
			return TRUE
		if("reset_traits")
			if(tgui_body_locked_guard(user))
				return FALSE
			picked_traits.Cut()
			return TRUE
		if("add_trait")
			if(tgui_body_locked_guard(user))
				return FALSE
			return tgui_act_add_trait(params, mob_species, user)
		if("add_race_trait")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/tname = params["name"]
			var/datum/mod_trait/mt = GLOB.all_mod_traits[tname]
			if(!mt)
				return FALSE
			mod_traits |= mt.name
			tgui_active_picker = null
			return TRUE
		if("remove_race_trait")
			if(tgui_body_locked_guard(user))
				return FALSE
			mod_traits -= params["name"]
			return TRUE
		if("reset_limbs")
			if(tgui_body_locked_guard(user))
				return FALSE
			organ_data.Cut()
			rlimb_data.Cut()
			tgui_update_preview_map()
			return TRUE
		if("set_underwear")
			var/cat = params["category"]
			var/val = params["value"]
			var/datum/category_group/underwear/uwc = GLOB.underwear.categories_by_name[cat]
			if(!uwc || !(val in uwc.items_by_name))
				return FALSE
			all_underwear[cat] = val
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_underwear_tweak")
			return tgui_act_underwear_tweak(params, user)
		if("set_backpack")
			var/datum/category_item/player_setup_item/physical/equipment/eq = tgui_get_setup_item(/datum/category_item/player_setup_item/physical/equipment)
			var/val = params["value"]
			if(!eq || !(val in eq.backpacks_by_name))
				return FALSE
			backpack = eq.backpacks_by_name[val]
			tgui_active_picker = null
			tgui_update_preview_map()
			return TRUE
		if("set_backpack_tweak")
			var/datum/category_item/player_setup_item/physical/equipment/eq = tgui_get_setup_item(/datum/category_item/player_setup_item/physical/equipment)
			if(!eq || !backpack)
				return FALSE
			var/datum/backpack_tweak/bt = locate(params["tweak"]) in backpack.tweaks
			if(!bt)
				return FALSE
			var/new_meta = bt.get_metadata(user, eq.get_backpack_metadata(backpack, bt))
			if(!isnull(new_meta))
				eq.set_backpack_metadata(backpack, bt, new_meta)
				tgui_update_preview_map()
				return TRUE
			return FALSE
		if("set_sensors")
			var/val = params["value"]
			if(!(val in SUIT_SENSOR_MODES))
				return FALSE
			sensor_setting = val
			tgui_active_picker = null
			return TRUE
		if("toggle_sensors_locked")
			sensors_locked = !sensors_locked
			return TRUE
		if("set_flavor")
			var/key = params["key"]
			if(!(key in list("general", "head", "face", "eyes", "torso", "arms", "hands", "legs", "feet")))
				return FALSE
			var/label = (key == "torso") ? "Body" : capitalize(key)
			var/new_text = tgui_input_text(user, "Give a general description of your character's [lowertext(label)].", "[label] Flavor Text", html_decode(flavor_texts[key] || ""), MAX_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(new_text))
				return FALSE
			flavor_texts[key] = sanitize(new_text, extra = 0)
			return TRUE
		if("set_robot_flavor")
			var/key = params["key"]
			if(key != "Default" && !(key in SSrobots.all_module_names))
				return FALSE
			var/new_text = tgui_input_text(user, "Give a description of your robot's [lowertext(key)] appearance.", "[key] Flavor Text", html_decode(flavour_texts_robot[key] || ""), MAX_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(new_text))
				return FALSE
			flavour_texts_robot[key] = sanitize(new_text, extra = 0)
			return TRUE
		if("set_ooc_notes")
			var/new_text = tgui_input_text(user, "Visible to other players examining your meta-info (roleplay preferences, antagonist consent, etc.):", "OOC Notes", html_decode(metadata || ""), MAX_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(new_text))
				return FALSE
			metadata = sanitize(new_text, extra = FALSE)
			return TRUE
		if("cycle_bg")
			var/idx = background_states.Find(bgstate)
			bgstate = (!idx || idx >= length(background_states)) ? background_states[1] : background_states[idx + 1]
			tgui_update_preview_map()
			return TRUE
		if("toggle_preview_gear")
			preview_gear = !preview_gear
			tgui_update_preview_map()
			return TRUE
		if("toggle_preview_job")
			preview_job = !preview_job
			tgui_update_preview_map()
			return TRUE
		if("toggle_persist")
			if(character_persist && character_persist_is_locked())
				if(tgui_alert(user, "Disable persistence and permanently reset the saved body state snapshot?", "Disable Persistence", list("Cancel", "Reset & Disable")) != "Reset & Disable")
					return FALSE
				character_persist_clear_ckey(client_ckey, default_slot, "toggle_off")
			character_persist = !character_persist
			return TRUE
		if("toggle_persist_med")
			character_persist_med_autofill = !character_persist_med_autofill
			return TRUE
		if("toggle_persist_help")
			tgui_persist_help = !tgui_persist_help
			return TRUE
		if("toggle_med_help")
			tgui_med_help = !tgui_med_help
			return TRUE
		if("set_chat_color")
			if(params["reset"])
				chat_color = null
				return TRUE
			var/raw = input(user, "Choose your runechat color:", "Runechat Color", chat_color || "#ffffff") as color|null
			if(!raw)
				return FALSE
			var/new_color = sanitize_hexcolor(raw, "#ffffff")
			var/list/hsl = rgb2num(new_color, COLORSPACE_HSL)
			if(LAZYACCESS(hsl, 3) < 50)
				hsl[3] = 50
				new_color = rgb(LAZYACCESS(hsl, 1), LAZYACCESS(hsl, 2), LAZYACCESS(hsl, 3), null, COLORSPACE_HSL)
			chat_color = new_color
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_step_or_pick_style(list/valid, current, list/params)
	if(!length(valid))
		return null
	var/idx = valid.Find(current)
	var/delta = round(text2num(params["delta"]))
	if(delta)
		var/next_idx = idx + delta
		if(next_idx < 1)
			next_idx = length(valid)
		else if(next_idx > length(valid))
			next_idx = 1
		return valid[next_idx]
	var/chosen = params["value"]
	if(chosen in valid)
		return chosen
	return null

/datum/preferences/proc/tgui_act_add_trait(list/params, singleton/species/mob_species, mob/user)
	var/raw_type = params["type"]
	if(!istext(raw_type) || !length(raw_type))
		return FALSE
	var/list/possible = mob_species.get_selectable_traits()
	var/singleton/trait/selected = null
	for(var/tlabel in possible)
		var/singleton/trait/cand = possible[tlabel]
		if(istype(cand) && "[cand.type]" == raw_type)
			selected = cand
			break
	if(!selected)
		return FALSE

	var/rem_budget = mob_species.trait_budget
	for(var/existing_type as anything in picked_traits)
		var/singleton/trait/et = GET_SINGLETON(existing_type)
		if(!istype(et))
			continue
		if(LAZYISIN(et.incompatible_traits, selected.type) || LAZYISIN(selected.incompatible_traits, existing_type))
			to_chat(user, SPAN_WARNING("\The [selected.name] is incompatible with [et.name]."))
			return FALSE
		if(length(et.metaoptions))
			var/list/ex_meta = picked_traits[et.type]
			for(var/mo in ex_meta)
				rem_budget -= et.GetCost(mo)
		else
			rem_budget -= et.GetCost()

	var/sel_level = round(text2num(params["level"]))
	if(!(sel_level in selected.levels))
		sel_level = selected.levels[1]

	var/meta_key = null
	if(length(selected.metaoptions))
		var/raw_meta = params["meta"]
		for(var/mo in selected.metaoptions)
			if("[mo]" == "[raw_meta]")
				meta_key = mo
				break
		if(!meta_key)
			return FALSE

	var/cost = selected.GetCost(meta_key)
	if(cost && rem_budget - cost < 0)
		to_chat(user, SPAN_WARNING("Insufficient trait budget for \the [selected.name]."))
		return FALSE

	if(meta_key)
		var/list/ex_opts = islist(picked_traits[selected.type]) ? picked_traits[selected.type] : list()
		ex_opts[meta_key] = sel_level
		picked_traits[selected.type] = ex_opts
	else
		picked_traits[selected.type] = sel_level
	tgui_active_picker = null
	return TRUE

/datum/preferences/proc/tgui_apply_tweak_value(datum/gear_tweak/tweak, current_meta, mob/user)
	if(istype(tweak, /datum/gear_tweak/color))
		var/datum/gear_tweak/color/ct = tweak
		if(length(ct.valid_colors))
			return tgui_input_list(user, "Choose a color:", "Color", ct.valid_colors, current_meta)
		var/raw = input(user, "Choose a color:", "Color", current_meta || "#ffffff") as color|null
		return raw ? sanitize_hexcolor(raw, null) : null
	if(istype(tweak, /datum/gear_tweak/path))
		var/datum/gear_tweak/path/pt = tweak
		if(!length(pt.valid_paths))
			return null
		return tgui_input_list(user, "Choose a type:", "Type", pt.valid_paths, current_meta)
	if(istype(tweak, /datum/gear_tweak/reagents))
		var/datum/gear_tweak/reagents/rt = tweak
		var/list/allowed = rt.valid_reagents + list("Random", "None")
		return tgui_input_list(user, "Choose a reagent:", "Reagent", allowed, current_meta)
	if(istype(tweak, /datum/gear_tweak/custom_name))
		var/datum/gear_tweak/custom_name/nt = tweak
		if(length(nt.valid_custom_names))
			return tgui_input_list(user, "Choose a custom name:", "Custom Name", nt.valid_custom_names, current_meta)
		var/raw = tgui_input_text(user, "Enter custom name:", "Custom Name", html_decode("[current_meta || ""]"), MAX_LNAME_LEN, FALSE, FALSE)
		return isnull(raw) ? null : sanitize(raw, MAX_LNAME_LEN, extra = FALSE)
	if(istype(tweak, /datum/gear_tweak/custom_desc))
		var/datum/gear_tweak/custom_desc/dt = tweak
		if(length(dt.valid_custom_desc))
			return tgui_input_list(user, "Choose a custom description:", "Custom Description", dt.valid_custom_desc, current_meta)
		var/raw = tgui_input_text(user, "Enter custom description:", "Custom Description", html_decode("[current_meta || ""]"), MAX_DESC_LEN, TRUE, FALSE)
		return isnull(raw) ? null : sanitize(raw, MAX_DESC_LEN, extra = FALSE)
	if(istype(tweak, /datum/gear_tweak/custom_var))
		var/datum/gear_tweak/custom_var/cv = tweak
		var/title = cv.input_title || "Value"
		if(length(cv.valid_list_options))
			return tgui_input_list(user, title, title, cv.valid_list_options, current_meta)
		if(cv.input_method == TYPE_PROC_REF(/datum/gear_tweak/custom_var, InputNum))
			var/min_v = isnum(cv.min_input_value) ? cv.min_input_value : -99999
			var/max_v = isnum(cv.max_input_value) ? cv.max_input_value : 99999
			var/def_v = clamp(isnum(current_meta) ? current_meta : (text2num("[current_meta]") || 0), min_v, max_v)
			return tgui_input_number(user, title, title, def_v, max_v, min_v)
		var/max_l = cv.max_input_length || MAX_MESSAGE_LEN
		var/multi = (cv.input_method == TYPE_PROC_REF(/datum/gear_tweak/custom_var, InputMessage))
		var/raw = tgui_input_text(user, title, title, html_decode("[current_meta || ""]"), max_l, multi, FALSE)
		return isnull(raw) ? null : sanitize(raw, max_l, extra = FALSE)
	return tweak.get_metadata(user, current_meta)

/datum/preferences/proc/tgui_act_underwear_tweak(list/params, mob/user)
	var/datum/category_item/player_setup_item/physical/equipment/eq = tgui_get_setup_item(/datum/category_item/player_setup_item/physical/equipment)
	var/cat = params["category"]
	var/datum/category_group/underwear/uwc = GLOB.underwear.categories_by_name[cat]
	var/datum/category_item/underwear/uwi = uwc ? uwc.items_by_name[all_underwear[cat]] : null
	if(!eq || !uwi)
		return FALSE
	var/datum/gear_tweak/gt = locate(params["tweak"]) in uwi.tweaks
	if(!gt)
		return FALSE
	var/cur_meta = eq.get_underwear_metadata(cat, gt)
	var/new_meta = tgui_apply_tweak_value(gt, cur_meta, user)
	if(!isnull(new_meta))
		eq.set_underwear_metadata(cat, gt, new_meta)
		tgui_update_preview_map()
		return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_background(action, list/params, mob/user)
	var/datum/category_item/player_setup_item/background/starmap/sm_item = tgui_get_setup_item(/datum/category_item/player_setup_item/background/starmap)
	var/datum/category_item/player_setup_item/background/languages/lang_item = tgui_get_setup_item(/datum/category_item/player_setup_item/background/languages)
	var/singleton/species/S = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]

	switch(action)
		if("set_culture_token")
			var/token = params["token"]
			var/val = params["value"]
			if(!(token in list(TAG_CULTURE, TAG_HOMEWORLD, TAG_FACTION, TAG_RELIGION)) || !istext(val))
				return FALSE
			var/list/allowed = S.force_cultural_info[token] ? list(S.force_cultural_info[token]) : (S.available_cultural_info[token] || list())
			if(!(val in allowed))
				return FALSE
			if(token == TAG_HOMEWORLD && sm_item)
				sm_item.apply_homeworld(user, val)
			else
				cultural_info[token] = val
			tgui_active_picker = null
			return TRUE
		if("set_homeworld")
			var/val = params["homeworld"]
			if(!istext(val) || !sm_item)
				return FALSE
			var/list/avail = sm_item.get_available_homeworlds()
			if(!(val in avail))
				return FALSE
			sm_item.apply_homeworld(user, val)
			return TRUE
		if("add_language")
			if(!lang_item)
				return FALSE
			if(length(alternate_languages) >= total_languages())
				return FALSE
			lang_item.sanitize_alt_languages()
			var/list/avail = list()
			for(var/al in (lang_item.allowed_languages - lang_item.free_languages))
				if(!(al in alternate_languages))
					avail += al
			if(!length(avail))
				return FALSE
			var/val = tgui_input_list(user, "Select an additional language:", "Add Language", avail)
			if(!val || !(val in avail))
				return FALSE
			alternate_languages |= val
			return TRUE
		if("remove_language")
			var/idx = round(text2num(params["index"]))
			if(!lang_item || !isnum(idx) || idx < 1 || idx > length(alternate_languages))
				return FALSE
			var/lname = alternate_languages[idx]
			if(lang_item.free_languages[lname])
				return FALSE
			alternate_languages.Cut(idx, idx + 1)
			return TRUE
		if("set_record")
			var/key = params["key"]
			if(key == "memory")
				var/new_mem = tgui_input_text(user, "Enter memorized information for your character:", "Memories", html_decode(memory || ""), MAX_PAPER_MESSAGE_LEN, TRUE, FALSE)
				if(isnull(new_mem))
					return FALSE
				memory = sanitize(new_mem, MAX_PAPER_MESSAGE_LEN, extra = 0)
				return TRUE
			if(jobban_isbanned(user, "Records"))
				return FALSE
			var/title
			var/prompt
			var/current
			switch(key)
				if("public")
					title = "Public Records"
					prompt = "Enter general public record information:"
					current = public_record
				if("medical")
					if(character_persist_med_locked())
						to_chat(user, SPAN_WARNING("Medical records are locked by saved persistence state."))
						return FALSE
					title = "Medical Records"
					prompt = "Enter medical record information:"
					current = med_record
				if("employment")
					title = "Employment Records"
					prompt = "Enter employment record information:"
					current = gen_record
				if("security")
					title = "Security Records"
					prompt = "Enter security record information:"
					current = sec_record
				else
					return FALSE
			var/text = tgui_input_text(user, prompt, title, html_decode(current || ""), MAX_PAPER_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(text))
				return FALSE
			var/cleaned = sanitize(text, MAX_PAPER_MESSAGE_LEN, extra = 0)
			switch(key)
				if("public")
					public_record = cleaned
				if("medical")
					med_record = cleaned
				if("employment")
					gen_record = cleaned
				if("security")
					sec_record = cleaned
			return TRUE
		if("toggle_persist_med_record")
			tgui_show_persist_med_record = !tgui_show_persist_med_record
			return TRUE
		if("set_email_addr")
			var/raw = tgui_input_text(user, "Enter email username (leave blank to use default address):", "Email Address", email_addr || "", MAX_NAME_LEN, FALSE, FALSE)
			if(isnull(raw))
				return FALSE
			email_addr = sanitize(raw, MAX_NAME_LEN, extra = FALSE)
			return TRUE
		if("set_email_pass")
			var/raw = tgui_input_text(user, "Enter email password (4-16 safe characters, or blank for random):", "Email Password", email_pass || "", 16, FALSE, FALSE)
			if(isnull(raw))
				return FALSE
			if(raw != "")
				var/clean = sanitize(raw)
				if(length(clean) < 4 || length(clean) > 16)
					to_chat(user, SPAN_WARNING("Invalid email password: must be 4-16 safe characters."))
					return FALSE
				raw = clean
			email_pass = raw
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_occupation(action, list/params, mob/user, datum/tgui/ui)
	var/datum/category_item/player_setup_item/occupation/occ_item = tgui_get_setup_item(/datum/category_item/player_setup_item/occupation)
	if(!occ_item)
		return FALSE
	var/singleton/species/S = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]

	switch(action)
		if("toggle_occ_map")
			var/map_name = params["map"]
			if(!(map_name in SSjobs.job_lists_by_map_name))
				return FALSE
			hiding_maps[map_name] = !hiding_maps[map_name]
			return TRUE
		if("reset_jobs")
			occ_item.ResetJobs()
			tgui_update_preview_map()
			return TRUE
		if("cycle_job_alt")
			if(alternate_option == GET_RANDOM_JOB || alternate_option == BE_ASSISTANT)
				alternate_option += 1
			else
				alternate_option = 0
			return TRUE
		if("set_job")
			var/title = params["title"]
			var/set_to = round(text2num(params["level"]))
			var/delta = round(text2num(params["delta"]))
			if(delta)
				set_to = occ_item.GetCurrentJobLevel(title) + delta
				if(set_to < TGUI_JOB_LEVEL_HIGH)
					set_to = TGUI_JOB_LEVEL_NEVER
				else if(set_to > TGUI_JOB_LEVEL_NEVER)
					set_to = TGUI_JOB_LEVEL_HIGH
			if(occ_item.SetJob(user, title, set_to))
				if(preview_job || preview_gear)
					tgui_update_preview_map()
				return TRUE
			return FALSE
		if("set_alt_title")
			var/datum/job/job = SSjobs.get_by_title(params["job"], TRUE)
			var/val = params["value"]
			if(!job || (val != job.title && !(val in job.alt_titles)))
				return FALSE
			occ_item.SetPlayerAltTitle(job, val)
			tgui_active_picker = null
			if(preview_job || preview_gear)
				tgui_update_preview_map()
			return TRUE
		if("set_branch")
			var/datum/job/job = SSjobs.get_by_title(params["job"], TRUE)
			var/val = params["value"]
			if(!job || !GLOB.mil_branches.is_spawn_branch(val, S))
				return FALSE
			branches[job.title] = val
			ranks -= job.title
			skills_allocated = sanitize_skills(skills_allocated)
			occ_item.validate_branch_and_rank()
			tgui_active_picker = null
			if(preview_job || preview_gear)
				tgui_update_preview_map()
			return TRUE
		if("set_rank")
			var/datum/job/job = SSjobs.get_by_title(params["job"], TRUE)
			var/val = params["value"]
			if(!job)
				return FALSE
			var/datum/mil_branch/mb = GLOB.mil_branches.get_branch(branches[job.title])
			if(!mb || !GLOB.mil_branches.is_spawn_rank(mb.name, val, S))
				return FALSE
			ranks[job.title] = val
			skills_allocated = sanitize_skills(skills_allocated)
			occ_item.validate_branch_and_rank()
			tgui_active_picker = null
			if(preview_job || preview_gear)
				tgui_update_preview_map()
			return TRUE
		if("open_skills")
			var/datum/job/job = SSjobs.get_by_title(params["title"], TRUE)
			if(!job)
				return FALSE
			tgui_skill_job_title = job.title
			return TRUE
		if("open_skill_info")
			var/datum/job/job = SSjobs.get_by_title(params["job"], TRUE)
			var/singleton/hierarchy/skill/sk = locate(params["skill"])
			if(!job || !istype(sk))
				return FALSE
			if(!tgui_skill_info_ui)
				tgui_skill_info_ui = new(src)
			tgui_skill_info_ui.open_for(user, job, sk, ui)
			return FALSE
		if("set_skill")
			var/datum/job/job = SSjobs.get_by_title(params["job"], TRUE)
			var/singleton/hierarchy/skill/sk = locate(params["skill"])
			var/val = round(text2num(params["value"]))
			if(!job || !istype(sk) || !isnum(val))
				return FALSE
			occ_item.update_skill_value(job, sk, val)
			if(tgui_skill_info_ui)
				SStgui.update_uis(tgui_skill_info_ui)
			return TRUE
		if("reset_skills")
			var/datum/job/job = SSjobs.get_by_title(params["job"], TRUE)
			if(!job)
				return FALSE
			var/list/alloc = skills_allocated[job]
			if(!islist(alloc) || !length(alloc))
				return TRUE
			for(var/singleton/hierarchy/skill/sk as anything in alloc.Copy())
				if(istype(sk))
					clear_skill(job, sk)
			if(tgui_skill_info_ui)
				SStgui.update_uis(tgui_skill_info_ui)
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_roles(action, list/params, mob/user)
	var/datum/category_item/player_setup_item/antagonism/candidacy/cand_item = tgui_get_setup_item(/datum/category_item/player_setup_item/antagonism/candidacy)
	var/datum/category_item/player_setup_item/antagonism/basic/antag_item = tgui_get_setup_item(/datum/category_item/player_setup_item/antagonism/basic)

	switch(action)
		if("set_role")
			if(!cand_item)
				return FALSE
			var/role_id = params["id"]
			var/level = params["level"]
			if(!(role_id in cand_item.valid_special_roles(FALSE)))
				return FALSE
			if(level == "high")
				be_special_role |= role_id
				may_be_special_role -= role_id
			else if(level == "low")
				be_special_role -= role_id
				may_be_special_role |= role_id
			else
				be_special_role -= role_id
				may_be_special_role -= role_id
			cand_item.refresh_slot_roles()
			return TRUE
		if("set_all_roles")
			if(!cand_item)
				return FALSE
			var/sel = round(text2num(params["level"]))
			for(var/rid in cand_item.valid_special_roles(FALSE))
				switch(sel)
					if(0)
						be_special_role -= rid
						may_be_special_role -= rid
					if(1)
						be_special_role -= rid
						may_be_special_role |= rid
					if(2)
						be_special_role |= rid
						may_be_special_role -= rid
			cand_item.refresh_slot_roles()
			return TRUE
		if("add_uplink_source")
			if(!antag_item)
				return FALSE
			var/list/avail = list()
			for(var/sname in antag_item.uplink_sources_by_name)
				var/singleton/uplink_source/cand = antag_item.uplink_sources_by_name[sname]
				if(cand && !(cand in uplink_sources))
					avail += sname
			if(!length(avail))
				return FALSE
			var/choice = tgui_input_list(user, "Select an uplink source to add:", "Add Uplink Source", avail)
			var/singleton/uplink_source/us = choice ? antag_item.uplink_sources_by_name[choice] : null
			if(!us || (us in uplink_sources))
				return FALSE
			uplink_sources |= us
			return TRUE
		if("remove_uplink_source")
			if(!antag_item)
				return FALSE
			var/singleton/uplink_source/us = antag_item.uplink_sources_by_name[params["name"]]
			if(!us || !(us in uplink_sources))
				return FALSE
			uplink_sources.Remove(us)
			return TRUE
		if("move_uplink_source")
			if(!antag_item)
				return FALSE
			var/singleton/uplink_source/us = antag_item.uplink_sources_by_name[params["name"]]
			if(!us)
				return FALSE
			var/idx = uplink_sources.Find(us)
			var/target = idx + round(text2num(params["delta"]))
			if(idx && target >= 1 && target <= length(uplink_sources))
				uplink_sources.Swap(idx, target)
				return TRUE
			return FALSE
		if("set_exploitable")
			if(jobban_isbanned(user, "Records"))
				return FALSE
			var/raw = tgui_input_text(user, "Set exploitable information about your character:", "Exploitable Information", html_decode(exploit_record || ""), MAX_PAPER_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(raw))
				return FALSE
			exploit_record = sanitize(raw, MAX_PAPER_MESSAGE_LEN, extra = 0)
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_cybernetics(action, list/params, mob/user)
	var/datum/category_item/player_setup_item/cyberware/prosthetics/pros_item = tgui_get_setup_item(/datum/category_item/player_setup_item/cyberware/prosthetics)
	var/datum/category_item/player_setup_item/cyberware/gear_augments/aug_item = tgui_get_setup_item(/datum/category_item/player_setup_item/cyberware/gear_augments)
	var/singleton/species/mob_species = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]

	switch(action)
		if("aug_reset")
			if(tgui_body_locked_guard(user))
				return FALSE
			organ_data.Cut()
			rlimb_data.Cut()
			tgui_update_preview_map()
			return TRUE
		if("aug_set_organ")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/part = params["part"]
			var/new_state = params["state"]
			if(!(part in list(BP_HEART, BP_EYES, BP_LUNGS, BP_LIVER, BP_KIDNEYS, BP_STOMACH)))
				return FALSE
			if(mob_species.spawn_flags & SPECIES_NO_ROBOTIC_INTERNAL_ORGANS)
				if(new_state != "Normal")
					return FALSE
			if(organ_data[BP_CHEST] == "cyborg" && new_state != "Synthetic")
				return FALSE
			switch(new_state)
				if("Normal")
					organ_data[part] = null
				if("Assisted")
					organ_data[part] = "assisted"
				if("Synthetic")
					organ_data[part] = "mechanical"
				else
					return FALSE
			if(pros_item)
				pros_item.aug_sanitize_organs()
			tgui_active_picker = null
			return TRUE
		if("aug_set_limb")
			if(tgui_body_locked_guard(user))
				return FALSE
			return tgui_act_set_limb(params, mob_species, user)
		if("aug_slot_step")
			var/delta = round(text2num(params["delta"]))
			if(!delta)
				return FALSE
			gear_slot += delta
			if(gear_slot < 1)
				gear_slot = config.loadout_slots
			else if(gear_slot > config.loadout_slots)
				gear_slot = 1
			return TRUE
		if("aug_select_region")
			var/rkey = params["region"]
			if(!(rkey in list("HEAD", "TORSO", "ARM", "HAND", "GROIN", "LEG", "FOOT")))
				return FALSE
			tgui_selected_aug_region = (tgui_selected_aug_region == rkey) ? null : rkey
			return TRUE
		if("aug_toggle")
			if(tgui_body_locked_guard(user))
				return FALSE
			var/datum/gear/augment/G = gear_datums[params["name"]]
			if(!istype(G))
				return FALSE
			tgui_toggle_gear_name(G.display_name, user)
			return TRUE
		if("aug_tweak")
			if(tgui_body_locked_guard(user) || !aug_item)
				return FALSE
			var/datum/gear/augment/G = gear_datums[params["name"]]
			if(!istype(G) || !(G.display_name in gear_list[gear_slot]))
				return FALSE
			var/datum/gear_tweak/gt = locate(params["tweak"]) in G.gear_tweaks
			if(!gt)
				return FALSE
			var/new_meta = tgui_apply_tweak_value(gt, aug_item.get_aug_tweak_metadata(G, gt), user)
			if(!isnull(new_meta))
				aug_item.set_aug_tweak_metadata(G, gt, new_meta)
				return TRUE
			return FALSE
	return FALSE

/datum/preferences/proc/tgui_act_set_limb(list/params, singleton/species/mob_species, mob/user)
	var/part = params["part"]
	var/new_state = params["state"]
	var/mfr = params["manufacturer"]
	if(!(part in list(BP_HEAD, BP_CHEST, BP_L_ARM, BP_R_ARM, BP_L_HAND, BP_R_HAND, BP_L_LEG, BP_R_LEG, BP_L_FOOT, BP_R_FOOT)))
		return FALSE
	if(part == BP_HEAD && organ_data[BP_CHEST] != "cyborg")
		return FALSE
	if(part == BP_CHEST && new_state == "Prosthesis" && !whitelist_lookup(SPECIES_FBP, user.ckey) && mob_species.name != SPECIES_IPC && !user.client?.holder)
		return FALSE

	var/second_limb = null
	var/third_limb = null
	switch(part)
		if(BP_L_LEG)
			second_limb = BP_L_FOOT
		if(BP_R_LEG)
			second_limb = BP_R_FOOT
		if(BP_L_ARM)
			second_limb = BP_L_HAND
		if(BP_R_ARM)
			second_limb = BP_R_HAND
		if(BP_L_FOOT)
			third_limb = BP_L_LEG
		if(BP_R_FOOT)
			third_limb = BP_R_LEG
		if(BP_L_HAND)
			third_limb = BP_L_ARM
		if(BP_R_HAND)
			third_limb = BP_R_ARM
		if(BP_CHEST)
			third_limb = BP_GROIN

	switch(new_state)
		if("Normal")
			if(organ_data[BP_CHEST] == "cyborg" && part != BP_CHEST)
				return FALSE
			if(part == BP_CHEST)
				for(var/other in (BP_ALL_LIMBS - BP_CHEST))
					organ_data[other] = null
					rlimb_data[other] = null
				for(var/org in list(BP_HEART, BP_EYES, BP_LUNGS, BP_LIVER, BP_KIDNEYS, BP_STOMACH, BP_BRAIN))
					organ_data[org] = null
			organ_data[part] = null
			rlimb_data[part] = null
			if(third_limb)
				organ_data[third_limb] = null
				rlimb_data[third_limb] = null
		if("Amputated")
			if(part == BP_CHEST || part == BP_HEAD)
				return FALSE
			organ_data[part] = "amputated"
			rlimb_data[part] = null
			if(second_limb)
				organ_data[second_limb] = "amputated"
				rlimb_data[second_limb] = null
		if("Prosthesis")
			var/datum/robolimb/M = chargen_robolimbs[mfr]
			if(!istype(M))
				return FALSE
			rlimb_data[part] = mfr
			organ_data[part] = "cyborg"
			if(second_limb)
				rlimb_data[second_limb] = mfr
				organ_data[second_limb] = "cyborg"
			if(third_limb && organ_data[third_limb] == "amputated")
				organ_data[third_limb] = null
			if(part == BP_CHEST)
				for(var/other in (BP_ALL_LIMBS - BP_CHEST))
					organ_data[other] = "cyborg"
					rlimb_data[other] = mfr
				if(!organ_data[BP_BRAIN])
					organ_data[BP_BRAIN] = "assisted"
				for(var/org in list(BP_HEART, BP_EYES, BP_LUNGS, BP_LIVER, BP_KIDNEYS))
					organ_data[org] = "mechanical"
		else
			return FALSE
	tgui_active_picker = null
	tgui_update_preview_map()
	return TRUE

/datum/preferences/proc/tgui_toggle_gear_name(gear_name, mob/user)
	var/datum/gear/G = gear_datums[gear_name]
	if(!istype(G))
		return FALSE
	if(!islist(gear_list))
		gear_list = list()
	while(length(gear_list) < config.loadout_slots)
		gear_list += list(list())
	var/list/slot_gear = gear_list[gear_slot]
	if(G.display_name in slot_gear)
		slot_gear -= G.display_name
		return TRUE
	if(!tgui_gear_allowed_to_equip(G, user))
		return FALSE
	var/total_cost = 0
	for(var/existing in slot_gear)
		var/datum/gear/EG = gear_datums[existing]
		if(EG)
			total_cost += EG.cost
	if(total_cost + G.cost > config.max_gear_cost)
		to_chat(user, SPAN_WARNING("Not enough loadout points for [G.display_name]."))
		return FALSE
	var/list/meta = list()
	for(var/datum/gear_tweak/gt in G.gear_tweaks)
		meta["[gt]"] = isnull(tgui_selected_gear_tweaks["[gt]"]) ? gt.get_default() : tgui_selected_gear_tweaks["[gt]"]
	slot_gear[G.display_name] = meta
	return TRUE

/datum/preferences/proc/tgui_act_loadout(action, list/params, mob/user)
	switch(action)
		if("loadout_slot_step")
			var/delta = round(text2num(params["delta"]))
			if(!delta)
				return FALSE
			gear_slot += delta
			if(gear_slot < 1)
				gear_slot = config.loadout_slots
			else if(gear_slot > config.loadout_slots)
				gear_slot = 1
			tgui_selected_gear_name = null
			tgui_selected_gear_tweaks.Cut()
			tgui_update_preview_map()
			return TRUE
		if("loadout_select_category")
			var/cat = params["category"]
			if(!(cat in loadout_categories))
				return FALSE
			tgui_loadout_category = cat
			tgui_selected_gear_name = null
			tgui_selected_gear_tweaks.Cut()
			return TRUE
		if("loadout_select_gear")
			var/gname = params["name"]
			var/datum/gear/G = gear_datums[gname]
			if(!istype(G))
				return FALSE
			tgui_selected_gear_name = G.display_name
			var/list/slot_gear = gear_list[gear_slot]
			var/list/existing_meta = islist(slot_gear) ? slot_gear[G.display_name] : null
			if(islist(existing_meta))
				tgui_selected_gear_tweaks = existing_meta.Copy()
			else
				tgui_selected_gear_tweaks = list()
				for(var/datum/gear_tweak/gt in G.gear_tweaks)
					tgui_selected_gear_tweaks["[gt]"] = gt.get_default()
			return TRUE
		if("loadout_toggle_gear")
			var/gname = params["name"] || tgui_selected_gear_name
			if(!tgui_toggle_gear_name(gname, user))
				return FALSE
			tgui_update_preview_map()
			return TRUE
		if("loadout_tweak")
			var/datum/gear/G = gear_datums[tgui_selected_gear_name]
			if(!istype(G))
				return FALSE
			var/datum/gear_tweak/gt = locate(params["tweak"]) in G.gear_tweaks
			if(!gt)
				return FALSE
			var/cur_val = isnull(tgui_selected_gear_tweaks["[gt]"]) ? gt.get_default() : tgui_selected_gear_tweaks["[gt]"]
			var/new_val = tgui_apply_tweak_value(gt, cur_val, user)
			if(isnull(new_val))
				return FALSE
			tgui_selected_gear_tweaks["[gt]"] = new_val
			var/list/slot_gear = gear_list[gear_slot]
			if(islist(slot_gear) && (G.display_name in slot_gear))
				if(!islist(slot_gear[G.display_name]))
					slot_gear[G.display_name] = list()
				slot_gear[G.display_name]["[gt]"] = new_val
			#ifdef MODPACK_DON_LOADOUT
			if(trying_on_gear == G.display_name)
				trying_on_tweaks["[gt]"] = new_val
			#endif
			tgui_update_preview_map()
			return TRUE
		if("loadout_try_on")
			#ifdef MODPACK_DON_LOADOUT
			var/datum/gear/G = gear_datums[tgui_selected_gear_name]
			if(!istype(G))
				return FALSE
			if(trying_on_gear == G.display_name)
				trying_on_gear = null
				trying_on_tweaks.Cut()
			else
				trying_on_gear = G.display_name
				trying_on_tweaks = tgui_selected_gear_tweaks.Copy()
			tgui_update_preview_map()
			return TRUE
			#else
			return FALSE
			#endif
		if("loadout_clear")
			if(islist(gear_list) && gear_slot <= length(gear_list))
				gear_list[gear_slot] = list()
			tgui_selected_gear_name = null
			tgui_selected_gear_tweaks.Cut()
			tgui_update_preview_map()
			return TRUE
		if("loadout_random")
			var/list/slot_gear = list()
			var/budget = min(config.max_gear_cost, 15)
			var/list/pool = list()
			for(var/gname in gear_datums)
				var/datum/gear/G = gear_datums[gname]
				if(istype(G) && G.cost <= budget && tgui_gear_allowed_to_see(G, user) && tgui_gear_allowed_to_equip(G, user))
					pool += G
			var/spent = 0
			var/attempts = 0
			while(length(pool) && spent < budget && attempts < 20)
				attempts++
				var/datum/gear/pick_g = pick(pool)
				pool -= pick_g
				if(spent + pick_g.cost > budget)
					continue
				slot_gear[pick_g.display_name] = list()
				spent += pick_g.cost
			gear_list[gear_slot] = slot_gear
			tgui_update_preview_map()
			return TRUE
		if("loadout_toggle_unavailable")
			tgui_loadout_hide_unavailable = !tgui_loadout_hide_unavailable
			return TRUE
		if("loadout_toggle_donate")
			tgui_loadout_hide_donate = !tgui_loadout_hide_donate
			return TRUE
		if("loadout_donate")
			#ifdef MODPACK_DON_LOADOUT
			if(config.donation_url)
				send_link(user, config.donation_url)
			#endif
			return FALSE
	return FALSE

/datum/preferences/proc/tgui_act_global(action, list/params, mob/user)
	var/datum/category_item/player_setup_item/player_global/prefixes/prefix_item = tgui_get_setup_item(/datum/category_item/player_setup_item/player_global/prefixes)
	var/datum/category_item/player_setup_item/player_global/pai/pai_item = tgui_get_setup_item(/datum/category_item/player_setup_item/player_global/pai)

	switch(action)
		if("set_ui_style")
			var/val = tgui_input_list(user, "Choose UI style:", "UI Style", all_ui_styles, UI_style)
			if(!val || !(val in all_ui_styles))
				return FALSE
			UI_style = val
			return TRUE
		if("set_ui_color")
			var/raw = input(user, "Choose UI color (dark colors are not recommended):", "UI Style Color", UI_style_color) as color|null
			if(!raw)
				return FALSE
			UI_style_color = sanitize_hexcolor(raw, UI_style_color)
			return TRUE
		if("set_ui_alpha")
			var/val = tgui_input_number(user, "Choose UI alpha (50-255):", "UI Alpha", clamp(UI_style_alpha, 50, 255), 255, 50)
			if(isnull(val))
				return FALSE
			UI_style_alpha = clamp(round(val), 50, 255)
			return TRUE
		if("set_tooltip_style")
			var/val = tgui_input_list(user, "Choose tooltip style:", "Tooltip Style", all_tooltip_styles, tooltip_style)
			if(!val || !(val in all_tooltip_styles))
				return FALSE
			tooltip_style = val
			return TRUE
		if("set_maptext_font")
			var/raw = tgui_input_text(user, "Enter maptext font (leave blank for default):", "Maptext Font", maptext_font || "", 48, FALSE, FALSE)
			if(isnull(raw))
				return FALSE
			var/val = copytext_char(raw, 1, 48)
			val = replacetext_char(val, "\\", "")
			val = replacetext_char(val, "'", "\\'")
			maptext_font = val
			if(client)
				winset(client, ":map", maptext_font ? "font-family='[maptext_font]','Small Fonts',Fixedsys,sans-serif" : "font-family='Small Fonts',Fixedsys,sans-serif")
			return TRUE
		if("toggle_outlines")
			user.cycle_preference(/datum/client_preference/atom_outlines)
			return TRUE
		if("set_outline_reachable")
			var/raw = input(user, "Choose reachable outline color:", "Reachable Outline Color", outline_reachable) as color|null
			if(!raw)
				return FALSE
			outline_reachable = sanitize_hexcolor(raw, outline_reachable)
			return TRUE
		if("set_outline_unreachable")
			var/raw = input(user, "Choose unreachable outline color:", "Unreachable Outline Color", outline_unreachable) as color|null
			if(!raw)
				return FALSE
			outline_unreachable = sanitize_hexcolor(raw, outline_unreachable)
			return TRUE
		if("set_outline_alpha")
			var/val = tgui_input_number(user, "Choose outline alpha (50-255):", "Outline Alpha", clamp(outline_alpha, 50, 255), 255, 50)
			if(isnull(val))
				return FALSE
			outline_alpha = clamp(round(val), 50, 255)
			return TRUE
		if("set_ooc_color")
			if(!can_select_ooc_color(user))
				return FALSE
			var/raw = input(user, "Choose OOC color:", "OOC Color", ooccolor) as color|null
			if(!raw)
				return FALSE
			ooccolor = sanitize_hexcolor(raw, ooccolor)
			return TRUE
		if("reset_ui_setting")
			switch(params["key"])
				if("ui")
					UI_style_color = initial(UI_style_color)
				if("alpha")
					UI_style_alpha = initial(UI_style_alpha)
				if("ooc")
					ooccolor = initial(ooccolor)
				else
					return FALSE
			return TRUE
		if("set_fps")
			var/val = tgui_input_number(user, "Choose client FPS ([CLIENT_MIN_FPS]-[CLIENT_MAX_FPS]):", "Client FPS", clamp(clientfps, CLIENT_MIN_FPS, CLIENT_MAX_FPS), CLIENT_MAX_FPS, CLIENT_MIN_FPS)
			if(isnull(val))
				return FALSE
			clientfps = clamp(round(val), CLIENT_MIN_FPS, CLIENT_MAX_FPS)
			if(client)
				client.fps = clientfps
			return TRUE
		if("set_ui_scale")
			var/cur_scale = clamp(text2num(ui_scale) || 100, 50, 300)
			var/val = tgui_input_number(user, "Choose UI scale (%):", "UI Scale (%)", cur_scale, 300, 50)
			if(isnull(val))
				return FALSE
			ui_scale = "[clamp(round(val), 50, 300)]%"
			SSnano.update_user_uis(user)
			return TRUE
		if("set_window_size")
			var/cur_size = clamp(text2num(window_size) || 100, 50, 300)
			var/val = tgui_input_number(user, "Choose window size (%):", "Window Size (%)", cur_size, 300, 50)
			if(isnull(val))
				return FALSE
			window_size = "[clamp(round(val), 50, 300)]%"
			return TRUE
		if("set_pref")
			var/key = params["key"]
			var/val = params["value"]
			if(!istext(key) || !istext(val))
				return FALSE
			return !!user.set_preference(key, val)
		if("set_prefix")
			return tgui_act_set_prefix(prefix_item, params["name"], user)
		if("reset_prefix")
			if(!prefix_item)
				return FALSE
			var/singleton/prefix/pi = prefix_item.prefix_by_name[params["name"]]
			if(!pi || pi.is_locked)
				return FALSE
			prefix_keys_by_type[pi.type] = pi.default_key
			prefix_item.reset_duplicate_keys()
			return TRUE
		if("set_pai")
			return tgui_act_set_pai(pai_item, params, user)
		if("ignore_player")
			var/raw = tgui_input_text(user, "Enter the player ckey to ignore:", "Ignore Player", "", MAX_NAME_LEN, FALSE, FALSE)
			if(!raw)
				return FALSE
			var/target = sanitize(ckey(raw))
			if(!target)
				return FALSE
			ignored_players |= target
			return TRUE
		if("unignore_player")
			ignored_players -= params["ckey"]
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_set_prefix(datum/category_item/player_setup_item/player_global/prefixes/prefix_item, pname, mob/user)
	if(!prefix_item)
		return FALSE
	var/singleton/prefix/pi = prefix_item.prefix_by_name[pname]
	if(!pi || pi.is_locked)
		return FALSE
	var/cur_key = prefix_keys_by_type[pi.type] || pi.default_key
	var/new_key = tgui_input_text(user, "Enter a single special symbol for [pname] (no letters, digits, or space):", "Prefix Key: [pname]", cur_key, 1, FALSE, FALSE)
	if(isnull(new_key))
		return FALSE
	if(length(new_key) != 1 || contains_az09(new_key) || new_key == " ")
		to_chat(user, SPAN_WARNING("Prefix key must be a single non-alphanumeric symbol."))
		return FALSE
	prefix_keys_by_type[pi.type] = new_key
	for(var/ptype in prefix_keys_by_type)
		if(ptype != pi.type && prefix_keys_by_type[ptype] == new_key)
			var/singleton/prefix/other = GET_SINGLETON(ptype)
			prefix_keys_by_type[other.type] = other.default_key
	prefix_item.reset_duplicate_keys()
	if(prefix_keys_by_type[pi.type] != new_key)
		to_chat(user, SPAN_WARNING("That key is already reserved as the default for another prefix."))
		return FALSE
	return TRUE

/datum/preferences/proc/tgui_act_set_pai(datum/category_item/player_setup_item/player_global/pai/pai_item, list/params, mob/user)
	if(!pai_item)
		return FALSE
	if(!pai_item.candidate)
		pai_item.candidate = new()
	var/field = params["field"]
	switch(field)
		if("name")
			var/raw = tgui_input_text(user, "Enter your pAI's name:", "pAI Name", html_decode(pai_item.candidate.name || ""), MAX_NAME_LEN, FALSE, FALSE)
			if(isnull(raw))
				return FALSE
			var/cleaned = sanitizeName(raw, MAX_NAME_LEN, TRUE)
			if(!cleaned)
				return FALSE
			pai_item.candidate.name = cleaned
		if("description")
			var/raw = tgui_input_text(user, "Enter your pAI's description:", "pAI Description", html_decode(pai_item.candidate.description || ""), MAX_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(raw))
				return FALSE
			pai_item.candidate.description = sanitize(raw)
		if("role")
			var/raw = tgui_input_text(user, "Enter your pAI's role:", "pAI Role", html_decode(pai_item.candidate.role || ""), MAX_MESSAGE_LEN, FALSE, FALSE)
			if(isnull(raw))
				return FALSE
			pai_item.candidate.role = sanitize(raw)
		if("comments")
			var/raw = tgui_input_text(user, "Enter OOC comments for your pAI:", "pAI OOC Comments", html_decode(pai_item.candidate.comments || ""), MAX_MESSAGE_LEN, TRUE, FALSE)
			if(isnull(raw))
				return FALSE
			pai_item.candidate.comments = sanitize(raw)
		if("chassis")
			if(!length(GLOB.possible_chassis))
				return FALSE
			var/val = tgui_input_list(user, "Choose pAI chassis:", "pAI Chassis", GLOB.possible_chassis, pai_item.candidate.chassis)
			if(!val || !(val in GLOB.possible_chassis))
				return FALSE
			pai_item.candidate.chassis = val
			pai_item.update_pai_preview(user)
		if("sayVerb")
			if(!length(GLOB.possible_say_verbs))
				return FALSE
			var/val = tgui_input_list(user, "Choose pAI say verb:", "pAI Say Verb", GLOB.possible_say_verbs, pai_item.candidate.say_verb)
			if(!val || !(val in GLOB.possible_say_verbs))
				return FALSE
			pai_item.candidate.say_verb = val
		if("cyclebg")
			pai_item.bgstate = next_in_list(pai_item.bgstate, pai_item.bgstate_options)
			pai_item.update_pai_preview(user)
		else
			return FALSE
	return TRUE

/datum/preferences/proc/tgui_act_laws(action, list/params, mob/user)
	switch(action)
		if("toggle_shackle")
			var/singleton/species/mob_species = GLOB.species_by_name[species]
			if(!(mob_species && mob_species.has_organ[BP_POSIBRAIN]))
				return FALSE
			is_shackled = !is_shackled
			return TRUE
		if("load_lawset")
			var/list/lawset_names = list()
			for(var/law_set_type in subtypesof(/datum/ai_laws))
				var/datum/ai_laws/al = law_set_type
				if(initial(al.shackles))
					lawset_names += initial(al.name)
			if(!length(lawset_names))
				return FALSE
			var/chosen = tgui_input_list(user, "Choose a law set:", "Choose a Law Set", lawset_names)
			if(!chosen)
				return FALSE
			for(var/law_set_type in subtypesof(/datum/ai_laws))
				var/datum/ai_laws/al = law_set_type
				if(initial(al.shackles) && initial(al.name) == chosen)
					var/datum/ai_laws/lawset = new law_set_type()
					laws.Cut()
					for(var/datum/ai_law/law as anything in lawset.all_laws())
						laws += sanitize_text("[law.law]", default = "")
					qdel(lawset)
					return TRUE
			return FALSE
	return FALSE

/datum/preferences/proc/tgui_act_controls(action, list/params, mob/user)
	switch(action)
		if("toggle_hotkeys")
			hotkeys = !hotkeys
			user.client?.set_macros()
			return TRUE
		if("toggle_hotkey_nag")
			focus_chat_hotkey_nag = !focus_chat_hotkey_nag
			return TRUE
		if("keybinding_set")
			var/kb_name = params["keybinding"]
			var/datum/keybinding/kb = global.keybindings_by_name[kb_name]
			if(!kb)
				return FALSE
			var/old_key = params["oldKey"]
			if(params["clear"])
				if(old_key && key_bindings[old_key])
					key_bindings[old_key] -= kb_name
					if(!(kb_name in key_bindings["None"]))
						LAZYADD(key_bindings["None"], kb_name)
					if(!length(key_bindings[old_key]))
						key_bindings -= old_key
				user.client?.set_macros()
				return TRUE
			var/new_key = uppertext(istext(params["key"]) ? params["key"] : "")
			if(!length(new_key))
				return FALSE
			var/alt_mod = params["alt"] ? "Alt" : ""
			var/ctrl_mod = params["ctrl"] ? "Ctrl" : ""
			var/shift_mod = params["shift"] ? "Shift" : ""
			var/numpad = params["numpad"] ? "Numpad" : ""
			if(global._kbMap[new_key])
				new_key = global._kbMap[new_key]
			var/combo = "[numpad][new_key]"
			if(SSinput.blacklisted_keys[combo])
				to_chat(user, SPAN_WARNING("[combo] cannot be rebound: [SSinput.blacklisted_keys[combo]]"))
				return FALSE
			var/full_key
			switch(new_key)
				if("Alt")
					full_key = "[new_key][ctrl_mod][shift_mod]"
				if("Ctrl")
					full_key = "[alt_mod][new_key][shift_mod]"
				if("Shift")
					full_key = "[alt_mod][ctrl_mod][new_key]"
				else
					full_key = "[alt_mod][ctrl_mod][shift_mod][numpad][new_key]"
			if(kb_name in key_bindings[full_key])
				key_bindings[full_key] -= kb_name
			if(old_key && key_bindings[old_key])
				key_bindings[old_key] -= kb_name
				if(!length(key_bindings[old_key]))
					key_bindings -= old_key
			key_bindings[full_key] += list(kb_name)
			key_bindings[full_key] = sortTim(key_bindings[full_key], GLOBAL_PROC_REF(cmp_text_asc))
			user.client?.set_macros()
			return TRUE
		if("keybinding_reset")
			var/kb_name = params["keybinding"]
			var/datum/keybinding/kb = global.keybindings_by_name[kb_name]
			if(!kb)
				return FALSE
			for(var/k in key_bindings.Copy())
				key_bindings[k] -= kb_name
				if(!length(key_bindings[k]))
					key_bindings -= k
			var/list/default_keys = hotkeys ? kb.hotkey_keys : kb.classic_keys
			for(var/dk in default_keys)
				key_bindings[dk] += list(kb_name)
				key_bindings[dk] = sortTim(key_bindings[dk], GLOBAL_PROC_REF(cmp_text_asc))
			user.client?.set_macros()
			return TRUE
		if("keybindings_reset_all")
			key_bindings = deepCopyList(get_default_keybindings())
			user.client?.set_macros()
			return TRUE
	return FALSE

/datum/preferences/proc/tgui_act_psionics(action, list/params, mob/user)
	if(!whitelist_lookup(SPECIES_PSI, user.ckey))
		return FALSE
	var/datum/category_item/player_setup_item/psionics/abilities/ab_item = tgui_get_setup_item(/datum/category_item/player_setup_item/psionics/abilities)

	switch(action)
		if("set_psi_threat")
			var/lvl = round(text2num(params["level"]))
			if(!isnum(lvl))
				return FALSE
			psi_threat_level = clamp(lvl, 0, 4)
			sanitize_psi_abilities()
			return TRUE
		if("toggle_psi_openness")
			psi_openness = !psi_openness
			return TRUE
		if("set_psi_ability")
			var/faculty = params["faculty"]
			var/lvl = round(text2num(params["level"]))
			if(!ab_item || !(faculty in GLOB.psi_faculty_names) || !isnum(lvl))
				return FALSE
			if(lvl < 1 || lvl > length(GLOB.psi_level2cost) || !ab_item.can_select_level(faculty, lvl))
				return FALSE
			psi_abilities[faculty] = lvl
			sanitize_psi_powers()
			return TRUE
		if("toggle_psi_power")
			var/faculty = params["faculty"]
			var/power_id = params["powerId"]
			if(!(faculty in GLOB.psi_faculty_names) || !istext(power_id))
				return FALSE
			var/singleton/psionic_power/target = null
			for(var/singleton/psionic_power/power as anything in get_available_psi_powers(faculty))
				if(power.get_id() == power_id)
					target = power
					break
			if(!target)
				return FALSE
			var/list/chosen = get_chosen_psi_powers(faculty)
			if(power_id in psi_powers)
				psi_powers -= power_id
			else if(length(chosen) < get_psi_power_slots(faculty))
				psi_powers += power_id
			sanitize_psi_powers()
			return TRUE
		if("set_psi_disorder")
			var/group = params["group"]
			var/id = params["id"]
			if(!(group in GLOB.psi_disorder_groups))
				return FALSE
			if(!islist(psi_disorders))
				sanitize_psi_disorders()
			if(id == PSI_DISORDER_CUSTOM)
				if(!length(psi_custom_name))
					to_chat(user, SPAN_WARNING("Set a custom disorder name first."))
					return FALSE
				for(var/other in GLOB.psi_disorder_groups)
					if(psi_disorders[other] == PSI_DISORDER_CUSTOM)
						psi_disorders[other] = PSI_DISORDER_NONE
			else if(id != PSI_DISORDER_NONE)
				var/singleton/psi_disorder/D = get_psi_disorder(id)
				if(!D || D.group != group)
					return FALSE
			psi_disorders[group] = id
			return TRUE
		if("set_psi_custom")
			var/field = params["field"]
			if(field == "name")
				var/raw = tgui_input_text(user, "Enter custom disorder name:", "Custom Disorder Name", html_decode(psi_custom_name || ""), 40, FALSE, FALSE)
				if(isnull(raw))
					return FALSE
				psi_custom_name = copytext(sanitize(raw), 1, 41)
			else if(field == "desc")
				var/raw = tgui_input_text(user, "Enter custom disorder description:", "Custom Disorder Description", html_decode(psi_custom_desc || ""), 300, TRUE, FALSE)
				if(isnull(raw))
					return FALSE
				psi_custom_desc = copytext(sanitize(raw), 1, 301)
			else
				return FALSE
			sanitize_psi_disorders()
			return TRUE
	return FALSE

#undef TGUI_JOB_LEVEL_NEVER
#undef TGUI_JOB_LEVEL_LOW
#undef TGUI_JOB_LEVEL_MEDIUM
#undef TGUI_JOB_LEVEL_HIGH
