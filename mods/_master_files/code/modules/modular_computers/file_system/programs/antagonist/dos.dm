/datum/nano_module/program/computer_dos/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_dos/tgui_interact(mob/user, datum/tgui/ui)
	if(!ntnet_global)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosDos", name)
		ui.open()

/datum/nano_module/program/computer_dos/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/computer_file/program/ntnet_dos/PRG = program
	if(!istype(PRG) || !PRG.computer || !ntnet_global)
		return list()

	var/list/data = get_ntos_header_data(user)
	data["PC_device_theme"] = "syndicate"
	data["error"] = length(PRG.error) ? PRG.error : null

	if(length(PRG.error))
		return data

	if(PRG.target && PRG.executed)
		var/percentage = PRG.target.dos_capacity ? clamp((PRG.target.dos_overload * 100) / PRG.target.dos_capacity, 0, 100) : 0
		data["active"] = TRUE
		data["target_id"] = PRG.target.relay_id
		data["speed"] = round(PRG.dos_speed, 0.1)
		data["percentage"] = round(percentage, 0.1)
		data["dos_strings"] = tgui_generate_binary_noise(percentage)
		return data

	data["active"] = FALSE
	data["focus"] = PRG.target ? PRG.target.relay_id : null
	var/list/relays = list()
	for(var/obj/machinery/ntnet_relay/R as anything in ntnet_global.relays)
		relays += list(list(
			"id" = R.relay_id,
			"operable" = !!R.operable(),
		))
	data["relays"] = relays
	return data

/datum/nano_module/program/computer_dos/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/computer_file/program/ntnet_dos/PRG = program
	var/mob/user = ui?.user
	if(!istype(PRG) || !PRG.computer || !user || !ntnet_global)
		return FALSE

	switch(action)
		if("PRG_target_relay")
			if(PRG.executed)
				return FALSE
			var/target_id = params["relay"]
			if(isnull(target_id))
				return FALSE
			for(var/obj/machinery/ntnet_relay/R as anything in ntnet_global.relays)
				if("[R.relay_id]" == "[target_id]")
					PRG.target = R
					return TRUE
			return FALSE

		if("PRG_reset")
			if(PRG.target)
				PRG.target.dos_sources.Remove(PRG)
				PRG.target = null
			PRG.executed = FALSE
			PRG.error = ""
			return TRUE

		if("PRG_execute")
			if(PRG.executed || !PRG.target)
				return FALSE
			PRG.executed = TRUE
			PRG.target.dos_sources.Add(PRG)
			PRG.operator_skill = user.get_skill_value(SKILL_COMPUTER)

			var/list/sources_to_show = list(PRG.computer.get_network_tag())
			var/extra_to_show = 2 * max(PRG.operator_skill - SKILL_TRAINED, 0)
			if(extra_to_show && length(ntnet_global.registered_nids))
				for(var/i in 1 to extra_to_show)
					var/nid = pick(ntnet_global.registered_nids)
					var/datum/extension/interactive/ntos/os = ntnet_global.registered_nids[nid]
					if(os?.get_ntnet_status())
						sources_to_show |= os.get_network_tag()

			ntnet_global.add_log_with_ids_check("Excess traffic flood targeting Quantum Relay ([PRG.target.relay_id]) detected from [length(sources_to_show)] device\s: [english_list(sources_to_show)]")
			return TRUE

	return FALSE
