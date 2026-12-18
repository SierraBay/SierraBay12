/datum/nano_module/program/access_decrypter/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/access_decrypter/tgui_interact(mob/user, datum/tgui/ui)
	if(!ntnet_global)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosAccessDecrypter", name)
		ui.open()

/datum/nano_module/program/access_decrypter/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer_file/program/access_decrypter/PRG = program
	if(!istype(PRG) || !PRG.computer)
		return list()

	var/list/data = get_ntos_header_data(user)
	data["PC_device_theme"] = "syndicate"

	var/obj/item/stock_parts/computer/processor_unit/CPU = PRG.computer.get_component(PART_CPU)
	var/obj/item/stock_parts/computer/card_slot/RFID = PRG.computer.get_component(PART_CARD)

	data["message"] = length(PRG.message) ? PRG.message : null
	data["running"] = !!PRG.running
	data["has_cpu"] = !!(istype(CPU) && CPU.check_functionality())
	data["has_card_slot"] = !!(istype(RFID) && RFID.check_functionality())
	data["has_card"] = !!(RFID?.stored_card)

	if(PRG.message)
		return data

	if(PRG.running)
		var/percentage = PRG.target_progress ? (PRG.progress / PRG.target_progress) * 100 : 0
		data["rate"] = round(PRG.get_speed(), 0.1)
		data["progress"] = round(PRG.progress, 0.1)
		data["target_progress"] = PRG.target_progress
		data["target_access"] = PRG.target_access?.desc
		data["dos_strings"] = tgui_generate_binary_noise(percentage)
		return data

	var/obj/item/card/id/id_card = RFID?.stored_card
	if(!istype(id_card))
		data["regions"] = list()
		return data

	var/operator_skill = user ? user.get_skill_value(SKILL_COMPUTER) : PRG.operator_skill
	var/list/regions = list()
	for(var/i in ACCESS_REGION_MIN to ACCESS_REGION_MAX)
		var/list/accesses = list()
		for(var/access in get_region_accesses(i))
			var/desc = get_access_desc(access)
			if(!desc)
				continue
			var/skill_req = PRG.skill_restricted_access_codes[access]
			var/blocked = (access in PRG.restricted_access_codes) || (skill_req && operator_skill < skill_req)
			accesses += list(list(
				"desc" = html_decode(desc),
				"ref" = access,
				"allowed" = (access in id_card.access),
				"blocked" = !!blocked,
			))
		if(length(accesses))
			regions += list(list(
				"name" = get_region_accesses_name(i),
				"regid" = i,
				"accesses" = accesses,
			))
	data["regions"] = regions
	return data

/datum/nano_module/program/access_decrypter/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/computer_file/program/access_decrypter/PRG = program
	var/mob/user = ui?.user
	if(!istype(PRG) || !PRG.computer || !user || !ntnet_global)
		return FALSE

	PRG.operator_skill = user.get_skill_value(SKILL_COMPUTER)

	switch(action)
		if("PRG_reset")
			PRG.reset()
			return TRUE

		if("PRG_execute")
			if(PRG.running)
				return FALSE
			var/obj/item/stock_parts/computer/processor_unit/CPU = PRG.computer.get_component(PART_CPU)
			var/obj/item/stock_parts/computer/card_slot/RFID = PRG.computer.get_component(PART_CARD)
			if(!istype(CPU) || !CPU.check_functionality() || !istype(RFID) || !RFID.check_functionality())
				PRG.message = "A fatal hardware error has been detected."
				return TRUE
			if(!istype(RFID.stored_card))
				PRG.message = "RFID card is not present in the device. Operation aborted."
				return TRUE

			var/access = params["access"]
			if(!istext(access) || !length(access))
				return FALSE
			var/obj/item/card/id/id_card = RFID.stored_card
			if(access in id_card.access)
				return FALSE
			if(access in PRG.restricted_access_codes)
				return FALSE
			if(PRG.skill_restricted_access_codes[access] && PRG.operator_skill < PRG.skill_restricted_access_codes[access])
				return FALSE
			var/datum/access/target = get_access_by_id(access)
			if(!istype(target))
				return FALSE

			PRG.target_access = target
			PRG.running = TRUE
			if(!prob(PRG.get_sneak_chance()))
				ntnet_global.add_log_with_ids_check("Unauthorised access attempt to primary keycode database.", PRG.computer.get_component(PART_NETWORK))
			return TRUE

	return FALSE
