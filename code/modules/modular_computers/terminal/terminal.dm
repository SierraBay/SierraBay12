/// System for a shitty terminal emulator.
/datum/terminal
	var/name = "Terminal"
	var/datum/browser/panel
	var/list/history = list()
	var/list/history_max_length = 50
	var/datum/extension/interactive/ntos/computer

/datum/terminal/New(mob/user, datum/extension/interactive/ntos/computer)
	..()
	src.computer = computer
	if(user && can_use(user))
		show_terminal(user)
	START_PROCESSING(SSprocessing, src)

/datum/terminal/Destroy()
	terminal_user = null
	SStgui.close_uis(src)
	STOP_PROCESSING(SSprocessing, src)
	if(computer && computer.terminals)
		computer.terminals -= src
	computer = null
	if(panel)
		panel.close()
		QDEL_NULL(panel)
	return ..()

/datum/terminal/proc/can_use(mob/user)
	if(!user)
		return FALSE
	if(!computer || !computer.on)
		return FALSE
	if(!CanInteractWith(user, computer, GLOB.default_state))
		return FALSE
	return TRUE

/datum/terminal/Process()
	if(!can_use(get_user()))
		qdel(src)

/datum/terminal/proc/command_by_name(name)
	for(var/command in GLOB.terminal_commands)
		var/datum/terminal_command/command_datum = command
		if(command_datum.name == name)
			return command

/datum/terminal/proc/get_user()
	if(terminal_user)
		return terminal_user
	if(panel)
		return panel.user

/datum/terminal/proc/show_terminal(mob/user)
	tgui_interact(user)

/datum/terminal/proc/update_content()
	var/list/content = history.Copy()
	content += "<form action='byond://'><input type='hidden' name='src' value='\ref[src]'> <input type='text' size='40' name='input' autofocus><input type='submit' value='Enter'></form>"
	content += "<i>type `man` for a list of available commands.</i>"
	panel.set_content(jointext(content, "<br>"))

/datum/terminal/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	if(!can_use(usr) || href_list["close"])
		qdel(src)
		return TOPIC_HANDLED
	if(href_list["input"])
		var/input = sanitize(href_list["input"])
		history += "> [input]"
		var/output = parse(input, usr)
		log_computer_command("[key_name(usr)]: [input]")
		computer_log_repository.store_computer_log(usr, get_turf(computer.holder), input)
		if(QDELETED(src)) // Check for exit.
			return TOPIC_HANDLED
		history += output
		if(length(history) > history_max_length)
			history.Cut(1, length(history) - history_max_length + 1)
		update_content()
		panel.update()
		return TOPIC_HANDLED

/datum/terminal/proc/parse(text, mob/user)
	if(user.skill_check(SKILL_COMPUTER, SKILL_BASIC))
		for(var/datum/terminal_command/command in GLOB.terminal_commands)
			. = command.parse(text, user, src)
			if(!isnull(.))
				return
	else
		. = skill_critical_fail(user)
		if(!isnull(.)) // If it does something silently, we give generic text.
			return
	return "Command [text] not found."

/datum/terminal/proc/skill_critical_fail(user)
	var/list/candidates = list()
	for(var/datum/terminal_skill_fail/scf in GLOB.terminal_fails)
		if(scf.can_run(user, src))
			candidates[scf] = scf.weight
	var/datum/terminal_skill_fail/chosen = pickweight(candidates)
	if(istype(chosen))
		return chosen.execute(src)

/datum/terminal
	var/mob/terminal_user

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
