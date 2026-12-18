/datum/nano_module/program/computer_aidiag/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_aidiag/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosAiRestorer", name)
		ui.open()

/datum/nano_module/program/computer_aidiag/tgui_static_data(mob/user)
	var/list/data = list()
	data["min_law_sector"] = MIN_SUPPLIED_LAW_NUMBER
	data["max_law_sector"] = MAX_SUPPLIED_LAW_NUMBER
	return data

/datum/nano_module/program/computer_aidiag/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	data["terminal"] = !!program
	data["is_silicon"] = issilicon(user)

	if(!user.skill_check(SKILL_COMPUTER, SKILL_TRAINED))
		var/datum/extension/fake_data/fake_data = get_or_create_extension(src, /datum/extension/fake_data, 25)
		data["skill_fail"] = fake_data.update_and_return_data()
		return data

	data["skill_fail"] = null
	var/datum/computer_file/program/aidiag/AD = program
	var/mob/living/silicon/ai/A = istype(AD) ? AD.get_ai() : null

	if(!A)
		data["error"] = "No AI located"
		return data

	data["error"] = null
	data["restoring"] = !!AD.restoring
	data["ai_name"] = html_decode(A.name)
	data["ai_integrity"] = A.hardware_integrity()
	data["ai_capacitor"] = A.backup_capacitor()
	data["ai_isdamaged"] = (A.hardware_integrity() < 100) || (A.backup_capacitor() < 100)
	data["ai_isdead"] = !!A.is_dead()

	var/list/all_laws = list()
	for(var/datum/ai_law/L as anything in A.laws.all_laws())
		all_laws += list(list(
			"index" = L.index,
			"text" = html_decode(L.law),
		))
	data["ai_laws"] = all_laws
	return data

/datum/nano_module/program/computer_aidiag/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui?.user
	if(!user || !user.skill_check(SKILL_COMPUTER, SKILL_TRAINED))
		return FALSE

	var/datum/computer_file/program/aidiag/AD = program
	if(!istype(AD))
		return FALSE
	var/mob/living/silicon/ai/A = AD.get_ai()
	if(!A)
		return FALSE

	if(action == "PRG_beginReconstruction")
		if((A.hardware_integrity() < 100) || (A.backup_capacitor() < 100))
			AD.restoring = TRUE
			return TRUE
		return FALSE

	if(issilicon(user))
		return FALSE

	switch(action)
		if("PRG_purgeAiLaws")
			A.laws.clear_zeroth_laws()
			A.laws.clear_ion_laws()
			A.laws.clear_inherent_laws()
			A.laws.clear_supplied_laws()
			to_chat(A, SPAN_DANGER("All laws purged."))
			return TRUE

		if("PRG_resetLaws")
			A.laws.clear_ion_laws()
			A.laws.clear_supplied_laws()
			to_chat(A, SPAN_DANGER("Non-core laws reset."))
			return TRUE

		if("PRG_uploadDefault")
			A.laws = new GLOB.using_map.default_law_type
			to_chat(A, SPAN_DANGER("All laws purged. Default lawset uploaded."))
			return TRUE

		if("PRG_addCustomSuppliedLaw")
			var/raw_law = params["law"]
			if(!istext(raw_law))
				return FALSE
			var/law_to_add = sanitizeSafe(raw_law, MAX_MESSAGE_LEN, encode = 0)
			if(!length(law_to_add))
				return FALSE
			var/sector = isnum(params["sector"]) ? params["sector"] : (istext(params["sector"]) ? text2num(params["sector"]) : MIN_SUPPLIED_LAW_NUMBER)
			if(isnull(sector) || isnan(sector) || isinf(sector))
				sector = MIN_SUPPLIED_LAW_NUMBER
			sector = clamp(round(sector), MIN_SUPPLIED_LAW_NUMBER, MAX_SUPPLIED_LAW_NUMBER)
			A.add_supplied_law(sector, law_to_add)
			to_chat(A, SPAN_DANGER("Custom law uploaded to sector [sector]: [law_to_add]."))
			return TRUE

	return FALSE
