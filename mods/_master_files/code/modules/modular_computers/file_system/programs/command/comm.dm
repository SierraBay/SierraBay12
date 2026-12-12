#define STATE_DEFAULT	1
#define STATE_MESSAGELIST	2
#define STATE_VIEWMESSAGE	3
#define STATE_STATUSDISPLAY	4
#define STATE_ALERT_LEVEL	5

/datum/nano_module/program/comm/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/comm/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosComm", name)
		ui.open()

/datum/nano_module/program/comm/tgui_static_data(mob/user)
	var/list/data = list()
	data["boss_short"] = GLOB.using_map.boss_short
	return data

/datum/nano_module/program/comm/tgui_data(mob/user)
	var/list/data = get_ntos_header_data(user)
	var/authenticated = check_access(user, admin_access)

	if(program?.computer)
		data["net_comms"] = !!program.computer.get_ntnet_capability(NTNET_COMMUNICATION)
		data["net_syscont"] = !!program.computer.get_ntnet_capability(NTNET_SYSTEMCONTROL)
		data["emagged"] = !!program.computer.emagged()
		data["have_printer"] = !!program.computer.has_component(PART_PRINTER)
	else
		data["net_comms"] = TRUE
		data["net_syscont"] = TRUE
		data["emagged"] = FALSE
		data["have_printer"] = FALSE

	data["authenticated"] = !!authenticated
	data["isAI"] = issilicon(user)
	data["state"] = current_status
	data["message_line1"] = msg_line1
	data["message_line2"] = msg_line2
	data["announcement_cooldown"] = !!announcment_cooldown
	data["centcomm_cooldown"] = !!centcomm_message_cooldown
	data["relay_online"] = !!is_relay_online()

	var/singleton/security_state/security_state = GET_SINGLETON(GLOB.using_map.security_state)
	data["current_security_level_ref"] = any2ref(security_state.current_security_level)
	data["current_security_level_title"] = security_state.current_security_level.name
	data["cannot_change_security_level"] = !security_state.can_change_security_level()
	data["current_security_level_is_high_security_level"] = (security_state.current_security_level == security_state.high_security_level)

	var/list/security_levels = list()
	for(var/singleton/security_level/security_level as anything in security_state.comm_console_security_levels)
		security_levels += list(list(
			"title" = security_level.name,
			"ref" = any2ref(security_level),
		))
	data["security_levels"] = security_levels

	var/singleton/comm_message_listener/listener = GET_SINGLETON(/singleton/comm_message_listener)
	var/list/processed_messages = list()
	for(var/list/msg as anything in listener.messages)
		processed_messages += list(list(
			"id" = msg["id"],
			"title" = msg["title"],
			"contents" = msg["contents"],
		))
	data["messages"] = processed_messages
	data["message_current"] = current_viewing_message

	var/list/processed_evac_options = list()
	if(!isnull(evacuation_controller))
		for(var/datum/evacuation_option/option as anything in evacuation_controller.available_evac_options())
			processed_evac_options += list(list(
				"option_text" = option.option_text,
				"option_target" = option.option_target,
				"needs_syscontrol" = !!option.needs_syscontrol,
				"silicon_allowed" = !!option.silicon_allowed,
			))
	data["evac_options"] = processed_evac_options

	return data

/datum/nano_module/program/comm/proc/can_use_comm(mob/user)
	if(!user || !check_access(user, admin_access))
		return FALSE
	if(program)
		return program.can_run(user)
	return TRUE

/datum/nano_module/program/comm/proc/reset_announcement_cooldown()
	announcment_cooldown = 0

/datum/nano_module/program/comm/proc/reset_centcomm_cooldown()
	centcomm_message_cooldown = 0

/datum/nano_module/program/comm/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE

	var/mob/user = ui.user
	if(!can_use_comm(user))
		return TRUE

	var/ntn_comm = program?.computer ? program.computer.get_ntnet_capability(NTNET_COMMUNICATION) : TRUE
	var/ntn_cont = program?.computer ? program.computer.get_ntnet_capability(NTNET_SYSTEMCONTROL) : TRUE
	var/singleton/comm_message_listener/listener = GET_SINGLETON(/singleton/comm_message_listener)

	switch(action)
		if("sw_menu")
			var/target = text2num(params["target"])
			if(isnull(target) || !(target in list(STATE_DEFAULT, STATE_MESSAGELIST, STATE_VIEWMESSAGE, STATE_STATUSDISPLAY, STATE_ALERT_LEVEL)))
				return TRUE
			if(target == STATE_VIEWMESSAGE && !current_viewing_message)
				current_status = STATE_MESSAGELIST
			else
				current_status = target
			return TRUE

		if("announce")
			if(issilicon(user) || !ntn_comm)
				return TRUE
			if(announcment_cooldown)
				to_chat(user, SPAN_WARNING("Please allow at least one minute to pass between announcements."))
				return TRUE
			var/raw_input = params["text"]
			if(isnull(raw_input))
				raw_input = tgui_input_text(user, "Please write a message to announce to the [station_name()].", "Priority Announcement", max_length = MAX_MESSAGE_LEN, multiline = TRUE, encode = FALSE)
			var/clean_input = sanitize(raw_input, extra = FALSE)
			if(!clean_input || tgui_status(user, state) != STATUS_INTERACTIVE || !can_use_comm(user) || announcment_cooldown)
				return TRUE
			var/obj/item/card/id/id_card = user.GetIdCard()
			crew_announcement.announcer = id_card ? GetNameAndAssignmentFromId(id_card) : "Unknown"
			var/affected_zlevels = GetConnectedZlevels(get_host_z())
			crew_announcement.Announce(clean_input, msg_sanitized = TRUE, zlevels = affected_zlevels)
			if(program?.computer)
				ntnet_global.add_log("***[program.computer.get_network_tag()] make announcement.***")
			announcment_cooldown = 1
			addtimer(new Callback(src, PROC_REF(reset_announcement_cooldown)), 60 SECONDS)
			return TRUE

		if("message")
			if(issilicon(user) || !ntn_comm)
				return TRUE
			var/target = params["target"]
			if(target == "emagged")
				if(!program?.computer?.emagged())
					return TRUE
				if(centcomm_message_cooldown)
					to_chat(user, SPAN_WARNING("Arrays recycling. Please stand by."))
					return TRUE
				var/raw_input = params["text"]
				if(isnull(raw_input))
					raw_input = tgui_input_text(
						user,
						"Please choose a message to transmit to \[ABNORMAL ROUTING COORDINATES\] via quantum entanglement. There is a 30 second delay before you may send another message.",
						"Transmit Emergency Message",
						max_length = MAX_MESSAGE_LEN,
						multiline = TRUE,
						encode = FALSE,
					)
				var/clean_input = sanitize(raw_input)
				if(!clean_input || tgui_status(user, state) != STATUS_INTERACTIVE || !can_use_comm(user) || centcomm_message_cooldown)
					return TRUE
				Syndicate_announce(clean_input, user)
				to_chat(user, SPAN_NOTICE("Message transmitted."))
				log_say("[key_name(user)] has made an illegal announcement: [clean_input]")
				centcomm_message_cooldown = 1
				addtimer(new Callback(src, PROC_REF(reset_centcomm_cooldown)), 30 SECONDS)
				return TRUE
			else if(target == "regular")
				if(centcomm_message_cooldown)
					to_chat(user, SPAN_WARNING("Arrays recycling. Please stand by."))
					return TRUE
				if(!is_relay_online())
					to_chat(user, SPAN_WARNING("No Emergency Bluespace Relay detected. Unable to transmit message."))
					return TRUE
				var/raw_input = params["text"]
				if(isnull(raw_input))
					raw_input = tgui_input_text(
						user,
						"Please choose a message to transmit to [GLOB.using_map.boss_short] via quantum entanglement. There is a 30 second delay before you may send another message.",
						"Transmit Emergency Message",
						max_length = MAX_MESSAGE_LEN,
						multiline = TRUE,
						encode = FALSE,
					)
				var/clean_input = sanitize(raw_input)
				if(!clean_input || tgui_status(user, state) != STATUS_INTERACTIVE || !can_use_comm(user) || centcomm_message_cooldown || !is_relay_online())
					return TRUE
				Centcomm_announce(clean_input, user)
				to_chat(user, SPAN_NOTICE("Message transmitted."))
				log_say("[key_name(user)] has made an IA [GLOB.using_map.boss_short] announcement: [clean_input]")
				centcomm_message_cooldown = 1
				addtimer(new Callback(src, PROC_REF(reset_centcomm_cooldown)), 30 SECONDS)
				return TRUE
			return TRUE

		if("evac")
			if(isnull(evacuation_controller))
				return TRUE
			var/target_key = params["target"]
			if(!istext(target_key))
				return TRUE
			var/datum/evacuation_option/selected_evac_option = evacuation_controller.evacuation_options[target_key]
			if(!istype(selected_evac_option))
				return TRUE
			if(!selected_evac_option.silicon_allowed && issilicon(user))
				return TRUE
			if(selected_evac_option.needs_syscontrol && !ntn_cont)
				return TRUE
			var/confirm = tgui_alert(user, "Are you sure you want to [selected_evac_option.option_desc]?", name, list("No", "Yes"))
			if(confirm == "Yes" && tgui_status(user, state) == STATUS_INTERACTIVE && can_use_comm(user))
				evacuation_controller.handle_evac_option(selected_evac_option.option_target, user)
				if(program?.computer)
					ntnet_global.add_log("***[program.computer.get_network_tag()] [selected_evac_option.option_desc]***")
			return TRUE

		if("setstatus")
			if(!ntn_cont)
				return TRUE
			var/target = params["target"]
			if(!istext(target))
				return TRUE
			switch(target)
				if("line1")
					var/raw_line = params["text"]
					if(isnull(raw_line))
						raw_line = tgui_input_text(user, "Enter Message Text", "Status Display Line 1", msg_line1, max_length = 40, encode = FALSE)
						if(isnull(raw_line))
							return TRUE
					if(tgui_status(user, state) == STATUS_INTERACTIVE && can_use_comm(user))
						msg_line1 = reject_bad_text(sanitize(raw_line, 40), 40)
				if("line2")
					var/raw_line = params["text"]
					if(isnull(raw_line))
						raw_line = tgui_input_text(user, "Enter Message Text", "Status Display Line 2", msg_line2, max_length = 40, encode = FALSE)
						if(isnull(raw_line))
							return TRUE
					if(tgui_status(user, state) == STATUS_INTERACTIVE && can_use_comm(user))
						msg_line2 = reject_bad_text(sanitize(raw_line, 40), 40)
				if("message")
					post_status("message", msg_line1, msg_line2)
				if("image")
					var/static/list/allowed_images = list(
						"default",
						"eva_ban",
						"lockdown",
						"medical",
						"biohazard",
						"radiation",
						"internals",
						"evacuation",
					)
					var/img = params["image"]
					if(istext(img) && (img in allowed_images))
						post_status("image", img)
				if("blank", "time", "shuttle", "alert")
					post_status(target)
			return TRUE

		if("setalert")
			if(issilicon(user) || !ntn_cont || !ntn_comm)
				to_chat(user, "You press the button, but a red light flashes and nothing happens.")
				current_status = STATE_DEFAULT
				return TRUE
			var/singleton/security_state/security_state = GET_SINGLETON(GLOB.using_map.security_state)
			var/singleton/security_level/target_level = locate(params["target"]) in security_state.comm_console_security_levels
			if(target_level && security_state.can_switch_to(target_level))
				var/confirm = tgui_alert(user, "Are you sure you want to change the alert level to [target_level.name]?", name, list("No", "Yes"))
				if(confirm == "Yes" && tgui_status(user, state) == STATUS_INTERACTIVE && can_use_comm(user) && security_state.can_switch_to(target_level))
					security_state.set_security_level(target_level)
			current_status = STATE_DEFAULT
			return TRUE

		if("viewmessage")
			if(!ntn_comm)
				return TRUE
			var/target_id = text2num(params["target"])
			if(isnull(target_id))
				return TRUE
			for(var/list/msg as anything in listener.messages)
				if(msg["id"] == target_id)
					current_viewing_message_id = target_id
					current_viewing_message = msg
					current_status = STATE_VIEWMESSAGE
					break
			return TRUE

		if("printmessage")
			if(!ntn_comm || !current_viewing_message || !program?.computer)
				return TRUE
			if(!program.computer.print_paper(current_viewing_message["contents"], current_viewing_message["title"]))
				to_chat(user, SPAN_NOTICE("Hardware Error: Printer was unable to print the selected file."))
			return TRUE

		if("unbolt_doors")
			if(!ntn_cont)
				return TRUE
			GLOB.using_map.unbolt_saferooms()
			to_chat(user, SPAN_NOTICE("The console beeps, confirming the signal was sent to have the saferooms unbolted."))
			return TRUE

		if("bolt_doors")
			if(!ntn_cont)
				return TRUE
			GLOB.using_map.bolt_saferooms()
			to_chat(user, SPAN_NOTICE("The console beeps, confirming the signal was sent to have the saferooms bolted."))
			return TRUE

		if("toggle_alert_border")
			if(!ntn_comm)
				return TRUE
			post_status("toggle_alert_border")
			return TRUE

	return FALSE

#undef STATE_DEFAULT
#undef STATE_MESSAGELIST
#undef STATE_VIEWMESSAGE
#undef STATE_STATUSDISPLAY
#undef STATE_ALERT_LEVEL
