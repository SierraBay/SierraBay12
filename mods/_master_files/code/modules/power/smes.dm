/obj/machinery/power/smes/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/power/smes/proc/get_tgui_tag()
	return name_tag

/obj/machinery/power/smes/buildable/get_tgui_tag()
	if(RCon_tag && RCon_tag != "NO_TAG")
		return RCon_tag
	return ..()

/obj/machinery/power/smes/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		var/tag = get_tgui_tag()
		var/title = tag ? "SMES Unit ([tag])" : "SMES Unit"
		ui = new(user, src, "Smes", title)
		ui.open()

/obj/machinery/power/smes/buildable/tgui_status(mob/user, datum/tgui_state/state)
	if(isAI(user) && !RCon)
		return STATUS_CLOSE
	return ..()

/obj/machinery/power/smes/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"nameTag" = get_tgui_tag(),
		"capacity" = round(capacity / 1000, 0.1),
		"capacityPercent" = Percentage(),
		"charge" = round(charge / 1000, 0.1),
		"inputAttempt" = !!input_attempt,
		"inputting" = inputting,
		"inputLevel" = round(input_level / 1000, 0.1),
		"inputLevelMax" = round(input_level_max / 1000),
		"inputAvailable" = round(input_available / 1000, 0.1),
		"outputAttempt" = !!output_attempt,
		"outputting" = outputting,
		"outputLevel" = round(output_level / 1000, 0.1),
		"outputLevelMax" = round(output_level_max / 1000),
		"outputUsed" = round(output_used / 1000, 0.1),
		"failTime" = failure_timer * 2,
		"inputCut" = !!(input_cut || input_pulsed),
		"outputCut" = !!(output_cut || output_pulsed),
	)
	return data

/obj/machinery/power/smes/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("reboot")
			failure_timer = 0
			update_icon()
			return TRUE
		if("tryinput")
			inputting(!input_attempt)
			update_icon()
			return TRUE
		if("tryoutput")
			outputting(!output_attempt)
			update_icon()
			return TRUE
		if("input")
			var/target = params["target"]
			if(target == "min")
				input_level = 0
			else if(target == "max")
				input_level = input_level_max
			else
				if(istext(target))
					target = text2num(target)
				if(!isnum(target))
					return FALSE
				input_level = target * 1000
			input_level = clamp(input_level, 0, input_level_max)
			update_icon()
			return TRUE
		if("output")
			var/target = params["target"]
			if(target == "min")
				output_level = 0
			else if(target == "max")
				output_level = output_level_max
			else
				if(istext(target))
					target = text2num(target)
				if(!isnum(target))
					return FALSE
				output_level = target * 1000
			output_level = clamp(output_level, 0, output_level_max)
			update_icon()
			return TRUE
