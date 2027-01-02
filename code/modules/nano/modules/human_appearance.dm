/datum/nano_module/program/appearance_changer
	name = "Appearance Editor"
	available_to_ai = FALSE
	var/flags
	var/mob/living/carbon/human/owner
	var/list/races
	var/list/heads
	var/list/faces
	var/list/langs


/datum/nano_module/program/appearance_changer/Destroy()
	tgui_access_state = null
	last_static_species = null
	owner = null
	races = null
	heads = null
	faces = null
	langs = null
	. = ..()


/datum/nano_module/program/appearance_changer/New(mob/living/carbon/human/owner, flags)
	..(owner, null)
	src.owner = owner
	src.flags = flags
	if (flags & APPEARANCE_RACE)
		races = owner.generate_valid_species(flags)
	generate_data()


/datum/nano_module/program/appearance_changer/proc/generate_data()
	heads = owner.generate_valid_hairstyles()
	faces = owner.generate_valid_facial_hairstyles()
	if (~flags & APPEARANCE_LANG_ANY_ORIGIN)
		langs = owner.generate_valid_languages()


/datum/nano_module/program/appearance_changer/Topic(href, list/href_list, datum/topic_state/state) // [SIERRA-EDIT] - No default state, the parent looks at it
	. = ..()
	if (.)
		return
	if (QDELETED(owner))
		return

	if (href_list["race"] && (flags & APPEARANCE_RACE) && (!races || (href_list["race"] in races)))
		owner.change_species(href_list["race"])
		generate_data()
		last_static_species = owner.species
		update_tgui_static_data_for_all_viewers()
		return TRUE

	if (href_list["gender"] && (flags & APPEARANCE_GENDER) && (href_list["gender"] in owner.species.genders))
		owner.change_gender(href_list["gender"])
		generate_data()
		update_tgui_static_data_for_all_viewers()
		return TRUE

	if (href_list["pronouns"] && HAS_FLAGS(flags, APPEARANCE_PRONOUNS) && (href_list["pronouns"] in owner.species.pronouns))
		owner.change_pronouns(href_list["pronouns"])
		generate_data()
		update_tgui_static_data_for_all_viewers()
		return TRUE

	if (href_list["skin_tone"] && (flags & APPEARANCE_SKIN) && (owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_A_SKIN_TONE))
		var/high = owner.species.max_skin_tone()
		var/data = input(usr, "Skin Tone:\n1 (pale) ~ [high] (dark)", "Skin Tone", 35 - owner.skin_tone) as null | num
		if (isnull(data) || !can_still_topic(state))
			return
		data = 35 - max(min(round(data), high), 1)
		return owner.change_skin_tone(data)

	if (href_list["skin_color"] && (flags & APPEARANCE_SKIN) && (owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_SKIN_COLOR))
		var/color = owner.skin_color
		var/data = input(usr, "Skin Color:", "Skin Color", color) as null | color
		if (isnull(data) || !can_still_topic(state))
			return
		color = rgb2num(data)
		if (owner.change_skin_color(arglist(color)))
			if (flags & APPEARANCE_DNA2)
				owner.update_dna()
			return TRUE
		return

	if (href_list["hair"] && (flags & APPEARANCE_HEAD) && (href_list["hair"] in heads))
		if (owner.change_hair(href_list["hair"]))
			if (flags & APPEARANCE_DNA2)
				owner.update_dna()
			return TRUE
		return

	if (href_list["hair_color"] && (flags & APPEARANCE_HEAD_COLOR))
		var/color = owner.head_hair_color
		var/data = input(usr, "Hair Color:", "Hair Color", color) as null | color
		if (isnull(data) || !can_still_topic(state))
			return
		color = rgb2num(data)
		if (owner.change_hair_color(arglist(color)))
			if (flags & APPEARANCE_DNA2)
				owner.update_dna()
			return TRUE
		return

	if (href_list["facial_hair"] && (flags & APPEARANCE_FACE) && (href_list["facial_hair"] in faces))
		if (owner.change_facial_hair(href_list["facial_hair"]))
			if (flags & APPEARANCE_DNA2)
				owner.update_dna()
			return TRUE
		return

	if (href_list["facial_hair_color"] && (flags & APPEARANCE_FACE_COLOR))
		var/color = owner.facial_hair_color
		var/data = input(usr, "Facial Hair Color:", "Facial Hair Color", color) as null | color
		if (isnull(data) || !can_still_topic(state))
			return
		color = rgb2num(data)
		if (owner.change_facial_hair_color(arglist(color)))
			if (flags & APPEARANCE_DNA2)
				owner.update_dna()
			return TRUE
		return

	if (href_list["eye_color"] && (flags & APPEARANCE_EYES))
		var/color = owner.eye_color
		var/data = input(usr, "Eye Color:", "Eye Color", color) as null | color
		if (isnull(data) || !can_still_topic(state))
			return
		color = rgb2num(data)
		if (owner.change_eye_color(arglist(color)))
			if (flags & APPEARANCE_DNA2)
				owner.update_dna()
			return TRUE
		return

	if (href_list["language"] && (flags & APPEARANCE_LANG))
		if (href_list["language_mode"] == "add")
			if ((~flags & APPEARANCE_LANG_ANY_NUMBER) && length(owner.languages) >= (MAX_LANGUAGES + owner.species.additional_languages)) // SIERRA-EDIT added( + owner.species.additional_languages))
				return
			if ((~flags & APPEARANCE_LANG_ANY_ORIGIN) && !(href_list["language"] in langs))
				return
			if (owner.add_language(href_list["language"]))
				return TRUE
			return
		else
			owner.remove_language(href_list["language"])
			return TRUE


/datum/nano_module/program/appearance_changer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui, force_open = TRUE, datum/topic_state/state = GLOB.default_state)
	if(QDELETED(owner) || !owner.species)
		return
	if(state == GLOB.z_state)
		tgui_access_state = GLOB.tgui_z_state
	else
		tgui_access_state = GLOB.tgui_default_state
	tgui_interact(user)

/datum/nano_module/program/appearance_changer
	var/datum/tgui_state/tgui_access_state
	var/last_static_species
	var/last_static_flags

/datum/nano_module/program/appearance_changer/tgui_host(mob/user)
	return host ? host : src

/datum/nano_module/program/appearance_changer/tgui_state(mob/user)
	return tgui_access_state ? tgui_access_state : GLOB.tgui_default_state

/datum/nano_module/program/appearance_changer/tgui_status(mob/user, datum/tgui_state/state)
	if(QDELETED(owner) || !owner.species || !user?.client)
		return STATUS_CLOSE
	return ..()

/datum/nano_module/program/appearance_changer/tgui_interact(mob/user, datum/tgui/ui)
	if(QDELETED(owner) || !owner.species)
		if(ui)
			ui.close()
		return
	if(last_static_species != owner.species || last_static_flags != flags)
		if(last_static_species && last_static_species != owner.species)
			generate_data()
		if((flags & APPEARANCE_RACE) && !races)
			races = owner.generate_valid_species(flags)
		if(last_static_flags != flags && (~flags & APPEARANCE_LANG_ANY_ORIGIN) && !langs)
			langs = owner.generate_valid_languages()
		last_static_species = owner.species
		last_static_flags = flags
		update_tgui_static_data_for_all_viewers()
		if(ui || SStgui.get_open_ui(user, src))
			return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AppearanceChanger", name || "Appearance Editor")
		ui.open()

/datum/nano_module/program/appearance_changer/tgui_static_data(mob/user)
	if(QDELETED(owner) || !owner.species)
		return list()
	last_static_species = owner.species
	last_static_flags = flags

	var/list/data = list()
	data["change_skin_tone"] = !!((flags & APPEARANCE_SKIN) && (owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_A_SKIN_TONE))
	data["max_skin_tone"] = owner.species.max_skin_tone()
	data["change_skin_color"] = !!((flags & APPEARANCE_SKIN) && (owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_SKIN_COLOR))
	data["change_eye_color"] = !!(flags & APPEARANCE_EYES)
	data["change_hair_color"] = !!(flags & APPEARANCE_HEAD_COLOR)
	data["change_facial_hair_color"] = !!(flags & APPEARANCE_FACE_COLOR)

	data["change_race"] = !!(flags & APPEARANCE_RACE)
	if(data["change_race"])
		var/list/species_list = list()
		for(var/race_key in races)
			species_list += race_key
		data["species"] = species_list
	else
		data["species"] = list()

	data["change_gender"] = !!(flags & APPEARANCE_GENDER)
	if(data["change_gender"])
		var/list/genders_list = list()
		for(var/gender_key in owner.species.genders)
			genders_list += list(list(
				"name" = gender2text(gender_key),
				"key" = gender_key,
			))
		data["genders"] = genders_list
	else
		data["genders"] = list()

	data["change_pronouns"] = !!(flags & APPEARANCE_PRONOUNS)
	if(data["change_pronouns"])
		var/list/pronouns_list = list()
		for(var/pronoun in owner.species.pronouns)
			pronouns_list += pronoun
		data["pronouns_list"] = pronouns_list
	else
		data["pronouns_list"] = list()

	data["change_hair"] = !!(flags & APPEARANCE_HEAD)
	if(data["change_hair"])
		var/list/hair_list = list()
		for(var/head_key in heads)
			hair_list += head_key
		data["hair_styles"] = hair_list
	else
		data["hair_styles"] = list()

	data["change_facial_hair"] = !!(flags & APPEARANCE_FACE)
	if(data["change_facial_hair"])
		var/list/facial_list = list()
		for(var/face_key in faces)
			facial_list += face_key
		data["facial_hair_styles"] = facial_list
	else
		data["facial_hair_styles"] = list()

	data["change_languages"] = !!(flags & APPEARANCE_LANG)
	if(data["change_languages"])
		var/list/lang_names = list()
		var/lang_list = (flags & APPEARANCE_LANG_ANY_ORIGIN) ? all_languages : langs
		for(var/lang_key in lang_list)
			lang_names += lang_key
		data["languages"] = lang_names
	else
		data["languages"] = list()
	return data

/datum/nano_module/program/appearance_changer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["specimen"] = owner.species.name
	data["gender"] = owner.gender
	data["pronouns"] = owner.pronouns
	data["skin_tone"] = 35 - owner.skin_tone
	data["skin_color"] = owner.skin_color
	data["eye_color"] = owner.eye_color
	data["hair_color"] = owner.head_hair_color
	data["facial_hair_color"] = owner.facial_hair_color
	if(flags & APPEARANCE_HEAD)
		data["hair_style"] = owner.head_hair_style
	if(flags & APPEARANCE_FACE)
		data["facial_hair_style"] = owner.facial_hair_style
	if(flags & APPEARANCE_LANG)
		var/list/selected_langs = list()
		for(var/datum/language/L as anything in owner.languages)
			selected_langs += L.name
		data["selected_languages"] = selected_langs
	return data

/datum/nano_module/program/appearance_changer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(QDELETED(owner))
		return FALSE

	switch(action)
		if("race")
			var/race_key = params["race"]
			if(!(flags & APPEARANCE_RACE) || (races && !(race_key in races)))
				return FALSE
			owner.change_species(race_key)
			generate_data()
			last_static_species = owner.species
			update_tgui_static_data_for_all_viewers()
			return FALSE
		if("gender")
			var/gender_key = params["gender"]
			if(!(flags & APPEARANCE_GENDER) || !(gender_key in owner.species.genders))
				return FALSE
			owner.change_gender(gender_key)
			generate_data()
			update_tgui_static_data_for_all_viewers()
			return FALSE
		if("pronouns")
			var/pronoun_key = params["pronouns"]
			if(!HAS_FLAGS(flags, APPEARANCE_PRONOUNS) || !(pronoun_key in owner.species.pronouns))
				return FALSE
			owner.change_pronouns(pronoun_key)
			generate_data()
			update_tgui_static_data_for_all_viewers()
			return FALSE
		if("skin_tone")
			if(!(flags & APPEARANCE_SKIN) || !(owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_A_SKIN_TONE))
				return FALSE
			var/high = owner.species.max_skin_tone()
			var/tone_val = text2num(params["tone"])
			if(isnull(tone_val))
				tone_val = input(usr, "Skin Tone:\n1 (pale) ~ [high] (dark)", "Skin Tone", 35 - owner.skin_tone) as null | num
			if(isnull(tone_val) || QDELETED(owner) || ui.status != STATUS_INTERACTIVE)
				return FALSE
			var/mapped = 35 - clamp(round(tone_val), 1, high)
			return !!owner.change_skin_tone(mapped)
		if("skin_color")
			if(!(flags & APPEARANCE_SKIN) || !(owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_SKIN_COLOR))
				return FALSE
			var/picked = input(usr, "Skin Color:", "Skin Color", owner.skin_color) as null | color
			if(isnull(picked) || QDELETED(owner) || ui.status != STATUS_INTERACTIVE)
				return FALSE
			var/list/rgb_vals = rgb2num(picked)
			if(owner.change_skin_color(arglist(rgb_vals)))
				if(flags & APPEARANCE_DNA2)
					owner.update_dna()
				return TRUE
			return FALSE
		if("hair")
			var/hair_key = params["hair"]
			if(!(flags & APPEARANCE_HEAD) || !(hair_key in heads))
				return FALSE
			if(owner.change_hair(hair_key))
				if(flags & APPEARANCE_DNA2)
					owner.update_dna()
				return TRUE
			return FALSE
		if("hair_color")
			if(!(flags & APPEARANCE_HEAD_COLOR))
				return FALSE
			var/picked = input(usr, "Hair Color:", "Hair Color", owner.head_hair_color) as null | color
			if(isnull(picked) || QDELETED(owner) || ui.status != STATUS_INTERACTIVE)
				return FALSE
			var/list/rgb_vals = rgb2num(picked)
			if(owner.change_hair_color(arglist(rgb_vals)))
				if(flags & APPEARANCE_DNA2)
					owner.update_dna()
				return TRUE
			return FALSE
		if("facial_hair")
			var/face_key = params["facial_hair"]
			if(!(flags & APPEARANCE_FACE) || !(face_key in faces))
				return FALSE
			if(owner.change_facial_hair(face_key))
				if(flags & APPEARANCE_DNA2)
					owner.update_dna()
				return TRUE
			return FALSE
		if("facial_hair_color")
			if(!(flags & APPEARANCE_FACE_COLOR))
				return FALSE
			var/picked = input(usr, "Facial Hair Color:", "Facial Hair Color", owner.facial_hair_color) as null | color
			if(isnull(picked) || QDELETED(owner) || ui.status != STATUS_INTERACTIVE)
				return FALSE
			var/list/rgb_vals = rgb2num(picked)
			if(owner.change_facial_hair_color(arglist(rgb_vals)))
				if(flags & APPEARANCE_DNA2)
					owner.update_dna()
				return TRUE
			return FALSE
		if("eye_color")
			if(!(flags & APPEARANCE_EYES))
				return FALSE
			var/picked = input(usr, "Eye Color:", "Eye Color", owner.eye_color) as null | color
			if(isnull(picked) || QDELETED(owner) || ui.status != STATUS_INTERACTIVE)
				return FALSE
			var/list/rgb_vals = rgb2num(picked)
			if(owner.change_eye_color(arglist(rgb_vals)))
				if(flags & APPEARANCE_DNA2)
					owner.update_dna()
				return TRUE
			return FALSE
		if("language")
			if(!(flags & APPEARANCE_LANG))
				return FALSE
			var/lang_name = params["language"]
			if(!lang_name)
				return FALSE
			if(params["language_mode"] == "add")
				if((~flags & APPEARANCE_LANG_ANY_NUMBER) && length(owner.languages) >= (MAX_LANGUAGES + owner.species.additional_languages))
					return FALSE
				if((~flags & APPEARANCE_LANG_ANY_ORIGIN) && !(lang_name in langs))
					return FALSE
				return !!owner.add_language(lang_name)
			owner.remove_language(lang_name)
			return TRUE
