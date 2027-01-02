// [SIERRA-EDIT] - Route telecomms interactions to TGUI instead of NanoUI
/obj/machinery/telecomms/interact(mob/user)
	tgui_interact(user)
	return

/obj/machinery/telecomms/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE
// [/SIERRA-EDIT]

// [SIERRA-EDIT] - Split telecomms payload into tgui_static_data and tgui_data
/obj/machinery/telecomms/proc/compile_data(mob/user)
	var/list/data = list()
	data["toggled"] = !!toggled
	data["id"] = id
	data["network"] = network
	data["temp"] = temp

	var/i = 1
	var/list/data_links = list()
	for(var/obj/machinery/telecomms/T as anything in links)
		if(!istype(T) || (T.hide && !src.hide))
			continue
		data_links += list(list(
			"name" = T.name,
			"id" = T.id,
			"index" = i,
			"ref" = "\ref[T]",
		))
		i++
	data["links"] = data_links

	var/list/data_freq = list()
	for(var/freq in freq_listening)
		var/list/tag_rule = null
		for(var/list/rule in channel_tags)
			if(rule[1] == freq)
				tag_rule = list("name" = rule[2], "color" = rule[3])
				break
		data_freq += list(list(
			"freq" = freq,
			"freq_format" = format_frequency(freq),
			"tag_rule" = tag_rule,
		))

	data["frequencies"] = data_freq
	data["overloaded"] = overloaded_for * 2

	var/obj/item/device/multitool/multitool = user ? get_multitool(user) : null
	data["has_multitool"] = !!multitool
	data["buffer"] = null
	if(multitool)
		var/obj/machinery/telecomms/device = multitool.get_buffer()
		if(istype(device))
			data["buffer"] = list("device" = device.name, "id" = device.id)

	return data

/obj/machinery/telecomms/bus/compile_data(mob/user)
	. = ..()
	.["changeFrequency"] = change_frequency

/obj/machinery/telecomms/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.outside_state)
	tgui_interact(user)

/obj/machinery/telecomms/tgui_state(mob/user)
	return GLOB.tgui_notcontained_state

/obj/machinery/telecomms/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "TelecommsMachine", id ? id : name)
		ui.open()

/obj/machinery/telecomms/tgui_static_data(mob/user)
	var/list/presets = list()
	for(var/preset_name in channel_color_presets)
		presets += list(list(
			"name" = preset_name,
			"color" = channel_color_presets[preset_name],
		))
	return list(
		"prefabrication" = LAZYLEN(autolinkers) > 0,
		"bus" = istype(src, /obj/machinery/telecomms/bus),
		"color_presets" = presets,
	)

/obj/machinery/telecomms/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return compile_data(user)

/obj/machinery/telecomms/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(!user)
		return FALSE

	temp = ""

	switch(action)
		if("toggle")
			toggled = !toggled
			temp = "[src] has been [toggled ? "activated" : "deactivated"]."
			update_power()
			return TRUE

		if("id")
			var/newid = tgui_input_text(user, "Specify the new ID for this machine", name, id, max_length = MAX_MESSAGE_LEN - 1, encode = FALSE)
			newid = newid ? reject_bad_text(newid) : null
			if(newid && canAccess(user))
				id = newid
				temp = "New ID assigned: \"[id]\""
				return TRUE
			return FALSE

		if("network")
			var/newnet = tgui_input_text(user, "Specify the new network for this machine. This will break all current links.", name, network, max_length = 15, encode = FALSE)
			if(newnet && canAccess(user))
				if(length(newnet) > 15)
					temp = "Too many characters in new network tag."
				else
					for(var/obj/machinery/telecomms/T as anything in links)
						if(istype(T))
							T.links.Remove(src)
					network = newnet
					links = list()
					temp = "New network tag assigned: \"[network]\""
				return TRUE
			return FALSE

		if("unlink")
			var/target_ref = params["ref"]
			if(!istext(target_ref))
				return FALSE
			var/obj/machinery/telecomms/T = locate(target_ref) in links
			if(!istype(T))
				return FALSE
			temp = "Removed [T.name] ([T.id]) from linked entities."
			if(src in T.links)
				T.links.Remove(src)
			links.Remove(T)
			return TRUE

		if("delete")
			var/freq = text2num(params["freq"])
			if(!isnum(freq) || isnan(freq) || isinf(freq) || !(freq in freq_listening))
				return FALSE
			temp = "Removed frequency filter [format_frequency(freq)] GHz."
			for(var/list/rule in channel_tags)
				if(rule[1] == freq)
					channel_tags.Remove(list(rule))
					break
			freq_listening.Remove(freq)
			return TRUE

		if("add_freq")
			var/newfreq = tgui_input_number(user, "Specify a new frequency to filter (GHz). Decimals assigned automatically.", name, max_value = 9999.9, min_value = 0.1, round_value = FALSE)
			if(isnum(newfreq) && !isnan(newfreq) && !isinf(newfreq) && canAccess(user))
				if(findtext(num2text(newfreq), "."))
					newfreq *= 10
				newfreq = round(newfreq)
				if(newfreq > 0 && newfreq < 10000 && !(newfreq in freq_listening))
					freq_listening.Add(newfreq)
					temp = "New frequency filter assigned: \"[format_frequency(newfreq)] GHz\""
					return TRUE
				temp = "Frequency is invalid or already filtered."
				return TRUE
			return FALSE

		if("tagrule")
			var/freq = tgui_input_number(user, "Specify frequency to tag (GHz). Decimals assigned automatically.", name, max_value = 9999.9, min_value = 0.1, round_value = FALSE)
			if(!isnum(freq) || isnan(freq) || isinf(freq) || !canAccess(user))
				return FALSE
			if(findtext(num2text(freq), "."))
				freq *= 10
			freq = round(freq)

			if(!(freq in freq_listening))
				temp = "Not filtering specified frequency."
				return TRUE

			for(var/list/rule in channel_tags)
				if(rule[1] == freq)
					temp = "Tagging rule already defined."
					return TRUE

			var/tag = tgui_input_text(user, "Specify tag.", name, "", max_length = MAX_NAME_LEN, encode = FALSE)
			if(!tag || !canAccess(user))
				return FALSE

			var/list/color_choices = channel_color_presets + list("Custom color")
			var/color_choice = tgui_input_list(user, "Select color.", name, color_choices)
			if(!color_choice || !canAccess(user))
				return FALSE

			var/chosen_color
			if(color_choice == "Custom color")
				chosen_color = input(user, "Select color.", name, rgb(0, 128, 0)) as null|color
			else
				chosen_color = channel_color_presets[color_choice]

			if(!chosen_color || !canAccess(user))
				return FALSE

			if(freq > 0 && freq < 10000)
				channel_tags.Add(list(list(freq, tag, chosen_color)))
				temp = "New tagging rule assigned: [format_frequency(freq)] GHz -> \"[tag]\" ([chosen_color])"
				return TRUE
			return FALSE

		if("change_freq")
			if(!istype(src, /obj/machinery/telecomms/bus))
				return FALSE
			var/obj/machinery/telecomms/bus/bus = src
			var/newfreq = tgui_input_number(user, "Specify a new frequency for new signals to change to. Leave blank or enter 0 to turn off frequency changing. Decimals assigned automatically.", name, bus.change_frequency ? bus.change_frequency / 10 : null, max_value = 9999.9, min_value = 0, round_value = FALSE)
			if(!canAccess(user))
				return FALSE
			if(isnum(newfreq) && !isnan(newfreq) && !isinf(newfreq) && newfreq > 0)
				if(findtext(num2text(newfreq), "."))
					newfreq *= 10
				newfreq = round(newfreq)
				if(newfreq < 10000)
					bus.change_frequency = newfreq
					temp = "New frequency to change to assigned: \"[format_frequency(newfreq)] GHz\""
					return TRUE
				return FALSE
			bus.change_frequency = 0
			temp = "Frequency changing deactivated."
			return TRUE

		if("resetoverload")
			overloaded_for = 0
			temp = "Manual override accepted. \The [src] has been reset."
			return TRUE

		if("link")
			var/obj/item/device/multitool/multitool = get_multitool(user)
			if(!multitool)
				temp = "No multitool detected."
				return TRUE
			var/obj/machinery/telecomms/device = multitool.get_buffer()
			if(istype(device) && device != src)
				if(!(src in device.links))
					device.links.Add(src)
				if(!(device in links))
					links.Add(device)
				temp = "Successfully linked with [device.name] ([device.id])."
			else
				temp = "Unable to acquire buffer."
			return TRUE

		if("buffer")
			var/obj/item/device/multitool/multitool = get_multitool(user)
			if(!multitool)
				temp = "No multitool detected."
				return TRUE
			multitool.set_buffer(src)
			var/atom/buffer = multitool.get_buffer()
			temp = "Successfully stored [buffer.name] in buffer."
			return TRUE

		if("flush_buffer")
			var/obj/item/device/multitool/multitool = get_multitool(user)
			if(!multitool)
				temp = "No multitool detected."
				return TRUE
			multitool.set_buffer(null)
			temp = "Buffer successfully flushed."
			return TRUE

	return FALSE
// [/SIERRA-EDIT]

/obj/machinery/telecomms/use_tool(obj/item/P, mob/living/user, list/click_params)
	// Using a multitool lets you access the receiver's interface
	if(isMultitool(P))
		ui_interact(user)
		return TRUE

	// REPAIRING: Use Nanopaste to repair 10-20 integrity points.
	if(istype(P, /obj/item/stack/nanopaste))
		var/obj/item/stack/nanopaste/T = P
		if (integrity < 100)
			if (T.use(1))
				integrity = clamp(integrity + rand(10, 20), 0, 100)
				to_chat(usr, "You apply the Nanopaste to [src], repairing some of the damage.")
		else
			to_chat(usr, "This machine is already in perfect condition.")
		return TRUE

	return ..()
