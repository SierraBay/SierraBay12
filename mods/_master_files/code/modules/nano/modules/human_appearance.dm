/datum/nano_module/program/appearance_changer
	var/datum/tgui_state/tgui_access_state

/datum/nano_module/program/appearance_changer/Destroy()
	tgui_access_state = null
	return ..()

/datum/nano_module/program/appearance_changer/tgui_host(mob/user)
	return host ? host : src

/datum/nano_module/program/appearance_changer/tgui_state(mob/user)
	return tgui_access_state ? tgui_access_state : GLOB.tgui_default_state

/datum/nano_module/program/appearance_changer/tgui_status(mob/user, datum/tgui_state/state)
	if(QDELETED(owner) || !owner.species || !user?.client)
		return STATUS_CLOSE
	return ..()

/datum/nano_module/program/appearance_changer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui, force_open = TRUE, datum/topic_state/state = GLOB.default_state)
	if(QDELETED(owner) || !owner.species)
		return
	if(state == GLOB.z_state)
		tgui_access_state = GLOB.tgui_z_state
	else
		tgui_access_state = GLOB.tgui_default_state
	tgui_interact(user)

/datum/nano_module/program/appearance_changer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AppearanceChanger", name || "Appearance Editor")
		ui.open()

/datum/nano_module/program/appearance_changer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["specimen"] = owner.species.name
	data["gender"] = owner.gender
	data["pronouns"] = owner.pronouns

	data["change_skin_tone"] = !!((flags & APPEARANCE_SKIN) && (owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_A_SKIN_TONE))
	data["skin_tone"] = 35 - owner.skin_tone
	data["max_skin_tone"] = owner.species.max_skin_tone()

	data["change_skin_color"] = !!((flags & APPEARANCE_SKIN) && (owner.species.appearance_flags & SPECIES_APPEARANCE_HAS_SKIN_COLOR))
	data["skin_color"] = owner.skin_color
	data["change_eye_color"] = !!(flags & APPEARANCE_EYES)
	data["eye_color"] = owner.eye_color
	data["change_hair_color"] = !!(flags & APPEARANCE_HEAD_COLOR)
	data["hair_color"] = owner.head_hair_color
	data["change_facial_hair_color"] = !!(flags & APPEARANCE_FACE_COLOR)
	data["facial_hair_color"] = owner.facial_hair_color

	data["change_race"] = !!(flags & APPEARANCE_RACE)
	if(data["change_race"])
		var/list/species_list = list()
		for(var/race_key in races)
			species_list += race_key
		data["species"] = species_list

	data["change_gender"] = !!(flags & APPEARANCE_GENDER)
	if(data["change_gender"])
		var/list/genders_list = list()
		for(var/gender_key in owner.species.genders)
			genders_list += list(list(
				"name" = gender2text(gender_key),
				"key" = gender_key,
			))
		data["genders"] = genders_list

	data["change_pronouns"] = !!(flags & APPEARANCE_PRONOUNS)
	if(data["change_pronouns"])
		var/list/pronouns_list = list()
		for(var/pronoun in owner.species.pronouns)
			pronouns_list += pronoun
		data["pronouns_list"] = pronouns_list

	data["change_hair"] = !!(flags & APPEARANCE_HEAD)
	if(data["change_hair"])
		var/list/hair_list = list()
		for(var/head_key in heads)
			hair_list += head_key
		data["hair_styles"] = hair_list
		data["hair_style"] = owner.head_hair_style

	data["change_facial_hair"] = !!(flags & APPEARANCE_FACE)
	if(data["change_facial_hair"])
		var/list/facial_list = list()
		for(var/face_key in faces)
			facial_list += face_key
		data["facial_hair_styles"] = facial_list
		data["facial_hair_style"] = owner.facial_hair_style

	data["change_languages"] = !!(flags & APPEARANCE_LANG)
	if(data["change_languages"])
		var/list/lang_entries = list()
		var/lang_list = (flags & APPEARANCE_LANG_ANY_ORIGIN) ? all_languages : langs
		for(var/lang_key in lang_list)
			lang_entries += list(list(
				"name" = lang_key,
				"selected" = !!(lang_list[lang_key] in owner.languages),
			))
		data["languages"] = lang_entries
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
			return TRUE
		if("gender")
			var/gender_key = params["gender"]
			if(!(flags & APPEARANCE_GENDER) || !(gender_key in owner.species.genders))
				return FALSE
			owner.change_gender(gender_key)
			generate_data()
			return TRUE
		if("pronouns")
			var/pronoun_key = params["pronouns"]
			if(!HAS_FLAGS(flags, APPEARANCE_PRONOUNS) || !(pronoun_key in owner.species.pronouns))
				return FALSE
			owner.change_pronouns(pronoun_key)
			generate_data()
			return TRUE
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
