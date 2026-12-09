/obj/machinery/requests_console/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/requests_console/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "RequestsConsole", "[department] Requests Console")
		ui.open()

/obj/machinery/requests_console/proc/parse_message_log_entry(raw_entry)
	var/reply_to = null
	var/write_marker = ";write="
	var/write_pos = findtext(raw_entry, write_marker)
	if(write_pos)
		var/after_write = copytext(raw_entry, write_pos + length(write_marker))
		var/quote_pos = findtext(after_write, "'")
		if(!quote_pos)
			quote_pos = findtext(after_write, "\"")
		if(quote_pos > 1)
			reply_to = copytext(after_write, 1, quote_pos)

	var/is_high = !!findtext(raw_entry, "High Priority message from")
	var/normalized = replacetext(raw_entry, "<br>", "\n")
	normalized = replacetext(normalized, "<BR>", "\n")
	var/list/lines = list()
	for(var/line in splittext(normalized, "\n"))
		var/clean = trimtext(html_decode(strip_html_properly(line)))
		if(length(clean))
			lines += clean

	return list(
		"header" = length(lines) ? lines[1] : "",
		"lines" = length(lines) > 1 ? lines.Copy(2) : list(),
		"high_priority" = is_high,
		"reply_to" = reply_to,
	)

/obj/machinery/requests_console/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["department"] = department
	data["screen"] = screen
	data["newmessagepriority"] = newmessagepriority
	data["silent"] = !!silent
	data["announcementConsole"] = !!announcementConsole

	var/list/assist_list = list()
	for(var/dept in req_console_assistance)
		if(dept != department)
			assist_list += dept
	var/list/supply_list = list()
	for(var/dept in req_console_supplies)
		if(dept != department)
			supply_list += dept
	var/list/info_list = list()
	for(var/dept in req_console_information)
		if(dept != department)
			info_list += dept

	data["assist_dept"] = assist_list
	data["supply_dept"] = supply_list
	data["info_dept"] = info_list

	var/list/parsed_log = list()
	for(var/entry in message_log)
		parsed_log += list(parse_message_log_entry(entry))
	data["message_log"] = parsed_log

	data["message"] = html_decode(message)
	data["recipient"] = recipient
	data["priority"] = priority
	data["msgStamped"] = msgStamped ? trimtext(html_decode(strip_html_properly(msgStamped))) : null
	data["msgVerified"] = msgVerified ? trimtext(html_decode(strip_html_properly(msgVerified))) : null
	data["announceAuth"] = !!announceAuth
	return data

/obj/machinery/requests_console/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("setScreen")
			var/temp_screen = text2num(params["screen"])
			if(isnull(temp_screen))
				return FALSE
			if(temp_screen == RCS_ANNOUNCE && !announcementConsole)
				return FALSE
			if(temp_screen == RCS_VIEWMSGS)
				for(var/obj/machinery/requests_console/Console as anything in allConsoles)
					if(Console.department == department)
						Console.newmessagepriority = 0
						Console.icon_state = "req_comp0"
						Console.set_light(1)
			if(temp_screen == RCS_MAINMENU || (temp_screen != screen && (screen == RCS_MESSAUTH || screen == RCS_ANNOUNCE)))
				reset_message()
			screen = temp_screen
			return TRUE
		if("select_recipient")
			var/target_dept = params["department"]
			if(!reject_bad_text(target_dept) || target_dept == department)
				return FALSE
			var/valid_recipient = (target_dept in (req_console_assistance | req_console_supplies | req_console_information))
			if(!valid_recipient)
				for(var/obj/machinery/requests_console/Console as anything in allConsoles)
					if(Console.department == target_dept)
						valid_recipient = TRUE
						break
			if(!valid_recipient)
				return FALSE
			reset_message()
			recipient = target_dept
			var/prio = text2num(params["priority"])
			priority = (prio == 2) ? 2 : 1
			screen = RCS_MESSAUTH
			return TRUE
		if("set_message")
			message = sanitize(params["message"], encode = 0)
			return TRUE
		if("send_message")
			if(!isnull(params["message"]))
				message = sanitize(params["message"], encode = 0)
			if(!recipient || !message)
				return FALSE
			var/log_msg = message
			screen = RCS_SENTFAIL
			var/obj/machinery/message_server/MS = get_message_server(get_z(src))
			if(MS)
				if(MS.send_rc_message(ckey(recipient), department, log_msg, msgStamped, msgVerified, priority))
					screen = RCS_SENTPASS
					message_log += "<B>Message sent to [recipient]</B><BR>[message]"
			else
				audible_message("[icon2html(src, viewers(get_turf(src)))] *The Requests Console beeps: 'NOTICE: No server detected!'", hearing_distance = 4)
			return TRUE
		if("send_announcement")
			if(!announcementConsole || !announceAuth)
				return FALSE
			if(!isnull(params["message"]))
				message = sanitize(params["message"], encode = 0)
			if(!message)
				return FALSE
			announcement.Announce(message, msg_sanitized = 1)
			reset_message(1)
			return TRUE
		if("toggleSilent")
			silent = !silent
			return TRUE
		if("auth_item")
			var/obj/item/O = usr.get_active_hand()
			if(!O)
				to_chat(usr, SPAN_WARNING("Hold an ID card or stamp in your active hand."))
				return FALSE
			return use_tool(O, usr)
