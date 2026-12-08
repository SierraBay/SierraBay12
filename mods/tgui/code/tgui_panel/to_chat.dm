/*!
 * Copyright (c) 2020 Aleksej Komarov
 * SPDX-License-Identifier: MIT
 */

/proc/_tgchat_resolve_client(thing)
	if(!thing)
		return null
	if(isclient(thing))
		return thing
	if(ismob(thing))
		var/mob/M = thing
		return M.client
	if(istype(thing, /datum/mind))
		var/datum/mind/mind = thing
		return mind.current?.client
	return null

/proc/_tgchat_prepare_html(target, html, handle_whitespace = TRUE)
	html = replacetext(html, "\improper", "")
	html = replacetext(html, "\proper", "")
	if(handle_whitespace)
		html = replacetext(html, "\n", "<br>")
		html = replacetext(html, "\t", "[FOURSPACES][FOURSPACES]")
	if(findtext(html, "<IMG CLASS=icon"))
		var/regex/i = new(@/<IMG CLASS=icon SRC=(\[[^]]+])(?: ICONSTATE='([^']+)')?>/, "g")
		while(i.Find_char(html))
			html = copytext(html, 1, i.index) + icon2html(locate(i.group[1]), target, icon_state = i.group[2]) + copytext(html, i.next)
	return html

/**
 * Circumvents the message queue and sends the message to the recipient (target) as soon as possible.
 */
/proc/to_chat_immediate(target, html, type, text, avoid_highlighting = FALSE, handle_whitespace = TRUE, trailing_newline = TRUE, confidential = FALSE)
	// Useful where the integer 0 is the entire message. Use case is enabling to_chat(target, some_boolean) while preventing to_chat(target, "")
	html = "[html]"
	text = "[text]"

	if(!target)
		return
	if(!html && !text)
		CRASH("Empty or null string in to_chat proc call.")
	if(target == world)
		target = GLOB.clients

	if(html)
		html = _tgchat_prepare_html(target, html, handle_whitespace)

	if(!type)
		if(ismob(target))
			var/mob/M = target
			if(M._examine_chat_buffer)
				if(html)
					M._examine_chat_buffer += html
				else if(text)
					M._examine_chat_buffer += html_encode(text)
				return
		else if(isclient(target))
			var/client/C = target
			if(C.mob?._examine_chat_buffer)
				if(html)
					C.mob._examine_chat_buffer += html
				else if(text)
					C.mob._examine_chat_buffer += html_encode(text)
				return

	// Build a message
	var/list/message = list()
	if(type)
		message["type"] = type
	if(text)
		message["text"] = text
	if(html)
		message["html"] = html
	if(avoid_highlighting)
		message["avoidHighlighting"] = avoid_highlighting

	// send it immediately
	SSchat.send_immediate(target, message)

/**
 * Sends the message to the recipient (target).
 *
 * Recommended way to write to_chat calls:
 * ```
 * to_chat(client, "You have found <strong>[object]</strong>", MESSAGE_TYPE_INFO)
 * ```
 * Always remember to close spans!
 */
/proc/to_chat(target, html, type, text, avoid_highlighting, handle_whitespace = TRUE, trailing_newline = TRUE, confidential = FALSE)
	if(!Master?.current_runlevel || Master.current_runlevel == RUNLEVEL_INIT || !SSchat)
		to_chat_immediate(target, html, type, text, avoid_highlighting, handle_whitespace, trailing_newline, confidential)
		return

	// Useful where the integer 0 is the entire message. Use case is enabling to_chat(target, some_boolean) while preventing to_chat(target, "")
	html = "[html]"
	text = "[text]"

	if(!target)
		return
	if(!html && !text)
		CRASH("Empty or null string in to_chat proc call.")
	if(target == world)
		target = GLOB.clients

	if(html)
		html = _tgchat_prepare_html(target, html, handle_whitespace)

	if(!type)
		if(ismob(target))
			var/mob/M = target
			if(M._examine_chat_buffer)
				if(html)
					M._examine_chat_buffer += html
				else if(text)
					M._examine_chat_buffer += html_encode(text)
				return
		else if(isclient(target))
			var/client/C = target
			if(C.mob?._examine_chat_buffer)
				if(html)
					C.mob._examine_chat_buffer += html
				else if(text)
					C.mob._examine_chat_buffer += html_encode(text)
				return

	// Build a message
	var/list/message = list()
	if(type)
		message["type"] = type
	if(text)
		message["text"] = text
	if(html)
		message["html"] = html
	if(avoid_highlighting)
		message["avoidHighlighting"] = avoid_highlighting
	SSchat.queue(target, message)
