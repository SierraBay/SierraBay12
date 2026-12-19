/datum/terminal
	var/mob/terminal_user

/datum/terminal/Destroy()
	terminal_user = null
	SStgui.close_uis(src)
	return ..()

/datum/terminal/get_user()
	if(terminal_user)
		return terminal_user
	return ..()

/datum/terminal/show_terminal(mob/user)
	tgui_interact(user)

/datum/terminal/tgui_host(mob/user)
	return computer?.holder

/datum/terminal/remote/tgui_host(mob/user)
	return origin_computer?.holder

/datum/terminal/tgui_state(mob/user)
	return GLOB.tgui_default_state

/datum/terminal/tgui_status(mob/user, datum/tgui_state/state)
	return can_use(user) ? STATUS_INTERACTIVE : STATUS_CLOSE

/datum/terminal/tgui_close(mob/user)
	if(!QDELETED(src))
		qdel(src)

/datum/terminal/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client || !can_use(user))
		return
	terminal_user = user
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosTerminal", name)
		ui.open()

/datum/terminal/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/datum/extension/interactive/ntos/theme_host = computer
	if(istype(src, /datum/terminal/remote))
		var/datum/terminal/remote/remote = src
		theme_host = remote.origin_computer

	data["PC_device_theme"] = theme_host ? theme_host.get_ntos_theme(user) : "ntos_terminal"
	data["PC_hasheader"] = FALSE
	data["PC_showshutdown"] = FALSE
	data["PC_showexitprogram"] = FALSE
	data["name"] = name
	data["computer_name"] = computer?.holder ? "[computer.holder]" : "NTOS"
	data["is_remote"] = istype(src, /datum/terminal/remote)
	data["history"] = islist(history) ? history.Copy() : list()
	return data

/datum/terminal/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(!can_use(user))
		qdel(src)
		return TRUE

	if(action != "submit")
		return FALSE

	var/raw_input = params["input"]
	if(!istext(raw_input))
		return FALSE

	var/cleaned_input = trim_left(trim_right(copytext(raw_input, 1, 512)))
	if(!length(cleaned_input))
		return FALSE

	history += "> [cleaned_input]"
	var/output = parse(cleaned_input, user)
	log_computer_command("[key_name(user)]: [cleaned_input]")
	if(computer?.holder)
		computer_log_repository.store_computer_log(user, get_turf(computer.holder), cleaned_input)
	if(QDELETED(src))
		return TRUE
	if(islist(output))
		for(var/line in output)
			history += "[line]"
	else if(!isnull(output))
		history += "[output]"
	if(length(history) > history_max_length)
		history.Cut(1, length(history) - history_max_length + 1)
	return TRUE
