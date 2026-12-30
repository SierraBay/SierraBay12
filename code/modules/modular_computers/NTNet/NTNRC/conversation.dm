var/global/ntnrc_uid = 0

/datum/ntnet_conversation
	var/id = null
	var/title = "Untitled Conversation"
	var/datum/computer_file/program/chatclient/operator // "Administrator" of this channel. Creator starts as channel's operator,
	var/list/messages = list()
	// [SIERRA-ADD] Stable message IDs for the TGUI transcript and unread indicator.
	var/message_count = 0
	var/list/clients = list()
	var/password
	var/source_z

/datum/ntnet_conversation/New(_z)
	source_z = _z
	id = ntnrc_uid
	ntnrc_uid++
	if(ntnet_global)
		ntnet_global.chat_channels.Add(src)
	..()

// [SIERRA-EDIT] Keep text, timestamps and sender identity separate for TGUI.
/datum/ntnet_conversation/Destroy()
	ntnet_global?.chat_channels.Remove(src)
	for(var/datum/computer_file/program/chatclient/client as anything in clients)
		if(client.channel == src)
			client.channel = null
	clients.Cut()
	operator = null
	return ..()

/datum/ntnet_conversation/proc/add_message(message, username, sender_id)
	get_messages()
	message_count++
	messages += list(list(
		"id" = message_count,
		"time" = stationtime2text(),
		"author" = username,
		"sender" = sender_id,
		"text" = message,
	))
	if(length(messages) > 50)
		messages.Cut(1, length(messages) - 49)

/datum/ntnet_conversation/proc/add_status_message(message)
	add_message(message)

/// Preserve transcripts from channels already open during a code reload.
/datum/ntnet_conversation/proc/get_messages()
	if(!length(messages) || !istext(messages[1]))
		return messages
	for(var/i in 1 to length(messages))
		var/line = messages[i]
		// The old log has a five-character time followed by a space.
		var/body = copytext(line, 7)
		var/author
		var/separator = findtext(body, ": ")
		if(findtext(body, "-!- ", 1, 5))
			body = copytext(body, 5)
		else if(separator)
			author = copytext(body, 1, separator)
			body = copytext(body, separator + 2)
		messages[i] = list("id" = i, "time" = copytext(line, 1, 6), "author" = author, "text" = body)
	message_count = length(messages)
	return messages
// [/SIERRA-EDIT]

/datum/ntnet_conversation/proc/add_client(datum/computer_file/program/chatclient/C)
	if(!istype(C))
		return
	clients.Add(C)
	add_status_message("[C.username] has joined the channel.")
	// No operator, so we assume the channel was empty. Assign this user as operator.
	if(!operator)
		changeop(C)

/datum/ntnet_conversation/proc/remove_client(datum/computer_file/program/chatclient/C)
	if(!istype(C) || !(C in clients))
		return
	clients.Remove(C)
	add_status_message("[C.username] has left the channel.")

	// Channel operator left, pick new operator
	if(C == operator)
		operator = null
		if(length(clients))
			var/datum/computer_file/program/chatclient/newop = pick(clients)
			changeop(newop)


/datum/ntnet_conversation/proc/changeop(datum/computer_file/program/chatclient/newop)
	if(istype(newop))
		operator = newop
		add_status_message("Channel operator status transferred to [newop.username].")

/datum/ntnet_conversation/proc/change_title(newtitle, datum/computer_file/program/chatclient/client)
	if(operator != client)
		return 0 // Not Authorised

	add_status_message("[client.username] has changed channel title from [title] to [newtitle]")
	title = newtitle
