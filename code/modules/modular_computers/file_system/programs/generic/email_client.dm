/datum/computer_file/program/email_client
	filename = "emailc"
	filedesc = "Email Client"
	extended_desc = "This program may be used to log in into your email account."
	program_icon_state = "generic"
	program_key_state = "generic_key"
	program_menu_icon = "mail-closed"
	size = 1
	processing_size = 0 //It's the only way to ensure people actually have it on.
	requires_ntnet = TRUE
	available_on_ntnet = TRUE
	var/stored_login = ""
	var/stored_password = ""
	usage_flags = PROGRAM_ALL|PROGRAM_NO_KILL
	category = PROG_OFFICE

	nanomodule_path = /datum/nano_module/program/email_client

// [SIERRA-EDIT] The email client uses TGUI on NTOS and silicon subsystems.
/datum/computer_file/program/email_client/on_shutdown(forced = FALSE)
	var/datum/nano_module/program/email_client/client = NM
	if(client?.validate_session())
		stored_login = client.stored_login
		stored_password = client.stored_password
	else
		stored_login = ""
		stored_password = ""
	ui_header = "ntnrc_idle.gif"
	return ..()

/datum/computer_file/program/email_client/on_startup(mob/living/user, datum/extension/interactive/ntos/new_host)
	. = ..()
	var/datum/nano_module/program/email_client/client = NM
	if(!client)
		return
	client.stored_login = stored_login
	client.stored_password = stored_password
	client.log_in(!length(stored_login))
	client.notice = null
	client.check_for_new_messages(TRUE)

/datum/computer_file/program/email_client/process_tick()
	..()
	var/datum/nano_module/program/email_client/client = NM
	if(!client?.validate_session() || !client.can_connect())
		ui_header = "ntnrc_idle.gif"
		return
	client.process_download(computer.get_ntnet_speed(computer.get_ntnet_status()))
	var/check_count = client.check_for_new_messages()
	if(check_count == 2 && !client.current_account.notification_mute)
		computer.visible_notification(html_encode(html_decode(client.current_account.notification_sound)))
		computer.audible_notification("sound/machines/ping.ogg")
	ui_header = check_count ? "ntnrc_new.gif" : "ntnrc_idle.gif"

/datum/nano_module/program/email_client
	name = "Email Client"
	available_to_ai = TRUE
	var/tgui_interface = "NtosEmailClient"
	var/static/list/mail_folders = list("Inbox", "Sent", "Spam", "Deleted")
	var/stored_login = ""
	var/stored_password = ""
	var/session_password
	var/notice
	var/notice_success = FALSE
	var/prompt_open = FALSE

	var/msg_title = ""
	var/msg_body = ""
	var/msg_recipient = ""
	var/datum/computer_file/msg_attachment
	var/folder = "Inbox"
	var/addressbook = FALSE
	var/new_message = FALSE

	var/last_message_count = 0
	var/read_message_count = 0
	var/datum/computer_file/downloading
	var/download_progress = 0
	var/download_speed = 0

	var/datum/computer_file/data/email_account/current_account
	var/datum/computer_file/data/email_message/current_message

/datum/nano_module/program/email_client/Destroy()
	log_out()
	return ..()

/datum/nano_module/program/email_client/proc/get_id_login()
	var/atom/movable/device = nano_host()
	var/obj/item/card/id/id = device?.GetIdCard()
	if(!id && ismob(device?.loc))
		var/mob/holder_mob = device.loc
		id = holder_mob.GetIdCard()
	return id?.associated_email_login

/datum/nano_module/program/email_client/proc/can_connect()
	if(!ntnet_global)
		return FALSE
	// Integrated silicon mail has its own connection and no modular computer.
	if(!program)
		return TRUE
	return program.computer?.on && program.computer.host_status() && program.computer.get_ntnet_status()

/datum/nano_module/program/email_client/proc/log_in(use_id)
	if(!can_connect())
		return FALSE
	var/list/id_login = use_id ? get_id_login() : null
	var/login = use_id ? id_login?["login"] : stored_login
	var/password = use_id ? id_login?["password"] : stored_password
	var/datum/computer_file/data/email_account/target = length(login) ? ntnet_global.find_email_by_name(login) : null
	if(QDELETED(target) || !target.can_login)
		set_notice("Invalid login.")
		return FALSE
	if(target.suspended)
		set_notice("This account has been suspended. Please contact the system administrator for assistance.")
		return FALSE
	if(password != target.password)
		set_notice("Invalid password.")
		return FALSE
	current_account = target
	session_password = password
	if(use_id)
		stored_login = ""
		stored_password = ""
	target.connected_clients |= src
	notice = null
	return TRUE

/datum/nano_module/program/email_client/proc/validate_session()
	if(!current_account)
		return FALSE
	if(current_account.suspended)
		log_out()
		set_notice("This account has been suspended. Please contact the system administrator for assistance.")
		return FALSE
	if(!current_account.can_login || current_account.password != session_password)
		log_out()
		set_notice("Your login is no longer valid. Please log in again.")
		return FALSE
	return TRUE

/datum/nano_module/program/email_client/proc/set_notice(message, success = FALSE)
	notice = message
	notice_success = success
	return TRUE

/datum/nano_module/program/email_client/proc/log_out()
	if(current_account)
		current_account.connected_clients -= src
	current_account = null
	session_password = null
	clear_message()
	cancel_download()
	folder = "Inbox"
	last_message_count = 0
	read_message_count = 0
	notice = null

/datum/nano_module/program/email_client/proc/mail_received(datum/computer_file/data/email_message/received_message)
	if(!can_connect() || !current_account?.can_login || current_account.suspended || current_account.password != session_password)
		return
	var/mob/living/recipient = get_holder_of_type(host, /mob/living)
	if(recipient)
		var/sender = html_encode(html_decode(received_message.source))
		var/subject = html_encode(html_decode(received_message.title))
		to_chat(recipient, "[SPAN_NOTICE("New mail received from [sender]:")] <b>Subject:</b> [subject]")

/// Returns 2 for new mail, 1 for already announced mail, and 0 when caught up.
/datum/nano_module/program/email_client/proc/check_for_new_messages(messages_read = FALSE)
	if(!current_account)
		return 0
	var/message_count = length(current_account.all_emails())
	. = message_count > last_message_count ? 2 : (message_count > read_message_count ? 1 : 0)
	last_message_count = message_count
	if(messages_read)
		read_message_count = message_count

/datum/nano_module/program/email_client/proc/clear_message()
	new_message = FALSE
	addressbook = FALSE
	msg_title = ""
	msg_body = ""
	msg_recipient = ""
	QDEL_NULL(msg_attachment)
	current_message = null

/datum/nano_module/program/email_client/proc/cancel_download()
	QDEL_NULL(downloading)
	download_progress = 0

/datum/nano_module/program/email_client/proc/process_download(netspeed)
	download_speed = netspeed
	if(!downloading)
		return
	download_progress = min(download_progress + netspeed, downloading.size)
	if(download_progress < downloading.size)
		return
	var/datum/computer_file/file = downloading
	downloading = null
	download_progress = 0
	if(program.computer.create_file(file))
		set_notice("File successfully downloaded to local device.", TRUE)
	else
		qdel(file)
		set_notice("Internal I/O error when writing file. The hard drive may be full.")

/datum/nano_module/program/email_client/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = TRUE, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/email_client/tgui_state(mob/user)
	return program ? ..() : GLOB.tgui_self_state

/datum/nano_module/program/email_client/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, tgui_interface, name)
		ui.open()

/datum/nano_module/program/email_client/tgui_static_data(mob/user)
	return list("folders" = mail_folders)

/datum/nano_module/program/email_client/tgui_data(mob/user)
	var/list/data = get_ntos_header_data(user)
	if(!program)
		data["PC_hasheader"] = FALSE
	data["can_use_disk"] = !!program?.computer
	var/online = can_connect()
	data["online"] = online
	data["account"] = null
	data["view"] = null
	if(!online)
		return data
	var/logged_in = validate_session()
	data["notice"] = notice
	data["notice_success"] = notice_success
	if(!logged_in)
		var/list/id_login = get_id_login()
		data["login_name"] = html_decode(stored_login)
		data["has_password"] = !!length(stored_password)
		data["can_use_id"] = !!length(id_login?["login"])
		return data
	data["account"] = current_account.login
	data["muted"] = current_account.notification_mute
	data["view"] = mailbox_view()
	return data

/datum/nano_module/program/email_client/proc/mailbox_view()
	if(downloading)
		return list("page" = "download", "file" = attachment_data(downloading), "progress" = download_progress, "speed" = download_speed)
	if(addressbook)
		var/list/accounts = list()
		for(var/datum/computer_file/data/email_account/account as anything in ntnet_global.email_accounts)
			if(account.can_login)
				accounts += list(list("name" = html_decode(account.fullname), "job" = html_decode(account.assignment), "login" = account.login))
		return list("page" = "addressbook", "accounts" = accounts)
	if(new_message)
		return list("page" = "compose", "title" = html_decode(msg_title), "recipient" = msg_recipient, "body" = message_html(msg_body), "attachment" = attachment_data(msg_attachment))
	if(message_in_folder(current_message))
		var/list/message = message_summary(current_message)
		message["body"] = message_html(current_message.stored_data)
		message["attachment"] = attachment_data(current_message.attachment)
		return list("page" = "message", "message" = message, "folder" = folder)
	var/list/messages = list()
	for(var/datum/computer_file/data/email_message/message as anything in get_folder(folder))
		if(!QDELETED(message))
			messages += list(message_summary(message))
	return list("page" = "folder", "folder" = folder, "messages" = messages)

/datum/nano_module/program/email_client/proc/message_html(body)
	// System-generated mail and forwarded mail can contain literal newlines.
	return digitalPencode2html(replacetext(body, "\n", "\[br\]"))

/datum/nano_module/program/email_client/proc/message_summary(datum/computer_file/data/email_message/message)
	return list("id" = message.uid, "title" = html_decode(message.title), "address" = folder == "Sent" ? message.recipient : message.source, "time" = message.timestamp)

/datum/nano_module/program/email_client/proc/attachment_data(datum/computer_file/file)
	if(!QDELETED(file))
		return list("name" = "[file.filename].[file.filetype]", "size" = file.size)
	return null

/datum/nano_module/program/email_client/proc/get_folder(folder_name)
	switch(folder_name)
		if("Inbox")
			return current_account.inbox
		if("Sent")
			return current_account.outbox
		if("Spam")
			return current_account.spam
		if("Deleted")
			return current_account.deleted

/datum/nano_module/program/email_client/proc/message_in_folder(datum/computer_file/data/email_message/message)
	return !QDELETED(message) && (message in get_folder(folder))

/datum/nano_module/program/email_client/proc/find_message(id)
	if(!isnum(id))
		return null
	for(var/datum/computer_file/data/email_message/message as anything in get_folder(folder))
		if(!QDELETED(message) && message.uid == id)
			return message
	return null

/datum/nano_module/program/email_client/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE
	if(prompt_open || !can_interact(ui))
		return FALSE
	if(action == "dismiss_notice")
		notice = null
		return TRUE
	var/was_logged_in = !!current_account
	if(!validate_session())
		if(was_logged_in)
			return TRUE
		return handle_login_action(action, ui)
	check_for_new_messages(TRUE)
	if(downloading)
		if(action != "cancel_download")
			return FALSE
		cancel_download()
		return TRUE
	return handle_mail_action(action, params, ui)

/datum/nano_module/program/email_client/proc/can_interact(datum/tgui/ui)
	return !QDELETED(src) && !QDELETED(ui) && !ui.closing && can_connect() && tgui_status(ui.user, tgui_state(ui.user)) == STATUS_INTERACTIVE

/datum/nano_module/program/email_client/proc/handle_login_action(action, datum/tgui/ui)
	switch(action)
		if("login", "login_id")
			log_in(action == "login_id")
			check_for_new_messages(TRUE)
			return TRUE
		if("edit_login")
			var/value = prompt_text(ui, "Enter your email address.", "Email Address", html_decode(stored_login), 100)
			if(!isnull(value))
				stored_login = sanitize(value, 100) || ""
				return TRUE
		if("edit_password")
			var/value = prompt_text(ui, "Enter your password.", "Email Password", null, 100)
			if(!isnull(value))
				stored_password = sanitize(value, 100) || ""
				return TRUE
	return FALSE

/datum/nano_module/program/email_client/proc/handle_mail_action(action, list/params, datum/tgui/ui)
	switch(action)
		if("logout")
			log_out()
			return TRUE
		if("mute")
			current_account.notification_mute = !current_account.notification_mute
			return TRUE
		if("set_notification")
			var/value = prompt_text(ui, "Enter your notification text.", "Mail Notification", html_decode(current_account.notification_sound), MAX_MESSAGE_LEN)
			if(!isnull(value))
				current_account.notification_sound = sanitize(value)
				return TRUE
			return FALSE
		if("change_password")
			return change_password(ui)
		if("new_message")
			if(new_message)
				return FALSE
			clear_message()
			new_message = TRUE
			return TRUE
		if("close")
			if(addressbook)
				addressbook = FALSE
			else
				clear_message()
			return TRUE
	if(new_message)
		return handle_draft_action(action, params, ui)
	return handle_message_action(action, params, ui)

/datum/nano_module/program/email_client/proc/handle_draft_action(action, list/params, datum/tgui/ui)
	if(addressbook && action == "select_recipient")
		var/login = params["login"]
		if(!istext(login))
			return FALSE
		var/datum/computer_file/data/email_account/contact = ntnet_global.find_email_by_name(login)
		if(QDELETED(contact) || !contact.can_login)
			return FALSE
		msg_recipient = contact.login
		addressbook = FALSE
		return TRUE
	if(action == "edit_recipient")
		var/value = prompt_text(ui, "Enter the recipient's email address.", "Recipient", msg_recipient, 100)
		if(isnull(value))
			return FALSE
		msg_recipient = trimtext(value)
		addressbook = FALSE
		return TRUE
	if(addressbook)
		return FALSE
	return handle_compose_action(action, ui)

/datum/nano_module/program/email_client/proc/handle_compose_action(action, datum/tgui/ui)
	switch(action)
		if("addressbook")
			addressbook = TRUE
			return TRUE
		if("edit_title")
			var/value = prompt_text(ui, "Enter a subject.", "Message Subject", html_decode(msg_title), 100)
			if(!isnull(value))
				msg_title = sanitize(value, 100) || ""
				return TRUE
		if("edit_body")
			var/old_text = replacetext(html_decode(msg_body), "\[br\]", "\n")
			var/value = prompt_text(ui, "Enter your message. Paper formatting tags are supported.", "Message Editor", old_text, 20000, TRUE)
			if(!isnull(value))
				msg_body = replacetext(html_encode(value), "\n", "\[br\]")
				return TRUE
		if("send")
			return send_draft()
		if("add_attachment")
			return add_attachment(ui)
		if("remove_attachment")
			QDEL_NULL(msg_attachment)
			return TRUE
	return FALSE

/datum/nano_module/program/email_client/proc/handle_message_action(action, list/params, datum/tgui/ui)
	if(action == "set_folder")
		var/folder_name = params["folder"]
		if(!(folder_name in mail_folders))
			return FALSE
		folder = folder_name
		current_message = null
		return TRUE
	var/datum/computer_file/data/email_message/message = find_message(params["id"])
	if(!message)
		return FALSE
	switch(action)
		if("view")
			current_message = message
			return TRUE
		if("reply", "forward")
			start_response(message, action == "forward")
			return TRUE
		if("delete")
			delete_message(message)
			return TRUE
		if("save")
			return export_message(ui, message)
		if("download_attachment")
			if(!program?.computer || current_message != message || QDELETED(message.attachment))
				return FALSE
			downloading = message.attachment.clone()
			download_progress = 0
			download_speed = program.computer.get_ntnet_speed(program.computer.get_ntnet_status())
			return TRUE
	return FALSE

/datum/nano_module/program/email_client/proc/prompt_text(datum/tgui/ui, message, title, default, max_length, multiline = FALSE)
	var/datum/computer_file/data/email_account/account = current_account
	prompt_open = TRUE
	var/value = tgui_input_text(ui.user, message, title, default, max_length, multiline, encode = FALSE)
	prompt_open = FALSE
	if(!can_interact(ui) || account != current_account || (account && !validate_session()))
		return null
	if(!istext(value) || length_char(value) > max_length)
		return null
	return value

/datum/nano_module/program/email_client/proc/change_password(datum/tgui/ui)
	var/old_password = sanitize(prompt_text(ui, "Enter your old password.", "Password Change", null, 100), 100)
	if(!old_password)
		return FALSE
	if(old_password != current_account.password)
		return set_notice("Incorrect original password.")
	var/new_password = sanitize(prompt_text(ui, "Enter your new password.", "Password Change", null, 100), 100)
	if(!new_password)
		return FALSE
	var/confirmation = sanitize(prompt_text(ui, "Re-enter your new password.", "Password Change", null, 100), 100)
	if(!confirmation)
		return FALSE
	if(new_password != confirmation)
		return set_notice("The entered passwords do not match.")
	current_account.password = new_password
	session_password = new_password
	stored_login = current_account.login
	stored_password = new_password
	return set_notice("Your password has been successfully changed.", TRUE)

/datum/nano_module/program/email_client/proc/send_draft()
	if(!length(trimtext(msg_body)) || !length(msg_recipient))
		return set_notice("Enter a recipient and a message before sending.")
	var/body = replacetext(msg_body, "\n", "\[br\]")
	if(length_char(body) > MAX_MESSAGE_LEN)
		return set_notice("Your message exceeds the [MAX_MESSAGE_LEN]-character limit.")
	var/datum/computer_file/data/email_message/message = new
	message.title = msg_title || "No subject"
	message.stored_data = sanitize(body, MAX_MESSAGE_LEN, FALSE)
	message.source = current_account.login
	message.recipient = msg_recipient
	message.attachment = msg_attachment
	if(!current_account.send_mail(msg_recipient, message))
		message.attachment = null
		qdel(message)
		return set_notice("Could not send mail to this address.")
	msg_attachment = null
	clear_message()
	return set_notice("Email successfully sent.", TRUE)

/datum/nano_module/program/email_client/proc/start_response(datum/computer_file/data/email_message/message, forward)
	clear_message()
	new_message = TRUE
	var/prefix = forward ? "Fw:" : "Re:"
	var/title = html_encode(html_decode(message.title))
	msg_title = copytext(title, 1, 4) == prefix ? title : "[prefix] [title]"
	if(!forward)
		msg_recipient = message.source
		return
	var/sender = html_encode(message.source)
	var/recipient = html_encode(message.recipient)
	msg_body = "---\n\[b\]FORWARDED MESSAGE:\[/b\]\n"
	msg_body += "\[b\]SUBJECT\[/b\]: [title]\n\[b\]FROM\[/b\]: [sender]\n\[b\]TO\[/b\]: [recipient]\n---\n"
	var/body = replacetext(message.stored_data, "\[br\]", "\n")
	for(var/line in splittext(body, "\n"))
		msg_body += "&gt; [line]\n"

/datum/nano_module/program/email_client/proc/delete_message(datum/computer_file/data/email_message/message)
	current_message = null
	if(folder != "Deleted")
		current_account.inbox -= message
		current_account.outbox -= message
		current_account.spam -= message
		current_account.deleted |= message
		return
	current_account.deleted -= message
	// Sender and recipient can share one file. Keep it while any mailbox uses it.
	for(var/datum/computer_file/data/email_account/account as anything in ntnet_global.email_accounts)
		if(message in account.all_emails())
			return
	QDEL_NULL(message.attachment)
	qdel(message)

/datum/nano_module/program/email_client/proc/export_message(datum/tgui/ui, datum/computer_file/data/email_message/message)
	if(!program?.computer)
		return FALSE
	var/filename = prompt_text(ui, "Enter a filename for this message.", "Message Export", null, 100)
	if(!length(filename) || !message_in_folder(message))
		return FALSE
	var/datum/computer_file/data/file = message.export()
	file.filename = sanitize(filename, 100)
	if(program.computer.create_file(file))
		return set_notice("Email exported successfully.", TRUE)
	qdel(file)
	return set_notice("Could not export email. Check the filename and available disk space.")

/datum/nano_module/program/email_client/proc/add_attachment(datum/tgui/ui)
	if(!program?.computer)
		return FALSE
	var/list/choices = list()
	for(var/datum/computer_file/file as anything in program.computer.get_all_files())
		if(!file.unsendable)
			choices["[file.filename].[file.filetype]"] = file
	if(!length(choices))
		return set_notice("There are no files available to attach.")
	var/datum/computer_file/data/email_account/account = current_account
	prompt_open = TRUE
	var/choice = tgui_input_list(ui.user, "Choose a file to attach (maximum 32 GQ).", "Add Attachment", choices)
	prompt_open = FALSE
	if(!choice || !can_interact(ui) || current_account != account || !validate_session())
		return FALSE
	var/datum/computer_file/file = choices[choice]
	if(QDELETED(file) || file.unsendable || !(file in program.computer.get_all_files()))
		return set_notice("The selected file is no longer available.")
	if(file.size > 32)
		return set_notice("The selected file exceeds the 32 GQ attachment limit.")
	QDEL_NULL(msg_attachment)
	msg_attachment = file.clone()
	return set_notice("Attachment added.", TRUE)
// [/SIERRA-EDIT]
