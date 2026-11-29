//allows right clicking mobs to send an admin PM to their client, forwards the selected mob's client to cmd_admin_pm
/client/proc/cmd_admin_pm_context(mob/M as mob in SSmobs.mob_list)
	set category = null
	set name = "Admin PM Mob"
	if(!(holder?.rights & R_INVESTIGATE))
		to_chat(src, SPAN_WARNING("Error: Admin-PM-Context: Only administrators may use this command."))
		return
	if( !ismob(M) || !M.client )	return
	cmd_admin_pm(M.client,null)

//shows a list of clients we could send PMs to, then forwards our choice to cmd_admin_pm
/client/proc/cmd_admin_pm_panel()
	set category = "Admin"
	set name = "Admin PM"
	if(!(holder?.rights & R_INVESTIGATE))
		to_chat(src, SPAN_WARNING("Error: Admin-PM-Panel: Only administrators may use this command."))
		return
	var/list/client/targets[0]
	for(var/client/T)
		if(T.mob)
			if(isnewplayer(T.mob))
				targets["(New Player) - [T]"] = T
			else if(isghost(T.mob))
				targets["[T.mob.name](Ghost) - [T]"] = T
			else
				targets["[T.mob.real_name](as [T.mob.name]) - [T]"] = T
		else
			targets["(No Mob) - [T]"] = T
	var/list/sorted = sortList(targets)
	var/target = input(src,"To whom shall we send a message?","Admin PM",null) in sorted|null
	cmd_admin_pm(targets[target],null)


//takes input from cmd_admin_pm_context, cmd_admin_pm_panel or /client/Topic and sends them a PM.
//Fetching a message if needed. src is the sender and C is the target client

/client/proc/cmd_admin_pm(client/C, msg = null, datum/ticket/ticket = null)
	if(prefs.muted & MUTE_ADMINHELP)
		to_chat(src, SPAN_WARNING("Error: Private-Message: You are unable to use PM-s (muted)."))
		return

	if(!istype(C,/client))
		if(holder)	to_chat(src, SPAN_WARNING("Error: Private-Message: Client not found."))
		else		to_chat(src, SPAN_WARNING("Error: Private-Message: Client not found. They may have lost connection, so please be patient!"))
		return

	var/sender_is_staff = holder?.rights & R_INVESTIGATE
	var/receiver_is_staff = C.holder?.rights & R_INVESTIGATE
	if(!sender_is_staff && !receiver_is_staff)
		to_chat(src, SPAN_WARNING("Error: Admin-PM: Non-admin to non-admin PM communication is forbidden."))
		return

	if(ticket && (!istype(ticket) || !ticket.can_view(src) || (ticket.owner.ckey != ckey && ticket.owner.ckey != C.ckey)))
		return

	if(isnull(msg))
		msg = input(src, "Message:", "Private message to [key_name(C, 0, sender_is_staff ? 1 : 0)]") as text|null

		if(!C)
			if(holder)	to_chat(src, SPAN_WARNING("Error: Private-Message: Client not found."))
			else		to_chat(src, SPAN_WARNING("Error: Private-Message: Client not found. They may have lost connection, so try using an adminhelp!"))
			return

	msg = sanitize(msg)
	if(!msg || (prefs.muted & MUTE_ADMINHELP))
		return
	sender_is_staff = holder?.rights & R_INVESTIGATE
	receiver_is_staff = C.holder?.rights & R_INVESTIGATE
	if(!sender_is_staff && !receiver_is_staff)
		return
	if(ticket && !ticket.can_view(src))
		return

	var/receive_pm_type = sender_is_staff ? html_encode(holder.rank) : "Player"

	var/datum/client_lite/receiver_lite = client_repository.get_lite_client(C)
	var/datum/client_lite/sender_lite = client_repository.get_lite_client(src)

	// searches for an open ticket, in case an outdated link was clicked
	// I'm paranoid about the problems that could be caused by accidentally finding the wrong ticket, which is why this is strict
	if(isnull(ticket))
		if(sender_is_staff)
			ticket = get_open_ticket_by_client(receiver_lite) // it's more likely an admin clicked a different PM link, so check admin -> player with ticket first
			if(isnull(ticket) && receiver_is_staff)
				ticket = get_open_ticket_by_client(sender_lite) // if still no dice, try an admin with ticket -> admin
		else
			ticket = get_open_ticket_by_client(sender_lite) // lastly, check player with ticket -> admin


	if(isnull(ticket)) // finally, accept that no ticket exists
		if(sender_is_staff && sender_lite.ckey != receiver_lite.ckey)
			ticket = new /datum/ticket(receiver_lite)
		else
			to_chat(src, SPAN_NOTICE("You do not have an open ticket. Please use the adminhelp verb to open a ticket."))
			return
	if(sender_lite.ckey == ticket.owner.ckey)
		if(ticket.status != TICKET_ASSIGNED || !receiver_is_staff || !(receiver_lite.ckey in ticket.assigned_admin_ckeys()))
			to_chat(src, SPAN_NOTICE("Reply to a staff member assigned to your open ticket."))
			return
	else if(!sender_is_staff || receiver_lite.ckey != ticket.owner.ckey || ticket.status == TICKET_CLOSED)
		return

	// if the sender is an admin and they're not assigned to the ticket, ask them if they want to take/join it, unless the admin is responding to their own ticket
	if(sender_is_staff && !(sender_lite.ckey in ticket.assigned_admin_ckeys()))
		if(sender_lite.ckey != ticket.owner.ckey && !ticket.take(sender_lite))
			return
	if(!C || !ticket.can_view(src) || ticket.status == TICKET_CLOSED)
		return

	if(sender_is_staff && !receiver_is_staff)
		if(C.adminhelped)
			to_chat(C, "[SPAN_CLASS("pm", "[SPAN_CLASS("howto", "<b>-- Click the [receive_pm_type]'s name to reply --</b>")]")]\n")
			C.adminhelped = FALSE

	var/sender_message = "[create_text_tag("pm_out_alt", "PM", src)] to [SPAN_CLASS("name", get_options_bar(C, sender_is_staff ? 1 : 0, sender_is_staff ? 1 : 0, 1, ticket = ticket))]"
	if(sender_is_staff)
		sender_message += " (<a href='byond://?_src_=holder;take_ticket=\ref[ticket]'>[(ticket.status == TICKET_OPEN) ? "TAKE" : "JOIN"]</a>) (<a href='byond://?src=\ref[usr];close_ticket=\ref[ticket]'>CLOSE</a>)"
		sender_message += ": [SPAN_CLASS("message linkify", generate_ahelp_key_words(mob, msg))]"
	else
		sender_message += ": [SPAN_CLASS("message linkify", msg)]"
	sender_message = SPAN_CLASS("pm", SPAN_CLASS("out", sender_message))
	to_chat(src, sender_message)

	var/receiver_message = create_text_tag("pm_in", "", C) + " <b>\[[receive_pm_type] PM\]</b> [SPAN_CLASS("name", get_options_bar(src, receiver_is_staff ? 1 : 0, receiver_is_staff ? 1 : 0, 1, ticket = ticket))]"
	if(receiver_is_staff)
		receiver_message += " (<a href='byond://?_src_=holder;take_ticket=\ref[ticket]'>[(ticket.status == TICKET_OPEN) ? "TAKE" : "JOIN"]</a>) (<a href='byond://?src=\ref[usr];close_ticket=\ref[ticket]'>CLOSE</a>)"
		receiver_message += ": [SPAN_CLASS("message linkify", generate_ahelp_key_words(C.mob, msg))]"
	else
		receiver_message += ": [SPAN_CLASS("message linkify", msg)]"
	receiver_message = SPAN_CLASS("pm", SPAN_CLASS("in", receiver_message))
	to_chat(C, receiver_message)

	//play the receiving admin the adminhelp sound (if they have them enabled)
	//non-admins shouldn't be able to disable this
	if(C.get_preference_value(/datum/client_preference/staff/play_adminhelp_ping) == GLOB.PREF_HEAR)
		sound_to(C, sound('sound/ui/pm-notify.ogg', volume = 70))

	log_admin("PM: [key_name(src)]->[key_name(C)]: [msg]")
	send_to_admin_discord(EXCOM_MSG_AHELP, "PM: [key_name(src, highlight_special_characters = FALSE)]->[key_name(C, highlight_special_characters = FALSE)]:[html_decode(msg)]")

	ticket.last_message_time = world.time
	ticket.msgs += new /datum/ticket_msg(src.ckey, C.ckey, msg)
	update_ticket_panels()

	//we don't use message_admins here because the sender/receiver might get it too
	for(var/client/X as anything in GLOB.admins)
		//check client/X is an admin and isn't the sender or recipient
		if(X == C || X == src)
			continue
		if(X.holder?.rights & R_INVESTIGATE)
			to_chat(X, "[SPAN_CLASS("pm", "[SPAN_CLASS("other", create_text_tag("pm_other", "PM:", X) + " [SPAN_CLASS("name", key_name(src, X, 0, ticket = ticket))] to [SPAN_CLASS("name", key_name(C, X, 0, ticket = ticket))] (<a href='byond://?_src_=holder;take_ticket=\ref[ticket]'>[(ticket.status == TICKET_OPEN) ? "TAKE" : "JOIN"]</a>) (<a href='byond://?src=\ref[usr];close_ticket=\ref[ticket]'>CLOSE</a>): [SPAN_CLASS("message linkify", msg)]")]")]")

/client/proc/can_reply_irc_pm(sender)
	return istext(sender) && length(sender) && ((holder?.rights & R_INVESTIGATE) || (recent_irc_pm_senders && recent_irc_pm_senders[sender] > world.time))

/client/proc/cmd_admin_irc_pm(sender)
	if(prefs.muted & MUTE_ADMINHELP)
		to_chat(src, SPAN_WARNING("Error: Private-Message: You are unable to use PM-s (muted)."))
		return
	if(!can_reply_irc_pm(sender))
		to_chat(src, SPAN_WARNING("This IRC reply link is no longer available."))
		return

	var/msg = sanitize(input(src, "Message:", "Reply private message to [sender] on IRC / 400 character limit") as text|null)

	if(!msg || (prefs.muted & MUTE_ADMINHELP) || !can_reply_irc_pm(sender))
		return

	// Handled on Bot32's end, unsure about other bots
//	if(length(msg) > 400) // TODO: if message length is over 400, divide it up into separate messages, the message length restriction is based on IRC limitations.  Probably easier to do this on the bots ends.
//		to_chat(src, SPAN_WARNING("Your message was not sent because it was more then 400 characters find your message below for ease of copy/pasting"))
//		to_chat(src, SPAN_NOTICE("[msg]"))
//		return

	send_to_admin_discord(EXCOM_MSG_AHELP, "PM: [key_name(src, highlight_special_characters = FALSE)]->DISC-[sender]:[html_decode(msg)]")
	log_admin("PM: [key_name(src)]->IRC-[sender]: [msg]")
	admin_pm_repository.store_pm(src, "IRC-[sender]", msg)

	var/display_sender = html_encode(sender)
	to_chat(src, "[SPAN_CLASS("pm", "[SPAN_CLASS("out", create_text_tag("pm_out_alt", "PM", src) + " to [SPAN_CLASS("name", display_sender)]: [SPAN_CLASS("message linkify", msg)]")]")]")
	for(var/client/X as anything in GLOB.admins)
		if(X == src)
			continue
		if(X.holder?.rights & R_INVESTIGATE)
			to_chat(X, "[SPAN_CLASS("pm", "[SPAN_CLASS("other", create_text_tag("pm_other", "PM:", X) + " [SPAN_CLASS("name", key_name(src, X, 0))] to [SPAN_CLASS("name", display_sender)]: [SPAN_CLASS("message linkify", msg)]")]")]")
