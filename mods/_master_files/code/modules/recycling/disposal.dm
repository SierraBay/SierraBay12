/obj/machinery/disposal/interface_interact(mob/user)
	interact(user)
	return TRUE

/obj/machinery/disposal/interact(mob/user)
	add_fingerprint(user)
	if(MACHINE_IS_BROKEN(src))
		user?.unset_machine()
		return
	tgui_interact(user)

/obj/machinery/disposal/updateDialog()
	SStgui.update_uis(src)

/obj/machinery/disposal/tgui_close(mob/user)
	if(user?.machine == src)
		user.unset_machine()
	return ..()

/obj/machinery/disposal/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !state || MACHINE_IS_BROKEN(src))
		return STATUS_CLOSE
	if(user.loc == src)
		to_chat(user, SPAN_WARNING("You cannot reach the controls from inside."))
		return STATUS_CLOSE
	. = state.can_use_topic(src, user)
	if(flushing)
		. = min(., STATUS_UPDATE)
	return .

/obj/machinery/disposal/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DisposalUnit", name)
		ui.open()

/obj/machinery/disposal/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["flush"] = !!flush
	data["mode"] = mode
	data["flushing"] = !!flushing
	data["is_ai"] = isAI(user)
	data["pressure"] = round(100 * air_contents.return_pressure() / SEND_PRESSURE, 1)
	data["contents_count"] = length(contents - component_parts)
	return data

/obj/machinery/disposal/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(flushing)
		return FALSE

	switch(action)
		if("handle")
			if(isAI(usr) || mode == -1)
				return FALSE
			flush = !flush
			update_icon()
			return TRUE
		if("pump")
			if(mode == -1)
				return FALSE
			mode = (mode > 0) ? 0 : 1
			update_icon()
			return TRUE
		if("eject")
			if(isAI(usr))
				return FALSE
			eject()
			return TRUE
