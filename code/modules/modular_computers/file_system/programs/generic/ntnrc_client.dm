/datum/computer_file/program/chatclient
	filename = "ntnrc_client"
	filedesc = "NTNet Relay Chat Client"
	program_icon_state = "command"
	program_key_state = "med_key"
	program_menu_icon = "comment"
	extended_desc = "This program allows communication over NTNRC network"
	size = 2
	processing_size = 0
	requires_ntnet = TRUE
	requires_ntnet_feature = NTNET_COMMUNICATION
	network_destination = "NTNRC server"
	ui_header = "ntnrc_idle.gif"
	available_on_ntnet = TRUE
	nanomodule_path = /datum/nano_module/program/computer_chatclient
	/// Last message seen while the program was active
	var/last_message
	var/username
	var/datum/ntnet_conversation/channel = null
	/// Administrator mode (invisible to other users + bypasses passwords)
	var/netadmin_mode = FALSE
	/// Mutes notifications
	var/muted = FALSE
	usage_flags = PROGRAM_ALL

/datum/computer_file/program/chatclient/New()
	..()
	username = "DefaultUser[rand(100, 999)]"

/datum/computer_file/program/chatclient/Destroy()
	leave_channel()
	return ..()

// [SIERRA-EDIT] The TGUI interface and actions are in the modular override.
/datum/nano_module/program/computer_chatclient
	name = "NTNet Relay Chat Client"

/datum/computer_file/program/chatclient/process_tick()
	..()
	if(QDELETED(channel) || !(channel.source_z in reachable_chat_levels()))
		leave_channel()
	if(program_state == PROGRAM_STATE_ACTIVE)
		last_message = channel?.message_count
	ui_header = channel && last_message != channel.message_count ? "ntnrc_new.gif" : "ntnrc_idle.gif"

/datum/computer_file/program/chatclient/on_shutdown(forced = FALSE)
	leave_channel()
	netadmin_mode = FALSE
	return ..()

/datum/computer_file/program/chatclient/proc/reachable_chat_levels()
	var/z = get_z(computer?.get_physical_host())
	if(!z || !ntnet_global || !computer.get_ntnet_status() || !computer.get_ntnet_capability(requires_ntnet_feature))
		return null
	return GetConnectedZlevels(z)

/datum/computer_file/program/chatclient/proc/leave_channel()
	if(!QDELETED(channel) && (src in channel.clients))
		channel.remove_client(src)
		ntnrc_alert("A user has left your channel.")
	channel = null
	last_message = null

/datum/computer_file/program/chatclient/proc/ntnrc_alert(message)
	for(var/datum/computer_file/program/chatclient/client as anything in channel?.clients)
		if(client == src || client.muted)
			continue
		client.computer.visible_notification(SPAN_NOTICE(message))
		client.computer.audible_notification("sound/machines/ping.ogg")

/datum/nano_module/program/computer_chatclient/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/computer_chatclient/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosRelayChat", name)
		ui.open()

/datum/nano_module/program/computer_chatclient/tgui_data(mob/user)
	var/list/data = get_ntos_header_data(user)
	var/datum/computer_file/program/chatclient/chat = program
	var/list/levels = chat.reachable_chat_levels()
	data["online"] = !!levels
	data["nickname"] = html_decode(chat.username)
	data["muted"] = chat.muted
	data["admin_mode"] = chat.netadmin_mode
	data["can_admin"] = chat.netadmin_mode || chat.can_run(user, FALSE, access_network_admin)
	var/list/channels = list()
	data["channels"] = channels
	data["current_channel"] = null
	if(!levels)
		return data

	for(var/datum/ntnet_conversation/conversation as anything in ntnet_global.chat_channels)
		if(!(conversation.source_z in levels))
			continue
		channels += list(list(
			"id" = conversation.id,
			"title" = html_decode(conversation.title),
			"locked" = !!conversation.password,
		))
	if(!QDELETED(chat.channel) && (chat.channel.source_z in levels))
		data["current_channel"] = channel_data(chat)
	return data

/datum/nano_module/program/computer_chatclient/proc/channel_data(datum/computer_file/program/chatclient/chat)
	var/datum/ntnet_conversation/conversation = chat.channel
	var/list/members = list()
	for(var/datum/computer_file/program/chatclient/member as anything in conversation.clients)
		members += list(list(
			"id" = member.uid,
			"name" = html_decode(member.username),
			"operator" = (conversation.operator == member),
		))
	var/list/messages = list()
	for(var/list/message as anything in conversation.get_messages())
		messages += list(list(
			"id" = message["id"],
			"time" = message["time"],
			"author" = html_decode(message["author"] || ""),
			"text" = html_decode(message["text"]),
			"own" = (message["sender"] == chat.uid),
		))
	return list(
		"id" = conversation.id,
		"title" = html_decode(conversation.title),
		"manage" = (conversation.operator == chat || chat.netadmin_mode),
		"members" = members,
		"messages" = messages,
	)

/datum/nano_module/program/computer_chatclient/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/datum/computer_file/program/chatclient/chat = program
	var/mob/user = ui.user
	if(action == "toggle_notifications")
		chat.muted = !chat.muted
		return TRUE
	var/list/levels = chat.reachable_chat_levels()
	if(!levels)
		return FALSE
	switch(action)
		if("join")
			return join_channel(user, chat, params["id"])
		if("create")
			return create_channel(user, chat)
		if("nickname")
			return change_nickname(user, chat)
		if("toggle_admin")
			return toggle_admin(user, chat)
	var/datum/ntnet_conversation/conversation = chat.channel
	if(QDELETED(conversation) || !isnum(params["id"]) || conversation.id != params["id"] || !(conversation.source_z in levels))
		return FALSE
	switch(action)
		if("send")
			return send_message(chat, params["message"])
		if("leave")
			chat.leave_channel()
			return TRUE
		if("save_log")
			return save_log(user, chat, conversation)
	if(conversation.operator != chat && !chat.netadmin_mode)
		return FALSE
	switch(action)
		if("rename")
			return rename_channel(user, chat, conversation)
		if("password")
			return set_password(user, chat, conversation)
		if("delete")
			return delete_channel(user, chat, conversation)
	return FALSE

/datum/nano_module/program/computer_chatclient/proc/can_resume(mob/user, datum/computer_file/program/chatclient/chat)
	if(QDELETED(src) || QDELETED(chat) || tgui_status(user, tgui_state(user)) != STATUS_INTERACTIVE)
		return FALSE
	return !!chat.reachable_chat_levels()

/datum/nano_module/program/computer_chatclient/proc/can_manage(mob/user, datum/computer_file/program/chatclient/chat, datum/ntnet_conversation/conversation)
	if(!can_resume(user, chat) || QDELETED(conversation) || chat.channel != conversation)
		return FALSE
	return (conversation.source_z in chat.reachable_chat_levels()) && (conversation.operator == chat || chat.netadmin_mode)

/datum/nano_module/program/computer_chatclient/proc/join_channel(mob/user, datum/computer_file/program/chatclient/chat, channel_id)
	if(!isnum(channel_id))
		return FALSE
	var/list/levels = chat.reachable_chat_levels()
	for(var/datum/ntnet_conversation/conversation as anything in ntnet_global.chat_channels)
		if(conversation.id == channel_id && (conversation.source_z in levels) && conversation != chat.channel)
			return connect_channel(user, chat, conversation)
	return FALSE

/datum/nano_module/program/computer_chatclient/proc/connect_channel(mob/user, datum/computer_file/program/chatclient/chat, datum/ntnet_conversation/conversation)
	if(conversation.password && !chat.netadmin_mode)
		var/datum/ntnet_conversation/current = chat.channel
		var/password = tgui_input_text(user, "Enter the channel password", "Join channel", encode = FALSE)
		if(!password || !can_resume(user, chat) || QDELETED(conversation) || chat.channel != current)
			return FALSE
		if(!(conversation.source_z in chat.reachable_chat_levels()) || !(conversation in ntnet_global.chat_channels))
			return FALSE
		if(sanitize(password) != conversation.password)
			chat.computer.show_error(user, "Incorrect channel password.")
			return FALSE
	chat.leave_channel()
	chat.channel = conversation
	if(!chat.netadmin_mode)
		conversation.add_client(chat)
		chat.ntnrc_alert("A user has joined your channel.")
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/create_channel(mob/user, datum/computer_file/program/chatclient/chat)
	var/datum/ntnet_conversation/current = chat.channel
	var/title = tgui_input_text(user, "Enter a channel name", "New channel", max_length = 64, encode = FALSE)
	if(!title || !can_resume(user, chat) || chat.channel != current)
		return FALSE
	title = sanitizeSafe(title, 64)
	if(!title)
		return FALSE
	chat.leave_channel()
	chat.channel = new /datum/ntnet_conversation(get_z(chat.computer.get_physical_host()))
	chat.channel.title = title
	if(!chat.netadmin_mode)
		chat.channel.add_client(chat)
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/change_nickname(mob/user, datum/computer_file/program/chatclient/chat)
	var/nickname = tgui_input_text(user, "Enter your nickname", "Change nickname", html_decode(chat.username), max_length = 20, encode = FALSE)
	if(!nickname || !can_resume(user, chat))
		return FALSE
	nickname = sanitize(nickname, 20)
	if(!nickname || nickname == chat.username)
		return FALSE
	if(!QDELETED(chat.channel) && !chat.netadmin_mode)
		chat.channel.add_status_message("[chat.username] is now known as [nickname].")
	chat.username = nickname
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/toggle_admin(mob/user, datum/computer_file/program/chatclient/chat)
	if(chat.netadmin_mode)
		chat.leave_channel()
		chat.netadmin_mode = FALSE
		return TRUE
	if(!chat.can_run(user, TRUE, access_network_admin))
		return FALSE
	if(chat.channel)
		var/datum/ntnet_conversation/current = chat.channel
		var/answer = tgui_alert(user, "Switching to relay administration disconnects you from your channel.", "Relay administration", list("Enable", "Cancel"))
		if(answer != "Enable" || !can_resume(user, chat) || chat.channel != current || chat.netadmin_mode)
			return FALSE
		if(!chat.can_run(user, TRUE, access_network_admin))
			return FALSE
	chat.leave_channel()
	chat.netadmin_mode = TRUE
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/send_message(datum/computer_file/program/chatclient/chat, message)
	if(!istext(message))
		return FALSE
	message = sanitize(message, 512)
	if(!message)
		return FALSE
	chat.channel.add_message(message, chat.username, chat.uid)
	chat.ntnrc_alert("[chat.username] sent an NTNRC message.")
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/save_log(mob/user, datum/computer_file/program/chatclient/chat, datum/ntnet_conversation/conversation)
	var/filename = tgui_input_text(user, "Enter a filename", "Save channel log", encode = FALSE)
	if(!filename || !can_resume(user, chat) || QDELETED(conversation) || chat.channel != conversation)
		return FALSE
	if(!(conversation.source_z in chat.reachable_chat_levels()))
		return FALSE
	var/content = "\[b\]Logfile dump from NTNRC channel [conversation.title]\[/b\]\[BR\]"
	for(var/list/message as anything in conversation.get_messages())
		var/prefix = message["author"] ? "[message["author"]]:" : "-!-"
		content += "[message["time"]] [prefix] [message["text"]]\[BR\]"
	content += "\[b\]Logfile dump completed.\[/b\]"
	if(!chat.computer.create_data_file(filename, content, /datum/computer_file/data/logfile))
		chat.computer.show_error(user, "I/O Error - Check hard drive and free space.")
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/rename_channel(mob/user, datum/computer_file/program/chatclient/chat, datum/ntnet_conversation/conversation)
	var/title = tgui_input_text(user, "Enter a new channel name", "Rename channel", html_decode(conversation.title), max_length = 64, encode = FALSE)
	if(!title || !can_manage(user, chat, conversation))
		return FALSE
	title = sanitizeSafe(title, 64)
	if(!title || title == conversation.title)
		return FALSE
	conversation.add_status_message("Channel renamed from [conversation.title] to [title] by operator.")
	conversation.title = title
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/set_password(mob/user, datum/computer_file/program/chatclient/chat, datum/ntnet_conversation/conversation)
	var/password = tgui_input_text(user, "Enter a new password, or enter 'nopassword' to remove it", "Channel password", encode = FALSE)
	if(!password || !can_manage(user, chat, conversation))
		return FALSE
	password = sanitize(password)
	if(!password)
		return FALSE
	conversation.password = password == "nopassword" ? null : password
	return TRUE

/datum/nano_module/program/computer_chatclient/proc/delete_channel(mob/user, datum/computer_file/program/chatclient/chat, datum/ntnet_conversation/conversation)
	var/answer = tgui_alert(user, "Delete this channel and its message history?", "Delete channel", list("Delete", "Cancel"))
	if(answer != "Delete" || !can_manage(user, chat, conversation))
		return FALSE
	chat.channel = null
	qdel(conversation)
	return TRUE
