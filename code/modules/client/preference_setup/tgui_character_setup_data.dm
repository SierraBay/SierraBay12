/// Data builders for the TGUI CharacterSetup interface.
#define TGUI_JOB_LEVEL_NEVER  4
#define TGUI_JOB_LEVEL_LOW    3
#define TGUI_JOB_LEVEL_MEDIUM 2
#define TGUI_JOB_LEVEL_HIGH   1

/proc/tgui_strip_html_plain(text)
	if(!istext(text) || !length(text))
		return ""
	var/out = replacetext(text, "<br>", "\n")
	out = replacetext(out, "<br/>", "\n")
	out = replacetext(out, "<br />", "\n")
	out = replacetext(out, "</p>", "\n")
	out = replacetext(out, "</li>", "\n")
	var/static/regex/tag_regex = regex("<\[^>]+>", "g")
	out = tag_regex.Replace(out, "")
	return trimtext(html_decode(out))

/proc/tgui_slot_to_desc(slot)
	switch(slot)
		if(slot_back)
			return "Back"
		if(slot_r_hand)
			return "Right Hand"
		if(slot_l_hand)
			return "Left Hand"
		if(slot_w_uniform)
			return "Uniform"
		if(slot_head)
			return "Head"
		if(slot_wear_suit)
			return "Suit"
		if(slot_l_ear)
			return "Left Ear"
		if(slot_r_ear)
			return "Right Ear"
		if(slot_belt)
			return "Belt"
		if(slot_shoes)
			return "Shoes"
		if(slot_wear_mask)
			return "Mask"
		if(slot_handcuffed)
			return "Handcuffed"
		if(slot_legcuffed)
			return "Legcuffed"
		if(slot_wear_id)
			return "ID"
		if(slot_gloves)
			return "Gloves"
		if(slot_glasses)
			return "Glasses"
		if(slot_s_store)
			return "Suit Store"
		if(slot_tie)
			return "Accessory"
	return "Other"

/proc/tgui_culture_tag_label(token)
	switch(token)
		if(TAG_CULTURE)
			return "Culture"
		if(TAG_HOMEWORLD)
			return "Residence"
		if(TAG_FACTION)
			return "Faction"
		if(TAG_RELIGION)
			return "Beliefs"
	return capitalize(token)

/proc/tgui_bp_label(part_tag)
	switch(part_tag)
		if(BP_L_ARM)
			return "left arm"
		if(BP_R_ARM)
			return "right arm"
		if(BP_L_LEG)
			return "left leg"
		if(BP_R_LEG)
			return "right leg"
		if(BP_L_FOOT)
			return "left foot"
		if(BP_R_FOOT)
			return "right foot"
		if(BP_L_HAND)
			return "left hand"
		if(BP_R_HAND)
			return "right hand"
		if(BP_HEART)
			return "heart"
		if(BP_EYES)
			return "eyes"
		if(BP_BRAIN)
			return "brain"
		if(BP_LUNGS)
			return "lungs"
		if(BP_LIVER)
			return "liver"
		if(BP_KIDNEYS)
			return "kidneys"
		if(BP_STOMACH)
			return "stomach"
		if(BP_CHEST)
			return "upper body"
		if(BP_GROIN)
			return "lower body"
		if(BP_HEAD)
			return "head"
	return "[part_tag]"

/proc/tgui_psi_faculty_en(faculty)
	switch(faculty)
		if("Кинезис")
			return "Kinesis"
		if("Патия")
			return "Pathia"
		if("Праксия")
			return "Praxia"
	return "[faculty]"

/proc/tgui_psi_group_en(group)
	switch(group)
		if("green")
			return "Green Group - Mild discomfort"
		if("blue")
			return "Blue Group - Significant impact on life and behavior"
		if("red")
			return "Red Group - Severe instability"
	return capitalize("[group]")

/proc/tgui_pref_category(datum/client_preference/cp)
	var/path_text = "[cp.type]"
	if(findtext(path_text, "/staff/"))
		return "staff"
	if(findtext(path_text, "play_") || findtext(path_text, "sound") || findtext(path_text, "jukebox") || findtext(path_text, "pmp") || findtext(path_text, "instrument") || findtext(path_text, "announce_ghost_join"))
		return "audio_alerts"
	if(findtext(path_text, "ghost_") || findtext(path_text, "show_ooc") || findtext(path_text, "show_aooc") || findtext(path_text, "show_looc") || findtext(path_text, "show_dsay") || findtext(path_text, "chat_") || findtext(path_text, "typing") || findtext(path_text, "language_") || findtext(path_text, "runechat") || findtext(path_text, "floating_") || findtext(path_text, "goonchat") || findtext(path_text, "autohiss") || findtext(path_text, "notify_ghost"))
		return "chat_ghost"
	if(findtext(path_text, "tgui") || findtext(path_text, "ui_scale") || findtext(path_text, "ntos_theme") || findtext(path_text, "client_view") || findtext(path_text, "preview_scale") || findtext(path_text, "graphics_quality") || findtext(path_text, "statusbar") || findtext(path_text, "screentip") || findtext(path_text, "outline") || findtext(path_text, "exposure") || findtext(path_text, "bloom") || findtext(path_text, "glare") || findtext(path_text, "progress_bar") || findtext(path_text, "nanoui") || findtext(path_text, "credits") || findtext(path_text, "ckey") || findtext(path_text, "show_ready"))
		return "ui_display"
	return "gameplay_other"

/datum/preferences/proc/tgui_build_tabs_static()
	var/list/tabs = list()
	if(!player_setup)
		return tabs
	for(var/datum/category_group/player_setup_category/group as anything in player_setup.categories)
		tabs += list(list(
			"id" = tgui_category_id(group),
			"name" = group.name,
		))
	return tabs

/datum/preferences/proc/tgui_build_slots_data()
	var/list/all_slots = list()
	for(var/i in 1 to config.character_slots)
		var/slot_name = slot_names ? slot_names[get_slot_key(i)] : null
		var/is_active = FALSE
		for(var/datum/preferences_slot/slot as anything in slot_priority_list)
			if(slot.slot == i)
				is_active = TRUE
				break
		all_slots += list(list(
			"index" = i,
			"name" = slot_name || "Character [i]",
			"current" = (i == default_slot),
			"active" = is_active,
		))
	var/list/priority = list()
	for(var/i in 1 to length(slot_priority_list))
		var/datum/preferences_slot/slot = slot_priority_list[i]
		var/slot_name = slot_names ? slot_names[get_slot_key(slot.slot)] : null
		priority += list(list(
			"pos" = i,
			"slot" = slot.slot,
			"name" = slot_name || "Character [slot.slot]",
		))
	return list(
		"currentSlot" = default_slot,
		"slots" = all_slots,
		"priority" = priority,
		"maxQueued" = config.maximum_queued_characters,
	)

/datum/preferences/proc/tgui_build_tweak_desc(datum/gear_tweak/tweak, metadata)
	if(!istype(tweak))
		return null
	var/kind = "info"
	var/label = "Option"
	var/value = ""
	var/color_hex = null
	var/list/options = list()
	var/multiline = FALSE
	var/min_val = null
	var/max_val = null
	if(istype(tweak, /datum/gear_tweak/color))
		var/datum/gear_tweak/color/ct = tweak
		kind = ct.valid_colors ? "list" : "color"
		label = "Color"
		value = "[metadata || ct.get_default()]"
		color_hex = value
		if(ct.valid_colors)
			options = ct.valid_colors.Copy()
	else if(istype(tweak, /datum/gear_tweak/path))
		var/datum/gear_tweak/path/pt = tweak
		kind = "list"
		label = "Type"
		value = "[metadata || pt.get_default()]"
		for(var/pname in pt.valid_paths)
			options += pname
	else if(istype(tweak, /datum/gear_tweak/reagents))
		var/datum/gear_tweak/reagents/rt = tweak
		kind = "list"
		label = "Reagent"
		value = "[metadata || rt.get_default()]"
		options = rt.valid_reagents + list("Random", "None")
	else if(istype(tweak, /datum/gear_tweak/custom_name))
		var/datum/gear_tweak/custom_name/nt = tweak
		kind = nt.valid_custom_names ? "list" : "text"
		label = "Custom Name"
		value = html_decode("[metadata || ""]")
		if(nt.valid_custom_names)
			options = nt.valid_custom_names.Copy()
	else if(istype(tweak, /datum/gear_tweak/custom_desc))
		var/datum/gear_tweak/custom_desc/dt = tweak
		kind = dt.valid_custom_desc ? "list" : "text"
		multiline = !dt.valid_custom_desc
		label = "Custom Description"
		value = html_decode("[metadata || ""]")
		if(dt.valid_custom_desc)
			options = dt.valid_custom_desc.Copy()
	else if(istype(tweak, /datum/gear_tweak/custom_var))
		var/datum/gear_tweak/custom_var/cv = tweak
		label = cv.input_title || "Value"
		value = html_decode("[metadata || ""]")
		if(length(cv.valid_list_options))
			kind = "list"
			options = cv.valid_list_options.Copy()
		else if(cv.input_method == TYPE_PROC_REF(/datum/gear_tweak/custom_var, InputNum))
			kind = "number"
			min_val = cv.min_input_value
			max_val = cv.max_input_value
		else if(cv.input_method == TYPE_PROC_REF(/datum/gear_tweak/custom_var, InputMessage))
			kind = "text"
			multiline = TRUE
		else
			kind = "text"
	else if(istype(tweak, /datum/gear_tweak/contents))
		kind = "server"
		label = "Contents"
		value = tgui_strip_html_plain(tweak.get_contents(metadata))
	else
		kind = "server"
		label = "Configure"
		value = tgui_strip_html_plain(tweak.get_contents(metadata))
	return list(
		"ref" = "\ref[tweak]",
		"key" = "[tweak]",
		"kind" = kind,
		"label" = label,
		"value" = value,
		"color" = color_hex,
		"options" = options,
		"multiline" = multiline,
		"min" = min_val,
		"max" = max_val,
		"display" = tgui_strip_html_plain(tweak.get_contents(metadata)),
	)

/datum/preferences/proc/tgui_build_physical_data(mob/user)
	var/singleton/species/mob_species = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]
	var/flags = mob_species ? mob_species.appearance_flags : 0

	var/list/descriptors = list()
	if(mob_species && length(body_descriptors))
		for(var/entry in body_descriptors)
			var/datum/mob_descriptor/desc = mob_species.descriptors[entry]
			if(!desc)
				continue
			descriptors += list(list(
				"id" = entry,
				"label" = capitalize(desc.chargen_label),
				"value" = body_descriptors[entry],
				"display" = desc.get_standalone_value_descriptor(body_descriptors[entry]),
			))

	var/list/markings = list()
	for(var/marking in body_markings)
		var/datum/sprite_accessory/marking/instance = GLOB.body_marking_styles_list[marking]
		markings += list(list(
			"name" = marking,
			"canColor" = !!(instance && instance.do_coloration == DO_COLORATION_USER),
			"color" = body_markings[marking] || "#000000",
		))

	var/list/alt_organs = list()
	for(var/part in organ_data)
		var/status = organ_data[part]
		var/organ_name = tgui_bp_label(part)
		switch(status)
			if("amputated")
				alt_organs += "Amputated [organ_name]"
			if("mechanical")
				alt_organs += "[part == BP_BRAIN ? "Positronic" : "Synthetic"] [organ_name]"
			if("cyborg")
				var/datum/robolimb/limb = basic_robolimb
				if(rlimb_data[part] && all_robolimbs[rlimb_data[part]])
					limb = all_robolimbs[rlimb_data[part]]
				alt_organs += "[limb.company] [organ_name] prosthesis"
			if("assisted")
				switch(part)
					if(BP_HEART)
						alt_organs += "Pacemaker-assisted [organ_name]"
					if("voicebox")
						alt_organs += "Surgically altered [organ_name]"
					if(BP_EYES)
						alt_organs += "Retinal overlayed [organ_name]"
					if(BP_BRAIN)
						alt_organs += "Machine-interface [organ_name]"
					else
						alt_organs += "Mechanically assisted [organ_name]"

	var/list/traits = list()
	for(var/picked_type as anything in picked_traits)
		var/singleton/trait/picked = GET_SINGLETON(picked_type)
		if(!istype(picked))
			continue
		if(length(picked.metaoptions))
			var/list/metaoptions = picked_traits[picked_type]
			for(var/option as anything in metaoptions)
				var/sev = metaoptions[option]
				if(isnull(sev))
					continue
				var/opt_name = "[option]"
				if(ispath(option, /datum/reagent))
					var/datum/reagent/reagent_path = option
					opt_name = initial(reagent_path.name)
				traits += list(list(
					"label" = "[picked.name] [opt_name] [LetterizeSeverity(sev)]",
					"desc" = tgui_strip_html_plain(picked.description),
				))
		else
			var/sev = picked_traits[picked_type]
			if(isnull(sev))
				continue
			traits += list(list(
				"label" = "[picked.name] [LetterizeSeverity(sev)]",
				"desc" = tgui_strip_html_plain(picked.description),
			))

	var/list/race_traits = list()
	for(var/tname in mod_traits)
		var/datum/mod_trait/mt = GLOB.all_mod_traits[tname]
		if(!mt)
			continue
		race_traits += list(list(
			"name" = mt.name,
			"desc" = tgui_strip_html_plain(mt.description),
		))

	var/datum/category_item/player_setup_item/physical/equipment/equip_item = tgui_get_setup_item(/datum/category_item/player_setup_item/physical/equipment)
	var/list/underwear_list = list()
	for(var/datum/category_group/underwear/uwc in GLOB.underwear.categories)
		var/item_name = (all_underwear && all_underwear[uwc.name]) ? all_underwear[uwc.name] : "None"
		var/list/tweak_list = list()
		var/datum/category_item/underwear/uwi = uwc.items_by_name[item_name]
		if(uwi && equip_item)
			for(var/datum/gear_tweak/gt in uwi.tweaks)
				tweak_list += list(tgui_build_tweak_desc(gt, equip_item.get_underwear_metadata(uwc.name, gt)))
		underwear_list += list(list(
			"category" = uwc.name,
			"value" = item_name,
			"tweaks" = tweak_list,
		))

	var/list/bp_tweaks = list()
	if(backpack && equip_item)
		for(var/datum/backpack_tweak/bt in backpack.tweaks)
			var/meta = equip_item.get_backpack_metadata(backpack, bt)
			bp_tweaks += list(list(
				"ref" = "\ref[bt]",
				"display" = tgui_strip_html_plain(bt.get_ui_content(meta)),
			))

	var/list/flavor_summary = list()
	for(var/fkey in list("general", "head", "face", "eyes", "torso", "arms", "hands", "legs", "feet"))
		flavor_summary += list(list(
			"key" = fkey,
			"label" = (fkey == "torso") ? "Body" : capitalize(fkey),
			"value" = html_decode(flavor_texts[fkey] || ""),
		))

	var/list/robot_flavor = list(list(
		"key" = "Default",
		"value" = html_decode(flavour_texts_robot["Default"] || ""),
	))
	for(var/module in SSrobots.all_module_names)
		robot_flavor += list(list(
			"key" = module,
			"value" = html_decode(flavour_texts_robot[module] || ""),
		))

	var/shifts = 0
	var/saved_at = null
	if(islist(character_persist_snapshot))
		shifts = character_persist_num(character_persist_snapshot["shifts_survived"])
		saved_at = character_persist_snapshot["saved_at"]

	return list(
		"name" = real_name,
		"species" = mob_species ? mob_species.name : species,
		"gender" = gender,
		"pronouns" = pronouns,
		"age" = age,
		"minAge" = mob_species ? mob_species.min_age : 18,
		"maxAge" = mob_species ? mob_species.max_age : 100,
		"bloodType" = b_type,
		"glasses" = !!(disabilities & NEARSIGHTED),
		"descriptors" = descriptors,
		"hasEyeColor" = !!(flags & SPECIES_APPEARANCE_HAS_EYE_COLOR),
		"eyeColor" = eye_color,
		"hasHair" = mob_species ? (length(mob_species.get_hair_styles()) > 1) : FALSE,
		"hasHairColor" = !!(flags & SPECIES_APPEARANCE_HAS_HAIR_COLOR),
		"hairStyle" = head_hair_style,
		"hairColor" = head_hair_color,
		"hasFacialHair" = mob_species ? (length(mob_species.get_facial_hair_styles(gender)) > 1) : FALSE,
		"facialStyle" = facial_hair_style,
		"facialColor" = facial_hair_color,
		"hasBaseSkin" = !!(flags & SPECIES_APPEARANCE_HAS_BASE_SKIN_COLOURS),
		"baseSkin" = base_skin,
		"hasSkinColor" = !!(flags & SPECIES_APPEARANCE_HAS_SKIN_COLOR),
		"skinColor" = skin_color,
		"hasSkinTone" = !!(flags & SPECIES_APPEARANCE_HAS_A_SKIN_TONE),
		"skinTone" = (-skin_tone) + 35,
		"maxSkinTone" = mob_species ? mob_species.max_skin_tone() : 220,
		"markings" = markings,
		"altOrgans" = alt_organs,
		"traits" = traits,
		"raceTraits" = race_traits,
		"underwear" = underwear_list,
		"backpack" = backpack ? backpack.name : "Default",
		"backpackTweaks" = bp_tweaks,
		"sensorSetting" = sensor_setting,
		"sensorsLocked" = !!sensors_locked,
		"flavor" = flavor_summary,
		"robotFlavor" = robot_flavor,
		"oocNotes" = html_decode(metadata || ""),
		"persistEnabled" = !!character_persist,
		"persistMedAutofill" = !!character_persist_med_autofill,
		"persistLocked" = !!character_persist_is_locked(),
		"persistHelp" = !!tgui_persist_help,
		"medHelp" = !!tgui_med_help,
		"persistShifts" = shifts,
		"persistPay" = shifts * CHARACTER_PERSIST_SHIFT_PAY,
		"persistSavedAt" = saved_at,
		"chatColor" = chat_color || null,
	)

/datum/preferences/proc/tgui_build_background_data(mob/user)
	var/list/tokens = list()
	for(var/tag in list(TAG_CULTURE, TAG_HOMEWORLD, TAG_FACTION, TAG_RELIGION))
		var/val = cultural_info[tag]
		var/singleton/cultural_info/ci = SSculture.get_culture(val)
		tokens += list(list(
			"tag" = tag,
			"label" = tgui_culture_tag_label(tag),
			"value" = val || "Unset",
			"description" = ci ? tgui_strip_html_plain(ci.description) : "",
		))

	var/datum/category_item/player_setup_item/background/languages/lang_item = tgui_get_setup_item(/datum/category_item/player_setup_item/background/languages)
	var/list/langs = list()
	var/remaining = 0
	var/list/avail_langs = list()
	if(lang_item)
		lang_item.sanitize_alt_languages()
		for(var/i in 1 to length(alternate_languages))
			var/lname = alternate_languages[i]
			var/datum/language/ld = all_languages[lname]
			langs += list(list(
				"index" = i,
				"name" = lname,
				"required" = !!lang_item.free_languages[lname],
				"warning" = ld ? tgui_strip_html_plain(ld.warning) : "",
			))
		remaining = max(0, total_languages() - length(alternate_languages))
		var/list/addable = lang_item.allowed_languages - lang_item.free_languages
		for(var/al in addable)
			if(!(al in alternate_languages))
				avail_langs += al

	var/datum/category_item/player_setup_item/background/records/rec_item = tgui_get_setup_item(/datum/category_item/player_setup_item/background/records)
	var/list/email_branches = list()
	if(rec_item)
		var/list/branches_map = for_each_selected_branch(new /datum/callback(rec_item, TYPE_PROC_REF(/datum/category_item/player_setup_item/background/records, allow_email_branch_check)))
		for(var/bname in branches_map)
			email_branches += list(list(
				"name" = bname,
				"allowed" = !!branches_map[bname],
			))

	var/persist_med_text = null
	if(character_persist_med_locked() && islist(character_persist_snapshot) && character_persist_snapshot["med_record"])
		persist_med_text = character_persist_pencode_to_text(character_persist_snapshot["med_record"])

	return list(
		"tokens" = tokens,
		"languages" = langs,
		"remainingLanguages" = remaining,
		"availableLanguages" = avail_langs,
		"recordsBanned" = !!jobban_isbanned(user, "Records"),
		"records" = list(
			"public" = html_decode(public_record || ""),
			"medical" = html_decode(med_record || ""),
			"employment" = html_decode(gen_record || ""),
			"security" = html_decode(sec_record || ""),
			"memory" = html_decode(memory || ""),
		),
		"persistMedSnapshot" = persist_med_text,
		"showPersistMed" = !!tgui_show_persist_med_record,
		"emailAddr" = email_addr || "",
		"emailPass" = email_pass || "",
		"emailBranches" = email_branches,
	)

/datum/preferences/proc/tgui_build_starmap_info()
	return list(
		"Sol" = list("title" = "Sol System", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Cradle of human civilization and center of the Sol Central Government (~60 billion residents).", "worlds" = "Earth, Mars, Luna, Venus, Ceres, Kuiper Belt, Kuiper Interdust, Pluto"),
		"AlphaCentauri" = list("title" = "Alpha Centauri", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Nearest star system to Sol at 4 light years. Tiamant was humanity's first interstellar colony.", "worlds" = "Tiamant (Quig)"),
		"TauCeti" = list("title" = "Tau Ceti", "faction" = "SCG", "color" = "#4c88c4", "desc" = "One of the best systems to live in human space, anchored by urban Ceti Epsilon.", "worlds" = "Ceti Epsilon"),
		"Helios" = list("title" = "Helios", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Major transit hub with gateway connections to 7 other systems and a strong banking sector.", "worlds" = "Eos"),
		"Galilei" = list("title" = "Galilei System", "faction" = "Neutral", "color" = "#8d9aa6", "desc" = "Neutral border system between SCG and GCC. Site of the Gaia Conflict.", "worlds" = "Gaia"),
		"Nyx" = list("title" = "Nyx", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Home to the only known phoron giant in the galaxy, drawing corporate capital and intrigue.", "worlds" = "Brinkburn, Kaldark, Roanok, Yuklit, Casser"),
		"Gessshire" = list("title" = "Gessshire", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Home of the Lorrimanian Science Directorate and leading cloning technology.", "worlds" = "Lorriman"),
		"Yuklid" = list("title" = "Yuklid", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Binary system with a hot tropical habitable world.", "worlds" = "Yuklid V"),
		"Lordania" = list("title" = "Lordania", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Capital system of the Second Lordanian Republic within the SCG.", "worlds" = "Lordania, Kingston"),
		"Gavil" = list("title" = "Gavil", "faction" = "SCG", "color" = "#4c88c4", "desc" = "G-type star with seven planets; Tersten hosts settled plains while outer worlds hold mines.", "worlds" = "Tersten"),
		"Lucinaer" = list("title" = "Lucinaer", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Binary star system with a desert habitable world.", "worlds" = "Cinu"),
		"Mirania" = list("title" = "Mirania", "faction" = "Independent", "color" = "#8d9aa6", "desc" = "Controlled by a small isolationist human nation.", "worlds" = "Mirania III"),
		"Copernicus" = list("title" = "Copernicus", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Former SCG system that helped found the Frontier Alliance in 2311.", "worlds" = "Iolaus, Brahe"),
		"GCepheus" = list("title" = "Gamma Cephei", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Far frontier SCG system, 45 light years from Earth.", "worlds" = "Tadmor"),
		"IAndromeda" = list("title" = "Upsilon Andromedae", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Border SCG system, 44 light years from Earth.", "worlds" = "Saffar"),
		"XX168" = list("title" = "XX-168", "faction" = "Independent", "color" = "#97a1ad", "desc" = "Home system of the Giant Armored Serpentids.", "worlds" = "Tau-Wilo"),
		"Klaudof" = list("title" = "Klaudof", "faction" = "Neutral", "color" = "#8d9aa6", "desc" = "Hosts both a luxury Gilthari resort world and the medieval Kingdom of Avalon.", "worlds" = "Avalon, Paraiso a Astres"),
		"Typhonia" = list("title" = "Typhonia", "faction" = "SCG", "color" = "#4c88c4", "desc" = "Young colony administered by the SCG.", "worlds" = "KPE-5"),
		"AlKidr" = list("title" = "Al-Kidr", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Unstable one-way gateway from the Terran Commonwealth era.", "worlds" = "Last Stop Station"),
		"Castor" = list("title" = "Castor", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Sparsely populated system with a mostly abandoned colony.", "worlds" = "Urim"),
		"Pollux" = list("title" = "Pollux", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Former Commonwealth system with a notable agricultural commune.", "worlds" = "Sunset"),
		"Cor" = list("title" = "Cor", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Frontier hub of cartels, gambling, and contraband near SCG borders.", "worlds" = "Zarkoz"),
		"Senavus" = list("title" = "Senavus", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Site of a mysterious planet under study by the SCG Expeditionary Corps.", "worlds" = "Maxima / E-14b"),
		"Porrima" = list("title" = "Porrima", "faction" = "Frontier Alliance", "color" = "#4b8f68", "desc" = "Oceanic resort world drawing tourists across the galaxy.", "worlds" = "Kadze"),
		"Locutus" = list("title" = "Locutus", "faction" = "Destination", "color" = "#9ca8b6", "desc" = "Final destination of the NSV Sierra expedition.", "worlds" = ""),
		"Phiros" = list("title" = "Phiros", "faction" = "Independent", "color" = "#8d9aa6", "desc" = "Ruins of an ancient civilization controlled by the Tartessos Science Directorate.", "worlds" = "Tartessos"),
		"Gilgamesh" = list("title" = "Gilgamesh", "faction" = "GCC", "color" = "#b55454", "desc" = "Capital of the Gilgamesh Colonial Confederation (~40 billion residents).", "worlds" = "Terra, Novaya Zemlya"),
		"Sestris" = list("title" = "Sestris", "faction" = "GCC", "color" = "#b55454", "desc" = "Part of the Sestris-Bratis Union; Amelia maintains an isolationist policy.", "worlds" = "Amelia"),
		"Bratis" = list("title" = "Bratis", "faction" = "GCC", "color" = "#b55454", "desc" = "Formally equal partner in the Sestris-Bratis Union, politically tied to Sestris.", "worlds" = "Sevua (shared pool: Amelia)"),
		"Ursa" = list("title" = "Ursa", "faction" = "Independent", "color" = "#8d9aa6", "desc" = "Magnar Republic seeks entry into the GCC despite repeated refusals.", "worlds" = "Magnitka"),
		"Denebola" = list("title" = "Denebola", "faction" = "GCC", "color" = "#b55454", "desc" = "Arid world of Valy contested strategically between GCC and Lordania.", "worlds" = "Valy"),
		"Tyannani" = list("title" = "Tyannani", "faction" = "GCC", "color" = "#b55454", "desc" = "Capital of the Confederate Systems of Lordania, filled with orbital habitats.", "worlds" = "Penglai"),
		"Visser" = list("title" = "Visser", "faction" = "GCC", "color" = "#b55454", "desc" = "Technocratic world governed by a benevolent AI in Visser City.", "worlds" = "Providence"),
		"Altair" = list("title" = "Altair", "faction" = "GCC", "color" = "#b55454", "desc" = "GCC transit hub system.", "worlds" = "Qabil"),
		"Chardaan" = list("title" = "Chardaan", "faction" = "GCC", "color" = "#b55454", "desc" = "Triple-star system anchored by a major mining colony on volcanic Chard.", "worlds" = "Chard"),
		"Kernel" = list("title" = "Kernel", "faction" = "Positronic Union", "color" = "#4ca172", "desc" = "Sole system controlled by the Positronic Union.", "worlds" = "Root"),
		"QerrValis" = list("title" = "Qerr'Valis", "faction" = "Skrellian Empire", "color" = "#b4ab52", "desc" = "Skrell home system and the oldest surviving interstellar state (~90 billion residents).", "worlds" = "Qerrbalak"),
		"QoaLo" = list("title" = "Qoa'lo", "faction" = "Skrellian Empire", "color" = "#b4ab52", "desc" = "Skrell city-states heavily influenced by SCG trade.", "worlds" = "Mi'tor'qi"),
		"HarrKelm" = list("title" = "Harr'Kelm", "faction" = "Skrellian Empire", "color" = "#b4ab52", "desc" = "Industrial hub rich in diamond deposits.", "worlds" = "Talamira"),
		"ZamsiinIr" = list("title" = "Zamsiin-Ir", "faction" = "Tajara", "color" = "#8672b8", "desc" = "Capital system of the Adhomai Commonwealth (~13.7 billion residents).", "worlds" = "Ahdomai"),
		"SiirahnIr" = list("title" = "Sii'rahn-Ir", "faction" = "Tajara", "color" = "#8672b8", "desc" = "Second inhabited Tajara system, centered on oceanic Sanu'khan-Zar.", "worlds" = "Sanu'khan-Zar (shared pool: Ahdomai)"),
		"UzoEsa" = list("title" = "Uzo-Esa", "faction" = "Unathi", "color" = "#7f9e52", "desc" = "Unathi home system containing Moghes and Ouere.", "worlds" = "Moghes, Ouere"),
		"Vox" = list("title" = "Vox Territory", "faction" = "Vox", "color" = "#bf7b42", "desc" = "Nomadic shoal-ships engaged in raiding and artifact trade.", "worlds" = "Ark-Dweller, Shroud-Dweller, Ship-Dweller"),
		"ANeech" = list("title" = "A'Neech", "faction" = "Resomi", "color" = "#97a1ad", "desc" = "Capital of the Sirisai Empire, shrouded in secrecy.", "worlds" = "Birdcage (Colchis Habitat), Eremus, Asranda, Zer'een (Saveel)"),
		"Sierra" = list("title" = "NSV Sierra", "faction" = "SCG Research Vessel", "color" = "#6a90b8", "desc" = "Research and expedition vessel.", "worlds" = ""),
	)

/datum/preferences/proc/tgui_build_starmap_dynamic()
	var/datum/category_item/player_setup_item/background/starmap/sm_item = tgui_get_setup_item(/datum/category_item/player_setup_item/background/starmap)
	var/list/avail_hw = sm_item ? sm_item.get_available_homeworlds() : list()
	var/list/avail_sys = sm_item ? sm_item.get_available_systems() : list()
	var/list/planets = list()
	var/cur_home = cultural_info[TAG_HOMEWORLD] || ""
	var/cur_system = ""
	ensure_starmap_homeworld_map()
	if(STARMAP_HOMEWORLD_MAP)
		for(var/sys_key in avail_sys)
			var/list/reach = STARMAP_HOMEWORLD_MAP[sys_key] & avail_hw
			if(length(reach))
				planets[sys_key] = reach
			if(cur_home && (cur_home in STARMAP_HOMEWORLD_MAP[sys_key]))
				cur_system = sys_key
	return list(
		"currentHomeworld" = cur_home,
		"currentSystem" = cur_system,
		"availableSystems" = avail_sys,
		"planetsBySystem" = planets,
	)

/datum/preferences/proc/tgui_build_occupation_data(mob/user)
	var/singleton/species/S = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]
	var/bodytype = S ? S.get_bodytype() : "human"
	var/list/maps_out = list()
	if(!SSmapping || !SSjobs.job_lists_by_map_name)
		return list("maps" = maps_out, "alternateOption" = alternate_option)

	for(var/job_map in SSjobs.job_lists_by_map_name)
		var/list/map_data = SSjobs.job_lists_by_map_name[job_map]
		if(isnull(hiding_maps[job_map]))
			hiding_maps[job_map] = map_data["default_to_hidden"]
		var/list/jobs_out = list()
		var/list/map_job_list = map_data["jobs"]
		for(var/datum/job/job as anything in map_job_list)
			var/branch_name = ""
			var/branch_full = ""
			var/branch_multi = FALSE
			var/rank_name = ""
			var/rank_full = ""
			var/rank_multi = FALSE
			var/list/branch_rank = job.allowed_branches ? job.get_branch_rank(S) : GLOB.mil_branches.spawn_branches(S)
			if(GLOB.using_map && (GLOB.using_map.flags & MAP_HAS_BRANCH) && LAZYLEN(branch_rank))
				var/datum/mil_branch/player_branch = GLOB.mil_branches.get_branch(branches[job.title])
				if(player_branch)
					branch_name = player_branch.name_short || player_branch.name
					branch_full = player_branch.name
					branch_multi = (LAZYLEN(branch_rank) > 1)
					var/list/ranks_avail = branch_rank[player_branch.name] || GLOB.mil_branches.spawn_ranks(player_branch.name, S)
					if(LAZYLEN(ranks_avail))
						var/datum/mil_rank/player_rank = GLOB.mil_branches.get_rank(player_branch.name, ranks[job.title])
						if(player_rank)
							rank_name = player_rank.name_short || player_rank.name
							rank_full = player_rank.name
							rank_multi = (LAZYLEN(ranks_avail) > 1)

			var/bad_msg = ""
			if(job.total_positions == 0 && job.spawn_positions == 0)
				bad_msg = "UNAVAILABLE"
			else if(jobban_isbanned(user, job.title))
				bad_msg = "BANNED"
			else if(!job.is_species_whitelist_allowed(user.client))
				bad_msg = "WHITELIST ([job.use_species_whitelist])"
			else if(!job.player_old_enough(user.client))
				bad_msg = "IN [job.available_in_days(user.client)] DAYS"
			else if(LAZYACCESS(job.minimum_character_age, bodytype) && (age < job.minimum_character_age[bodytype]))
				bad_msg = "MIN AGE [job.minimum_character_age[bodytype]]"
			else if(!job.is_species_allowed(S))
				bad_msg = "SPECIES RESTRICTED"
			else if(!S.check_background(job, src))
				bad_msg = "BACKGROUND RESTRICTED"
			else if(GAME_STATE == RUNLEVEL_GAME && job.late_joinable == FALSE)
				bad_msg = "LATEJOIN RESTRICTED"

			var/level = TGUI_JOB_LEVEL_NEVER
			if(job_high == job.title)
				level = TGUI_JOB_LEVEL_HIGH
			else if(job.title in job_medium)
				level = TGUI_JOB_LEVEL_MEDIUM
			else if(job.title in job_low)
				level = TGUI_JOB_LEVEL_LOW

			var/is_assistant = (job.title == GLOB.using_map.default_assistant_title)
			var/assistant_active = (GLOB.using_map.default_assistant_title in job_low) && !is_assistant
			var/needs_skills = !!(points_by_job[job] && (!job.available_by_default || level != TGUI_JOB_LEVEL_NEVER))

			jobs_out += list(list(
				"title" = job.title,
				"displayTitle" = GetPlayerAltTitle(job),
				"hasAltTitles" = !!length(job.alt_titles),
				"isHead" = !!((job.title in SSjobs.titles_by_department(COM)) || (job.title == "AI")),
				"color" = job.selection_color || "#2a303c",
				"branch" = branch_name || "-",
				"branchFull" = branch_full,
				"branchEditable" = branch_multi,
				"rank" = rank_name || "-",
				"rankFull" = rank_full,
				"rankEditable" = rank_multi,
				"badMessage" = bad_msg,
				"assistantDimmed" = assistant_active,
				"isAssistant" = is_assistant,
				"availableByDefault" = !!job.available_by_default,
				"level" = level,
				"needsSkills" = needs_skills,
				"skillPoints" = points_by_job[job] || 0,
				"desc" = tgui_strip_html_plain(job.get_description_blurb()),
			))

		maps_out += list(list(
			"name" = job_map,
			"label" = capitalize(job_map),
			"hidden" = !!hiding_maps[job_map],
			"jobs" = jobs_out,
		))

	return list(
		"maps" = maps_out,
		"alternateOption" = alternate_option,
	)

/datum/preferences/proc/tgui_build_skill_row(datum/job/job, singleton/hierarchy/skill/skill, is_perk = FALSE)
	var/min_lvl = get_min_skill(job, skill)
	var/max_lvl = get_max_skill(job, skill)
	var/alloc = (job in skills_allocated) ? skills_allocated[job] : null
	var/cur_lvl = min_lvl + (alloc && alloc[skill] ? alloc[skill] : 0)
	var/cur_spent = get_level_cost(job, skill, cur_lvl)
	var/points_rem = points_by_job[job] || 0
	var/prereq_ok = !!check_skill_prerequisites(job, skill)
	var/list/prereqs = list()
	if(islist(skill.prerequisites))
		for(var/skill_type in skill.prerequisites)
			var/singleton/hierarchy/skill/req = GET_SINGLETON(skill_type)
			if(!istype(req))
				continue
			var/req_lvl = skill.prerequisites[skill_type]
			var/req_alloc = (alloc && alloc[req]) ? alloc[req] : 0
			var/req_cur = get_min_skill(job, req) + req_alloc
			var/req_lvl_name = (req_lvl >= 1 && req_lvl <= length(req.levels)) ? req.levels[req_lvl] : "[req_lvl]"
			prereqs += list(list(
				"ref" = "\ref[req]",
				"name" = req.name,
				"level" = req_lvl,
				"levelName" = req_lvl_name,
				"met" = (req_cur >= req_lvl),
			))
	var/list/buttons = list()
	for(var/eff in 1 to length(skill.levels))
		var/lvl_name = skill.levels[eff]
		var/lvl_cost = skill.get_cost(eff)
		var/path_delta = get_level_cost(job, skill, eff) - cur_spent
		var/state = "selectable"
		if(eff < min_lvl)
			state = "below_min"
		else if(eff == cur_lvl)
			state = "current"
		else if(!prereq_ok)
			state = "prereq_locked"
		else if(eff < cur_lvl)
			state = "below_current"
		else if(eff > max_lvl)
			state = "role_locked"
		else if(path_delta > points_rem)
			state = "too_expensive"
		buttons += list(list(
			"level" = eff,
			"label" = lvl_name,
			"cost" = lvl_cost,
			"pathDelta" = path_delta,
			"state" = state,
			"isMin" = (eff == min_lvl),
			"isCurrent" = (eff == cur_lvl),
			"clickable" = (prereq_ok && (state == "below_current" || state == "selectable")),
		))
	var/list/level_descs = list()
	for(var/i in 1 to length(skill.levels))
		var/lname = skill.levels[i]
		level_descs += list(list(
			"level" = i,
			"name" = lname,
			"cost" = skill.get_cost(i),
			"desc" = tgui_strip_html_plain(skill.levels[lname]),
		))
	var/parent_ref = is_perk && istype(skill.parent, /singleton/hierarchy/skill) ? "\ref[skill.parent]" : null
	return list(
		"ref" = "\ref[skill]",
		"parentRef" = parent_ref,
		"name" = skill.name,
		"isPerk" = is_perk,
		"minLevel" = min_lvl,
		"maxLevel" = max_lvl,
		"currentLevel" = cur_lvl,
		"spent" = get_spent_points(job, skill),
		"prereqOk" = prereq_ok,
		"prereqs" = prereqs,
		"desc" = tgui_strip_html_plain(skill.desc),
		"levelDescs" = level_descs,
		"buttons" = buttons,
	)

/datum/preferences/proc/tgui_build_skill_modal_data(job_title)
	var/datum/job/job = SSjobs.get_by_title(job_title, TRUE)
	if(!istype(job))
		return null
	var/singleton/hierarchy/skill/root = GET_SINGLETON(/singleton/hierarchy/skill)
	var/list/categories = list()
	var/total_spent = 0
	for(var/singleton/hierarchy/skill/cat as anything in root.children)
		var/list/rows = list()
		for(var/singleton/hierarchy/skill/S as anything in cat.children)
			var/list/row_data = tgui_build_skill_row(job, S, FALSE)
			total_spent += row_data["spent"]
			rows += list(row_data)
			for(var/singleton/hierarchy/skill/perk as anything in S.children)
				var/list/perk_data = tgui_build_skill_row(job, perk, TRUE)
				total_spent += perk_data["spent"]
				rows += list(perk_data)
		categories += list(list(
			"name" = cat.name,
			"rows" = rows,
		))
	var/points_rem = points_by_job[job] || 0
	return list(
		"jobTitle" = job.title,
		"pointsRemaining" = points_rem,
		"totalPoints" = points_rem + total_spent,
		"categories" = categories,
	)

/datum/preferences/proc/tgui_build_roles_data(mob/user)
	var/list/roles = list()
	var/list/all_antags = GLOB.all_antag_types_
	for(var/antag_type in all_antags)
		var/datum/antagonist/antag = all_antags[antag_type]
		var/banned = jobban_isbanned(user, antag.id) || (antag.id == MODE_MALFUNCTION && jobban_isbanned(user, "AI"))
		var/pref_lvl = "never"
		if(antag.id in be_special_role)
			pref_lvl = "high"
		else if(antag.id in may_be_special_role)
			pref_lvl = "low"
		roles += list(list(
			"id" = antag.id,
			"name" = antag.role_text,
			"banned" = !!banned,
			"level" = pref_lvl,
		))

	var/datum/category_item/player_setup_item/antagonism/basic/antag_item = tgui_get_setup_item(/datum/category_item/player_setup_item/antagonism/basic)
	var/list/sources = list()
	for(var/singleton/uplink_source/us as anything in uplink_sources)
		sources += list(list(
			"name" = us.name,
			"desc" = tgui_strip_html_plain(us.desc),
		))
	var/list/available_sources = list()
	if(antag_item)
		for(var/sname in antag_item.uplink_sources_by_name)
			var/singleton/uplink_source/us = antag_item.uplink_sources_by_name[sname]
			if(us && !(us in uplink_sources))
				available_sources += list(list(
					"name" = us.name,
					"desc" = tgui_strip_html_plain(us.desc),
				))

	return list(
		"roles" = roles,
		"pai" = !!(BE_PAI in be_special_role),
		"uplinkSources" = sources,
		"availableSources" = available_sources,
		"recordsBanned" = !!jobban_isbanned(user, "Records"),
		"exploitable" = html_decode(exploit_record || ""),
	)

/datum/preferences/proc/tgui_build_robolimb_card(datum/robolimb/R, list/parts)
	var/list/armor = list()
	if(R.armor)
		var/list/armor_types = list(
			"melee" = "Melee",
			"bullet" = "Bullet",
			"laser" = "Laser",
			"energy" = "Energy",
			"bomb" = "Explosive",
			"bio" = "Bio",
			"rad" = "Radiation",
		)
		for(var/key in armor_types)
			armor += list(list(
				"label" = armor_types[key],
				"value" = R.armor[key] || 0,
			))
	var/cool_val = R.coolingefficiency ? R.coolingefficiency : 0.5
	var/cool_text = "Very Poor"
	var/cool_tone = "bad"
	if(cool_val <= 0.35)
		cool_text = "Excellent"
		cool_tone = "good"
	else if(cool_val <= 0.55)
		cool_text = "Good"
		cool_tone = "good"
	else if(cool_val <= 0.75)
		cool_text = "Moderate"
		cool_tone = "average"
	else if(cool_val <= 1.0)
		cool_text = "Poor"
		cool_tone = "average"

	var/list/part_names = list()
	for(var/bp in parts)
		part_names += tgui_bp_label(bp)

	return list(
		"company" = R.company,
		"parts" = jointext(part_names, ", "),
		"desc" = tgui_strip_html_plain(R.desc),
		"armor" = armor,
		"speedMod" = R.speed_modifier || 0,
		"coolingText" = cool_text,
		"coolingTone" = cool_tone,
		"siemens" = R.siemens_coefficient || 0,
		"durability" = R.addmax_damage || 0,
		"noEyes" = !R.has_eyes,
		"canEat" = !!R.can_eat,
		"synthSkin" = !!(R.skintone || R.have_synth_skin),
		"hasScreen" = !!R.has_screen,
		"feelsPain" = !!R.can_feel_pain,
	)

/datum/preferences/proc/tgui_build_cybernetics_data(mob/user)
	var/list/mfr_to_parts = list()
	for(var/bp in rlimb_data)
		var/mfr = rlimb_data[bp]
		if(!mfr)
			continue
		if(!(mfr in mfr_to_parts))
			mfr_to_parts[mfr] = list()
		mfr_to_parts[mfr] += bp

	var/list/cards = list()
	for(var/mfr in mfr_to_parts)
		var/datum/robolimb/R = all_robolimbs[mfr]
		if(R)
			cards += list(tgui_build_robolimb_card(R, mfr_to_parts[mfr]))

	var/list/parts = list()
	for(var/bp in list(BP_HEAD, BP_L_ARM, BP_CHEST, BP_R_ARM, BP_L_HAND, BP_R_HAND, BP_GROIN, BP_L_LEG, BP_R_LEG, BP_L_FOOT, BP_R_FOOT, BP_HEART, BP_EYES, BP_LUNGS, BP_LIVER, BP_KIDNEYS, BP_STOMACH))
		parts[bp] = list(
			"state" = organ_data[bp] || "normal",
			"mfr" = (organ_data[bp] == "cyborg" && rlimb_data[bp]) ? rlimb_data[bp] : null,
		)

	var/datum/category_item/player_setup_item/cyberware/gear_augments/aug_item = tgui_get_setup_item(/datum/category_item/player_setup_item/cyberware/gear_augments)
	var/total_cost = 0
	var/aug_cost = 0
	var/list/selected_augs = list()
	var/list/region_keys = list("HEAD", "TORSO", "ARM", "HAND", "GROIN", "LEG", "FOOT")
	var/list/slot_gear = (islist(gear_list) && gear_slot >= 1 && gear_slot <= length(gear_list) && islist(gear_list[gear_slot])) ? gear_list[gear_slot] : list()
	for(var/gear_name in slot_gear)
		var/datum/gear/G = gear_datums[gear_name]
		if(!G)
			continue
		total_cost += G.cost
		if(istype(G, /datum/gear/augment))
			aug_cost += G.cost
			var/matched_region = null
			if(aug_item)
				var/g_flags = aug_item.get_gear_aug_slots(G)
				for(var/rkey in region_keys)
					if(g_flags & aug_item.region_to_flags(rkey))
						matched_region = rkey
						break
			selected_augs += list(list(
				"name" = G.display_name,
				"cost" = G.cost,
				"region" = matched_region,
			))

	var/list/region_has = list()
	var/list/region_augs = list()
	var/list/jobs = selected_jobs_list()
	if(aug_item)
		for(var/rkey in region_keys)
			var/flags = aug_item.region_to_flags(rkey)
			region_has[rkey] = !!aug_item.region_has_selection(flags)
		if(tgui_selected_aug_region)
			var/sel_flags = aug_item.region_to_flags(tgui_selected_aug_region)
			for(var/gear_name in gear_datums)
				var/datum/gear/augment/G = gear_datums[gear_name]
				if(!istype(G) || !(aug_item.get_gear_aug_slots(G) & sel_flags))
					continue
				var/ticked = (G.display_name in slot_gear)
				var/list/job_checks = list()
				var/any_job_ok = !length(G.allowed_roles)
				if(length(G.allowed_roles))
					if(length(jobs))
						for(var/datum/job/J as anything in jobs)
							var/ok = (J.type in G.allowed_roles)
							if(ok)
								any_job_ok = TRUE
							job_checks += list(list("title" = J.title, "ok" = ok))
					else
						any_job_ok = TRUE
						for(var/jtype in G.allowed_roles)
							var/datum/job/J = SSjobs.get_by_path(jtype)
							if(J)
								job_checks += list(list("title" = J.title, "ok" = null))
				var/list/tweaks = list()
				if(ticked && length(G.gear_tweaks))
					for(var/datum/gear_tweak/gt in G.gear_tweaks)
						tweaks += list(tgui_build_tweak_desc(gt, aug_item.get_aug_tweak_metadata(G, gt)))
				region_augs += list(list(
					"name" = G.display_name,
					"cost" = G.cost,
					"desc" = tgui_strip_html_plain(G.description),
					"ticked" = ticked,
					"jobOk" = any_job_ok,
					"jobChecks" = job_checks,
					"tweaks" = tweaks,
				))

	return list(
		"cards" = cards,
		"parts" = parts,
		"loadoutSlot" = gear_slot,
		"maxLoadoutSlots" = config.loadout_slots,
		"totalCost" = total_cost,
		"augCost" = aug_cost,
		"loadoutCost" = total_cost - aug_cost,
		"maxCost" = config.max_gear_cost < INFINITY ? config.max_gear_cost : null,
		"regionHas" = region_has,
		"selectedRegion" = tgui_selected_aug_region,
		"regionAugments" = region_augs,
		"selectedAugments" = selected_augs,
	)

/datum/preferences/proc/tgui_gear_allowed_to_see(datum/gear/G, mob/user)
	if(!istype(G))
		return FALSE
	if(G.whitelisted && user)
		var/wl_ok = FALSE
		for(var/sp in G.whitelisted)
			if(sp == species || is_species_whitelisted(user, sp))
				wl_ok = TRUE
				break
		if(!wl_ok)
			return FALSE
	if(length(G.allowed_roles))
		var/list/jobs = selected_jobs_list()
		if(length(jobs))
			var/role_ok = FALSE
			for(var/datum/job/J as anything in jobs)
				if(J.type in G.allowed_roles)
					role_ok = TRUE
					break
			if(!role_ok)
				return FALSE
	if(length(G.allowed_factions))
		var/singleton/cultural_info/fac = SSculture.get_culture(cultural_info[TAG_FACTION])
		if(!fac || !(fac.name in G.allowed_factions))
			return FALSE
	return TRUE

/datum/preferences/proc/tgui_gear_allowed_to_equip(datum/gear/G, mob/user)
	#ifdef MODPACK_DON_LOADOUT
	if(G.donation_tier && !user?.client?.donator_info?.donation_tier_available(G.donation_tier))
		return FALSE
	#endif
	return TRUE

/datum/preferences/proc/tgui_build_gear_icon(datum/gear/G, list/tweaks_meta, mob/user)
	if(!istype(G) || !G.path)
		return null
	var/datum/gear_data/gd = new(G.path)
	for(var/datum/gear_tweak/gt in G.gear_tweaks)
		gt.tweak_gear_data(tweaks_meta["[gt]"], gd)
	var/atom/movable/virtual_item = new gd.path
	for(var/datum/gear_tweak/gt in G.gear_tweaks)
		gt.tweak_item(user, virtual_item, tweaks_meta["[gt]"])
	var/b64 = tgui_item_icon_base64(virtual_item)
	qdel(virtual_item)
	return b64

/datum/preferences/proc/tgui_build_loadout_data(mob/user)
	var/list/slot_gear = (islist(gear_list) && gear_slot >= 1 && gear_slot <= length(gear_list) && islist(gear_list[gear_slot])) ? gear_list[gear_slot] : list()
	var/total_cost = 0
	for(var/gear_name in slot_gear)
		var/datum/gear/G = gear_datums[gear_name]
		if(G)
			total_cost += G.cost

	var/list/categories = list()
	for(var/cname in loadout_categories)
		var/datum/loadout_category/lc = loadout_categories[cname]
		var/cat_cost = 0
		for(var/gname in lc.gear)
			if(gname in slot_gear)
				var/datum/gear/G = lc.gear[gname]
				if(G)
					cat_cost += G.cost
		categories += list(list(
			"name" = cname,
			"cost" = cat_cost,
		))

	if(!(tgui_loadout_category in loadout_categories) && length(loadout_categories))
		tgui_loadout_category = loadout_categories[1]

	var/list/gears_out = list()
	var/datum/loadout_category/active_lc = loadout_categories[tgui_loadout_category]
	var/datum/category_item/player_setup_item/loadout/loadout_item = tgui_get_setup_item(/datum/category_item/player_setup_item/loadout)
	var/list/valid_choices = loadout_item ? loadout_item.valid_gear_choices() : list()
	if(active_lc)
		for(var/gear_name in active_lc.gear)
			if(!(gear_name in valid_choices))
				continue
			var/datum/gear/G = active_lc.gear[gear_name]
			if(!istype(G) || !G.path)
				continue
			var/don_tier = 0
			#ifdef MODPACK_DON_LOADOUT
			don_tier = G.donation_tier
			if(tgui_loadout_hide_donate && don_tier)
				continue
			#endif
			var/ticked = (G.display_name in slot_gear)
			var/can_see = tgui_gear_allowed_to_see(G, user)
			var/can_equip = tgui_gear_allowed_to_equip(G, user)
			if(tgui_loadout_hide_unavailable && !can_see && !ticked)
				continue
			gears_out += list(list(
				"name" = G.display_name,
				"cost" = G.cost,
				"ticked" = ticked,
				"allowed" = !!can_see,
				"canEquip" = !!can_equip,
				"donationTier" = don_tier,
			))

	var/selected_data = null
	var/datum/gear/sel = tgui_selected_gear_name ? gear_datums[tgui_selected_gear_name] : null
	if(istype(sel))
		var/ticked = (sel.display_name in slot_gear)
		var/list/tweak_meta = ticked ? slot_gear[sel.display_name] : tgui_selected_gear_tweaks
		if(!islist(tweak_meta))
			tweak_meta = list()
		var/list/selected_jobs = selected_jobs_list()

		var/list/role_restr = list()
		for(var/jtype in sel.allowed_roles)
			if(!ispath(jtype, /datum/job))
				continue
			var/datum/job/J = SSjobs.get_by_path(jtype)
			if(J)
				role_restr += list(list("name" = J.title, "ok" = !!(J in selected_jobs)))

		var/list/branch_restr = list()
		if(length(sel.allowed_branches))
			var/list/user_branches = list()
			for(var/datum/job/J as anything in selected_jobs)
				if(branches[J.title])
					user_branches |= branches[J.title]
			for(var/bname in user_branches)
				var/datum/mil_branch/mb = GLOB.mil_branches.get_branch(bname)
				if(mb)
					branch_restr += list(list("name" = mb.name, "ok" = !!(mb.type in sel.allowed_branches)))

		var/list/skill_restr = list()
		if(length(sel.allowed_skills) && loadout_item)
			var/list/req = list()
			for(var/sk in sel.allowed_skills)
				req[GET_SINGLETON(sk)] = sel.allowed_skills[sk]
			var/ok = !!loadout_item.skill_check(selected_jobs, req)
			for(var/singleton/hierarchy/skill/sk_inst as anything in req)
				skill_restr += list(list("name" = "[sk_inst.levels[req[sk_inst]]] [sk_inst.name]", "ok" = ok))

		var/list/faction_restr = list()
		if(length(sel.allowed_factions))
			var/singleton/cultural_info/fac = SSculture.get_culture(cultural_info[TAG_FACTION])
			var/fac_name = fac ? fac.name : "Unset"
			faction_restr += list(list("name" = fac_name, "ok" = !!(fac_name in sel.allowed_factions)))

		var/list/species_restr = list()
		if(sel.whitelisted)
			var/list/wl = islist(sel.whitelisted) ? sel.whitelisted : list(sel.whitelisted)
			for(var/sp in wl)
				species_restr += list(list("name" = sp, "ok" = (species == sp)))

		var/list/tweaks_out = list()
		for(var/datum/gear_tweak/gt in sel.gear_tweaks)
			var/mval = isnull(tweak_meta["[gt]"]) ? gt.get_default() : tweak_meta["[gt]"]
			tweaks_out += list(tgui_build_tweak_desc(gt, mval))

		var/don_tier = 0
		var/trying_on = FALSE
		#ifdef MODPACK_DON_LOADOUT
		don_tier = sel.donation_tier
		trying_on = (trying_on_gear == sel.display_name)
		#endif

		selected_data = list(
			"name" = sel.display_name,
			"icon" = tgui_build_gear_icon(sel, tweak_meta, user),
			"desc" = tgui_strip_html_plain(sel.get_description(tweak_meta)),
			"slot" = sel.slot ? tgui_slot_to_desc(sel.slot) : null,
			"cost" = sel.cost,
			"ticked" = ticked,
			"canSee" = !!tgui_gear_allowed_to_see(sel, user),
			"canEquip" = !!tgui_gear_allowed_to_equip(sel, user),
			"donationTier" = don_tier,
			"tryingOn" = trying_on,
			"roleRestrictions" = role_restr,
			"branchRestrictions" = branch_restr,
			"skillRestrictions" = skill_restr,
			"factionRestrictions" = faction_restr,
			"speciesRestrictions" = species_restr,
			"tweaks" = tweaks_out,
		)

	var/donation_label = "None"
	#ifdef MODPACK_DON_LOADOUT
	donation_label = user?.client?.donator_info?.get_full_donation_tier() || "None"
	#endif

	return list(
		"slot" = gear_slot,
		"maxSlots" = config.loadout_slots,
		"totalCost" = total_cost,
		"maxCost" = config.max_gear_cost < INFINITY ? config.max_gear_cost : null,
		"hideUnavailable" = !!tgui_loadout_hide_unavailable,
		"hideDonate" = !!tgui_loadout_hide_donate,
		"donationTier" = donation_label,
		"categories" = categories,
		"selectedCategory" = tgui_loadout_category,
		"gears" = gears_out,
		"selectedGear" = selected_data,
	)

/datum/preferences/proc/tgui_build_global_data(mob/user)
	var/datum/category_item/player_setup_item/player_global/prefixes/prefix_item = tgui_get_setup_item(/datum/category_item/player_setup_item/player_global/prefixes)
	var/list/prefixes = list()
	if(prefix_item && islist(prefix_item.prefix_by_name))
		for(var/pname in prefix_item.prefix_by_name)
			var/singleton/prefix/pi = prefix_item.prefix_by_name[pname]
			var/cur_key = prefix_keys_by_type[pi.type]
			prefixes += list(list(
				"name" = pi.name,
				"key" = cur_key,
				"defaultKey" = pi.default_key,
				"locked" = !!pi.is_locked,
				"isDefault" = (cur_key == pi.default_key),
			))

	var/datum/category_item/player_setup_item/player_global/pai/pai_item = tgui_get_setup_item(/datum/category_item/player_setup_item/player_global/pai)
	var/pai_data = null
	if(pai_item)
		if(!pai_item.candidate)
			pai_item.candidate = new()
		if(!pai_item.pai_preview)
			pai_item.update_pai_preview(user)
		var/list/chassis_opts = list()
		for(var/ch in GLOB.possible_chassis)
			chassis_opts += ch
		var/list/say_opts = list()
		for(var/sv in GLOB.possible_say_verbs)
			say_opts += sv
		pai_data = list(
			"name" = html_decode(pai_item.candidate.name || ""),
			"description" = html_decode(pai_item.candidate.description || ""),
			"role" = html_decode(pai_item.candidate.role || ""),
			"comments" = html_decode(pai_item.candidate.comments || ""),
			"chassis" = pai_item.candidate.chassis,
			"sayVerb" = pai_item.candidate.say_verb,
			"chassisOptions" = chassis_opts,
			"sayOptions" = say_opts,
			"preview" = pai_item.pai_preview ? icon2base64(pai_item.pai_preview, "pai_[md5("[pai_item.candidate.chassis]_[pai_item.bgstate]")]") : null,
			"bgState" = pai_item.bgstate,
		)

	var/list/prefs_out = list()
	for(var/datum/client_preference/cp as anything in get_client_preferences())
		if(!cp.may_set(user))
			continue
		prefs_out += list(list(
			"key" = cp.key,
			"desc" = cp.description,
			"options" = cp.options.Copy(),
			"value" = user.get_preference_value(cp.key),
			"category" = tgui_pref_category(cp),
		))

	var/list/ui_styles_list = all_ui_styles
	var/list/tooltip_styles_list = all_tooltip_styles
	return list(
		"ui" = list(
			"style" = UI_style,
			"styles" = ui_styles_list.Copy(),
			"color" = UI_style_color,
			"alpha" = UI_style_alpha,
			"tooltipStyle" = tooltip_style,
			"tooltipStyles" = tooltip_styles_list.Copy(),
			"maptextFont" = maptext_font || "",
			"outlinesEnabled" = (user.get_preference_value(/datum/client_preference/atom_outlines) == GLOB.PREF_YES),
			"outlineReachable" = outline_reachable,
			"outlineUnreachable" = outline_unreachable,
			"outlineAlpha" = outline_alpha,
			"canSelectOocColor" = !!can_select_ooc_color(user),
			"oocColor" = ooccolor,
			"oocIsDefault" = (ooccolor == initial(ooccolor)),
			"clientFps" = clientfps,
			"minFps" = CLIENT_MIN_FPS,
			"maxFps" = CLIENT_MAX_FPS,
			"uiScale" = text2num(ui_scale) || 100,
			"windowSize" = text2num(window_size) || 100,
		),
		"prefixes" = prefixes,
		"pai" = pai_data,
		"ignoredPlayers" = islist(ignored_players) ? ignored_players.Copy() : list(),
		"preferences" = prefs_out,
	)

/datum/preferences/proc/tgui_build_laws_data()
	var/singleton/species/mob_species = GLOB.species_by_name[species]
	var/has_posibrain = !!(mob_species && mob_species.has_organ[BP_POSIBRAIN])
	var/list/lawsets = list()
	for(var/law_set_type in subtypesof(/datum/ai_laws))
		var/datum/ai_laws/al = law_set_type
		if(initial(al.shackles))
			lawsets += initial(al.name)
	sortTim(lawsets, GLOBAL_PROC_REF(cmp_text_asc))
	return list(
		"hasPosibrain" = has_posibrain,
		"isShackled" = !!is_shackled,
		"laws" = islist(laws) ? laws.Copy() : list(),
		"lawsets" = lawsets,
	)

/datum/preferences/proc/tgui_build_controls_data()
	var/list/user_binds = list()
	for(var/key in key_bindings)
		for(var/kb_name in key_bindings[key])
			user_binds[kb_name] += list(key)

	var/datum/category_item/player_setup_item/controls/keybindings/kb_item = tgui_get_setup_item(/datum/category_item/player_setup_item/controls/keybindings)
	var/list/categories_map = list()
	for(var/kb_name in global.keybindings_by_name)
		var/datum/keybinding/kb = global.keybindings_by_name[kb_name]
		var/list/bound = user_binds[kb.name] || list()
		var/list/display_keys = list()
		for(var/bkey in bound)
			if(bkey == "None")
				continue
			var/norm = _kbMap_reverse[bkey] ? _kbMap_reverse[bkey] : bkey
			display_keys += list(list(
				"raw" = bkey,
				"label" = kb_item ? kb_item.pretty_keybinding_name(norm) : norm,
			))
		var/list/default_keys = hotkeys ? kb.hotkey_keys : kb.classic_keys
		var/is_default = (bound ~= default_keys) || (!length(display_keys) && (!length(default_keys) || (length(default_keys) == 1 && default_keys[1] == "None")))
		categories_map[kb.category] += list(list(
			"name" = kb.name,
			"fullName" = kb.full_name,
			"desc" = kb.description || "",
			"keys" = display_keys,
			"isDefault" = is_default,
		))

	var/list/categories = list()
	for(var/cname in categories_map)
		categories += list(list(
			"name" = cname,
			"bindings" = categories_map[cname],
		))

	return list(
		"hotkeys" = !!hotkeys,
		"focusChatNag" = !!focus_chat_hotkey_nag,
		"maxKeys" = MAX_KEYS_PER_KEYBIND,
		"categories" = categories,
		"blacklistedKeys" = SSinput.blacklisted_keys,
		"warnKeys" = SSinput.warn_keys,
	)

/datum/preferences/proc/tgui_build_psionics_data(mob/user)
	var/whitelisted = !!whitelist_lookup(SPECIES_PSI, user.ckey)
	if(!whitelisted)
		return list("whitelisted" = FALSE)
	var/species_ok = (species == SPECIES_TAJARA || (species in HUMAN_SPECIES))
	var/datum/category_item/player_setup_item/psionics/abilities/ab_item = tgui_get_setup_item(/datum/category_item/player_setup_item/psionics/abilities)
	if(!psi_abilities)
		sanitize_psi_data()
	if(!islist(psi_disorders))
		sanitize_psi_disorders()

	var/list/faculties = list()
	if(psi_threat_level && species_ok)
		var/max_rank = length(GLOB.psi_level2cost) - 1
		for(var/faculty in GLOB.psi_faculty_names)
			var/list/levels = list()
			for(var/lvl_idx in 1 to length(GLOB.psi_level2cost))
				var/lvl_name = GLOB.psi_level2cost[lvl_idx]
				var/lvl_cost = GLOB.psi_level2cost[lvl_name]
				levels += list(list(
					"index" = lvl_idx,
					"name" = lvl_name,
					"cost" = lvl_cost,
					"current" = (psi_abilities[faculty] == lvl_idx),
					"selectable" = ab_item ? !!ab_item.can_select_level(faculty, lvl_idx) : FALSE,
				))
			var/slots = get_psi_power_slots(faculty)
			var/list/chosen = get_chosen_psi_powers(faculty)
			var/f_idx = GLOB.psi_faculty_names.Find(faculty)
			var/list/powers = list()
			for(var/singleton/psionic_power/power as anything in get_selectable_psi_powers(GLOB.psi_faculty_ids[f_idx]))
				if(power.min_rank > max_rank)
					continue
				var/is_chosen = !!(power in chosen)
				var/can_pick = (!is_chosen && power.min_rank <= get_psi_faculty_rank(faculty) && length(chosen) < slots)
				powers += list(list(
					"id" = power.get_id(),
					"name" = power.name,
					"desc" = tgui_strip_html_plain(power.use_description),
					"required" = GLOB.psi_level2cost[power.min_rank + 1],
					"chosen" = is_chosen,
					"selectable" = (is_chosen || can_pick),
				))
			faculties += list(list(
				"id" = faculty,
				"name" = tgui_psi_faculty_en(faculty),
				"color" = GLOB.psi_faculty2color[faculty],
				"levels" = levels,
				"slotsUsed" = length(chosen),
				"slotsMax" = slots,
				"powers" = powers,
			))

	var/list/disorder_groups = list()
	if(psi_threat_level)
		for(var/group in GLOB.psi_disorder_groups)
			var/current = psi_disorders[group]
			var/list/opts = list()
			for(var/singleton/psi_disorder/D as anything in get_psi_disorders_in_group(group))
				opts += list(list(
					"id" = D.id,
					"name" = D.name,
					"desc" = tgui_strip_html_plain(D.description),
				))
			disorder_groups += list(list(
				"id" = group,
				"name" = tgui_psi_group_en(group),
				"color" = GLOB.psi_disorder_group_colors[group],
				"current" = current,
				"options" = opts,
			))

	return list(
		"whitelisted" = TRUE,
		"threatLevel" = psi_threat_level,
		"openness" = !!psi_openness,
		"speciesAllowed" = species_ok,
		"freePoints" = psi_threat_level ? calculate_free_points() : 0,
		"faculties" = faculties,
		"disorderGroups" = disorder_groups,
		"customName" = html_decode(psi_custom_name || ""),
		"customDesc" = html_decode(psi_custom_desc || ""),
	)

/datum/preferences/proc/tgui_build_picker_data(mob/user, picker_key, extra)
	var/singleton/species/mob_species = GLOB.species_by_name[species] || GLOB.species_by_name[SPECIES_HUMAN]
	switch(picker_key)
		if("species")
			var/list/options = list()
			var/list/seen = list()
			for(var/sname in GLOB.playable_species)
				var/singleton/species/sp = GLOB.species_by_name[sname]
				if(!sp || !sp.name || seen[sp.name])
					continue
				seen[sp.name] = TRUE
				var/allowed = TRUE
				if(!GLOB.skip_allow_lists && !check_rights(R_ADMIN, 0, user) && config.usealienwhitelist)
					if(!(sp.spawn_flags & SPECIES_CAN_JOIN))
						allowed = FALSE
					else if((sp.spawn_flags & SPECIES_IS_WHITELISTED) && !is_alien_whitelisted(user, sp))
						allowed = FALSE
				if(!allowed && extra != "info")
					continue
				options += list(list(
					"value" = sname,
					"label" = sp.name,
					"desc" = tgui_strip_html_plain(sp.description),
					"whitelisted" = !!(sp.spawn_flags & SPECIES_IS_WHITELISTED),
				))
			return list("key" = picker_key, "extra" = extra, "title" = (extra == "info") ? "Species Information" : "Select Species", "options" = options, "current" = species)

		if("hair_style")
			var/list/opts = list()
			if(mob_species)
				for(var/style in mob_species.get_hair_styles())
					opts += style
			return list("key" = picker_key, "title" = "Select Hair Style", "options" = opts, "current" = head_hair_style)

		if("facial_style")
			var/list/opts = list()
			if(mob_species)
				for(var/style in mob_species.get_facial_hair_styles(gender))
					opts += style
			return list("key" = picker_key, "title" = "Select Facial Hair Style", "options" = opts, "current" = facial_hair_style)

		if("gender")
			return list("key" = picker_key, "title" = "Select Bodytype", "options" = mob_species ? mob_species.genders : list(), "current" = gender)

		if("pronouns")
			return list("key" = picker_key, "title" = "Select Pronouns", "options" = mob_species ? mob_species.pronouns : list(), "current" = pronouns)

		if("blood_type")
			return list("key" = picker_key, "title" = "Select Blood Type", "options" = valid_bloodtypes.Copy(), "current" = b_type)

		if("base_skin")
			var/list/opts = list()
			if(mob_species && islist(mob_species.base_skin_colours))
				for(var/k in mob_species.base_skin_colours)
					opts += k
			return list("key" = picker_key, "title" = "Select Base Skin", "options" = opts, "current" = base_skin)

		if("descriptor")
			var/datum/mob_descriptor/desc = mob_species?.descriptors?[extra]
			var/list/opts = list()
			if(desc)
				for(var/label in desc.chargen_value_descriptors)
					opts += list(list("label" = label, "value" = desc.chargen_value_descriptors[label]))
			return list("key" = picker_key, "extra" = extra, "title" = "Select [desc ? capitalize(desc.chargen_label) : extra]", "options" = opts, "current" = body_descriptors[extra])

		if("marking")
			var/list/disallowed = list()
			for(var/mname in body_markings)
				var/datum/sprite_accessory/marking/ms = GLOB.body_marking_styles_list[mname]
				if(ms)
					disallowed |= ms.disallows
			var/list/robo_limbs = list()
			for(var/p in organ_data)
				if(organ_data[p] == "cyborg")
					robo_limbs += p
			var/list/flesh = list()
			var/list/robo = list()
			for(var/mname in GLOB.body_marking_styles_list)
				if(mname in body_markings)
					continue
				var/datum/sprite_accessory/marking/ms = GLOB.body_marking_styles_list[mname]
				if(!ms)
					continue
				if(ms.robo_paints)
					for(var/bp in robo_limbs)
						if(bp in ms.body_parts)
							robo += list(list("value" = mname, "label" = "[mname] ([tgui_bp_label(bp)])", "part" = bp))
					continue
				if(is_type_in_list(ms, disallowed))
					continue
				if(ms.species_allowed && !(mob_species.get_bodytype() in ms.species_allowed))
					continue
				if(ms.subspecies_allowed && !(mob_species.name in ms.subspecies_allowed))
					continue
				flesh += mname
			return list("key" = picker_key, "title" = "Add Body Marking", "flesh" = flesh, "robotic" = robo)

		if("trait")
			var/list/possible = mob_species ? mob_species.get_selectable_traits() : list()
			var/rem_budget = mob_species ? mob_species.trait_budget : 0
			var/list/incompat = list()
			for(var/existing_type as anything in picked_traits)
				var/singleton/trait/et = GET_SINGLETON(existing_type)
				if(!istype(et))
					continue
				incompat |= et.incompatible_traits
				if(length(et.metaoptions))
					var/list/ex_meta = picked_traits[et.type]
					for(var/mo in ex_meta)
						rem_budget -= et.GetCost(mo)
				else
					rem_budget -= et.GetCost()
			var/list/opts = list()
			for(var/tlabel in possible)
				var/singleton/trait/tr = possible[tlabel]
				if(!istype(tr))
					continue
				if(LAZYISIN(incompat, tr.type))
					continue
				var/list/levels = list()
				var/list/plev = tr.levels.Copy()
				if(tr.type in mob_species.traits)
					var/cut = plev.Find(mob_species.traits[tr.type])
					if(cut && cut < length(plev))
						plev.Cut(1, cut + 1)
				for(var/sev in plev)
					levels += list(list("value" = sev, "label" = LetterizeSeverity(sev)))
				var/list/metas = list()
				if(length(tr.metaoptions))
					for(var/atom/mo as anything in tr.metaoptions)
						var/mcost = isnull(tr.metaoptions[mo]) ? tr.budget_cost : tr.metaoptions[mo]
						metas += list(list("value" = "[mo]", "label" = ispath(mo) ? initial(mo.name) : "[mo]", "cost" = mcost))
				opts += list(list(
					"type" = "[tr.type]",
					"name" = tr.name,
					"desc" = tgui_strip_html_plain(tr.description),
					"cost" = tr.GetCost(),
					"prompt" = tr.addprompt || "Select Option",
					"levels" = levels,
					"metaoptions" = metas,
				))
			return list("key" = picker_key, "title" = "Add Trait", "remainingBudget" = rem_budget, "options" = opts)

		if("race_trait")
			var/list/disallowed = list()
			for(var/mname in mod_traits)
				var/datum/mod_trait/mt = GLOB.all_mod_traits[mname]
				if(mt)
					disallowed |= mt.incompatible_traits
			var/list/opts = list()
			for(var/mname in GLOB.all_mod_traits)
				if(mname in mod_traits)
					continue
				var/datum/mod_trait/mt = GLOB.all_mod_traits[mname]
				if(!mt)
					continue
				if(is_type_in_list(mt, disallowed))
					continue
				if(mt.species_allowed && !(mob_species.get_bodytype() in mt.species_allowed))
					continue
				if(mt.subspecies_allowed && !(mob_species.name in mt.subspecies_allowed))
					continue
				opts += list(list("name" = mt.name, "desc" = tgui_strip_html_plain(mt.description)))
			return list("key" = picker_key, "title" = "Add Race-Specific Trait", "options" = opts)

		if("underwear")
			var/datum/category_group/underwear/uwc = GLOB.underwear.categories_by_name[extra]
			var/list/opts = list()
			if(uwc)
				for(var/datum/category_item/underwear/uwi as anything in uwc.items)
					opts += uwi.name
			return list("key" = picker_key, "extra" = extra, "title" = "Select [extra]", "options" = opts, "current" = all_underwear[extra] || "None")

		if("backpack")
			var/datum/category_item/player_setup_item/physical/equipment/eq = tgui_get_setup_item(/datum/category_item/player_setup_item/physical/equipment)
			var/list/opts = list()
			if(eq)
				for(var/bname in eq.backpacks_by_name)
					opts += bname
			return list("key" = picker_key, "title" = "Select Backpack Type", "options" = opts, "current" = backpack ? backpack.name : null)

		if("sensors")
			var/list/opts = list()
			for(var/skey in SUIT_SENSOR_MODES)
				opts += skey
			return list("key" = picker_key, "title" = "Select Suit Sensor Mode", "options" = opts, "current" = sensor_setting)

		if("culture")
			var/list/opts = list()
			if(mob_species)
				var/list/allowed = mob_species.force_cultural_info[extra] ? list(mob_species.force_cultural_info[extra]) : (mob_species.available_cultural_info[extra] || list())
				for(var/cname in allowed)
					var/singleton/cultural_info/ci = SSculture.get_culture(cname)
					opts += list(list(
						"value" = cname,
						"label" = cname,
						"desc" = ci ? tgui_strip_html_plain(ci.description) : "",
					))
			return list("key" = picker_key, "extra" = extra, "title" = "Select [tgui_culture_tag_label(extra)]", "options" = opts, "current" = cultural_info[extra])

		if("alt_title")
			var/datum/job/job = SSjobs.get_by_title(extra, TRUE)
			var/list/opts = list()
			if(job)
				opts += job.title
				for(var/alt_title in job.alt_titles)
					opts += alt_title
			return list("key" = picker_key, "extra" = extra, "title" = "Select Title for [extra]", "options" = opts, "current" = job ? GetPlayerAltTitle(job) : extra)

		if("branch")
			var/datum/job/job = SSjobs.get_by_title(extra, TRUE)
			var/list/opts = list()
			if(job && mob_species)
				var/list/br = job.allowed_branches ? job.get_branch_rank(mob_species) : GLOB.mil_branches.spawn_branches(mob_species)
				for(var/bname in br)
					opts += bname
			return list("key" = picker_key, "extra" = extra, "title" = "Select Branch for [extra]", "options" = opts, "current" = branches[extra])

		if("rank")
			var/datum/job/job = SSjobs.get_by_title(extra, TRUE)
			var/list/opts = list()
			if(job && mob_species)
				var/datum/mil_branch/mb = GLOB.mil_branches.get_branch(branches[job.title])
				if(mb)
					var/list/br = job.allowed_branches ? job.get_branch_rank(mob_species) : GLOB.mil_branches.spawn_branches(mob_species)
					var/list/rk = br[mb.name] || GLOB.mil_branches.spawn_ranks(mb.name, mob_species)
					for(var/rname in rk)
						opts += rname
			return list("key" = picker_key, "extra" = extra, "title" = "Select Rank for [extra]", "options" = opts, "current" = ranks[extra])

		if("cyber_part")
			var/part = extra
			if(part in list(BP_HEART, BP_EYES, BP_LUNGS, BP_LIVER, BP_KIDNEYS, BP_STOMACH))
				var/list/organ_opts = list("Normal", "Assisted", "Synthetic")
				if(mob_species && (mob_species.spawn_flags & SPECIES_NO_ROBOTIC_INTERNAL_ORGANS))
					organ_opts -= list("Assisted", "Synthetic")
				if(organ_data[BP_CHEST] == "cyborg")
					organ_opts = list("Synthetic")
				return list("key" = picker_key, "extra" = part, "isOrgan" = TRUE, "title" = "Configure [capitalize(tgui_bp_label(part))]", "states" = organ_opts, "current" = organ_data[part] || "normal")

			var/list/state_opts = list("Normal", "Amputated", "Prosthesis")
			if(part == BP_HEAD)
				state_opts = (organ_data[BP_CHEST] == "cyborg") ? list("Prosthesis") : list()
			else if(part == BP_CHEST)
				state_opts = list("Normal", "Prosthesis")
				if(!whitelist_lookup(SPECIES_FBP, user.ckey) && mob_species?.name != SPECIES_IPC && !user.client?.holder)
					state_opts -= "Prosthesis"
			else if(organ_data[BP_CHEST] == "cyborg")
				state_opts = list("Amputated", "Prosthesis")

			var/list/mfrs = list()
			var/tmp_sp = mob_species ? mob_species.get_bodytype(user) : "human"
			for(var/company in chargen_robolimbs)
				var/datum/robolimb/M = chargen_robolimbs[company]
				if(tmp_sp in M.species_cannot_use)
					continue
				if(length(M.restricted_to) && !(tmp_sp in M.restricted_to))
					continue
				if(length(M.applies_to_part) && !(part in M.applies_to_part))
					continue
				if(M.allowed_bodytypes && !(tmp_sp in M.allowed_bodytypes))
					continue
				mfrs += list(list(
					"company" = company,
					"desc" = tgui_strip_html_plain(M.desc),
					"stats" = tgui_build_robolimb_card(M, list()),
				))
			return list(
				"key" = picker_key,
				"extra" = part,
				"isOrgan" = FALSE,
				"title" = "Configure [capitalize(tgui_bp_label(part))]",
				"states" = state_opts,
				"current" = organ_data[part] || "normal",
				"currentMfr" = rlimb_data[part] || null,
				"manufacturers" = mfrs,
			)
	return null

#undef TGUI_JOB_LEVEL_NEVER
#undef TGUI_JOB_LEVEL_LOW
#undef TGUI_JOB_LEVEL_MEDIUM
#undef TGUI_JOB_LEVEL_HIGH
