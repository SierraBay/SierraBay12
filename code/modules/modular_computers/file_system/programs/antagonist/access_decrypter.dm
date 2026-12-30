/datum/computer_file/program/access_decrypter
	filename = "nt_accrypt"
	filedesc = "NTNet Access Decrypter"
	program_icon_state = "hostile"
	program_key_state = "security_key"
	program_menu_icon = "unlocked"
	extended_desc = "This highly advanced script can very slowly decrypt operational codes used in almost any network. These codes can be downloaded to an ID card to expand the available access. The system administrator will probably notice this."
	size = 34
	requires_ntnet = TRUE
	available_on_ntnet = FALSE
	available_on_syndinet = TRUE
	nanomodule_path = /datum/nano_module/program/access_decrypter
	var/message = ""
	var/running = FALSE
	var/progress = 0
	var/target_progress = 300
	var/datum/access/target_access = null
	var/list/restricted_access_codes = list(access_change_ids) // access codes that are not hackable due to balance reasons
	var/list/skill_restricted_access_codes = list(
		access_network = SKILL_EXPERIENCED,
		access_network_admin = SKILL_MASTER
	)

/datum/computer_file/program/access_decrypter/on_shutdown(forced)
	reset()
	..(forced)

/datum/computer_file/program/access_decrypter/proc/reset()
	running = FALSE
	message = ""
	progress = 0

/datum/computer_file/program/access_decrypter/process_tick()
	. = ..()
	if(!running)
		return
	var/obj/item/stock_parts/computer/processor_unit/CPU = computer.get_component(PART_CPU)
	var/obj/item/stock_parts/computer/card_slot/RFID = computer.get_component(PART_CARD)
	if(!istype(CPU) || !CPU.check_functionality() || !istype(RFID) || !RFID.check_functionality())
		message = "A fatal hardware error has been detected."
		return
	if(!istype(RFID.stored_card))
		message = "RFID card has been removed from the device. Operation aborted."
		return

	progress += get_speed()

	if(progress >= target_progress)
		if(prob(20 * max(SKILL_TRAINED - operator_skill, 0))) // Oops
			var/list/valid_access_values = get_all_station_access()
			valid_access_values -= restricted_access_codes
			valid_access_values -= RFID.stored_card.access
			for(var/skill_access in skill_restricted_access_codes)
				// Don't want to randomly assign an access that we wouldn't be able to decrypt normally
				if(skill_restricted_access_codes[skill_access] && operator_skill < skill_restricted_access_codes[skill_access])
					valid_access_values -= skill_access
			target_access = get_access_by_id(pick(valid_access_values))
		RFID.stored_card.access |= target_access.id
		if (!prob(get_sneak_chance()))
			ntnet_global.add_log_with_ids_check("Unauthorised access to primary keycode database - downloaded access codes for: [target_access.desc].", computer.get_component(PART_NETWORK))
		message = "Successfully decrypted and saved operational key codes. Downloaded access codes for: [target_access.desc]."
		target_access = null
		reset()

/datum/computer_file/program/access_decrypter/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	operator_skill = usr.get_skill_value(SKILL_COMPUTER)
	if(href_list["PRG_reset"])
		reset()
		return TOPIC_HANDLED
	if(href_list["PRG_execute"])
		if(running)
			return TOPIC_HANDLED
		var/obj/item/stock_parts/computer/processor_unit/CPU = computer.get_component(PART_CPU)
		var/obj/item/stock_parts/computer/card_slot/RFID = computer.get_component(PART_CARD)
		if(!istype(CPU) || !CPU.check_functionality() || !istype(RFID) || !RFID.check_functionality())
			message = "A fatal hardware error has been detected."
			return
		if(!istype(RFID.stored_card))
			message = "RFID card is not present in the device. Operation aborted."
			return

		var/access = href_list["PRG_execute"]
		var/obj/item/card/id/id_card = RFID.stored_card
		if(access in id_card.access)
			return TOPIC_HANDLED
		if(access in restricted_access_codes)
			return TOPIC_HANDLED
		if(skill_restricted_access_codes[access] && operator_skill < skill_restricted_access_codes[access])
			return TOPIC_HANDLED
		target_access = get_access_by_id(access)
		if(!target_access)
			return TOPIC_HANDLED

		running = TRUE

		if (!prob(get_sneak_chance()))
			ntnet_global.add_log_with_ids_check("Unauthorised access attempt to primary keycode database.", computer.get_component(PART_NETWORK))
		return TOPIC_HANDLED

/datum/computer_file/program/access_decrypter/proc/get_sneak_chance()
	return max(operator_skill - SKILL_TRAINED, 0) * 30

/datum/computer_file/program/access_decrypter/proc/get_speed()
	var/skill_speed_modifier = 1 + (operator_skill - SKILL_TRAINED)/(SKILL_MAX - SKILL_MIN)
	var/obj/item/stock_parts/computer/processor_unit/CPU = computer.get_component(PART_CPU)
	return CPU?.processing_power * skill_speed_modifier

/datum/nano_module/program/access_decrypter
	name = "NTNet Access Decrypter"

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
