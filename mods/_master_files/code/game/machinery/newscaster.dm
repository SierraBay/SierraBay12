/obj/machinery/newscaster/Destroy()
	QDEL_NULL(photo_data)
	return ..()

/obj/machinery/newscaster/interface_interact(mob/user)
	if(!istype(user, /mob/living/carbon/human) && !istype(user, /mob/living/silicon) && !isobserver(user))
		return FALSE
	tgui_interact(user)
	return TRUE

/obj/machinery/newscaster/interact(mob/user)
	interface_interact(user)

/obj/machinery/newscaster/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Newscaster", name)
		ui.open()

/obj/machinery/newscaster/proc/clean_newscaster_text(raw_text)
	if(!istext(raw_text))
		return ""
	return html_decode(strip_html_properly(raw_text))

/obj/machinery/newscaster/proc/encode_newscaster_photo(icon/photo_icon, cache_key)
	if(!isicon(photo_icon))
		return null
	return icon2base64(photo_icon, cache_key)

/obj/machinery/newscaster/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(isliving(user))
		scan_user(user)
	else
		scanned_user = "Observer"

	var/list/data = list()
	data["unit_no"] = unit_no
	data["security_caster"] = !!securityCaster
	data["scanned_user"] = clean_newscaster_text(scanned_user)
	data["paper_remaining"] = paper_remaining
	data["company_name"] = GLOB.using_map.company_name
	data["station_name"] = station_name()
	data["has_photo"] = !!(photo_data && photo_data.photo)
	data["photo_preview"] = (photo_data && photo_data.photo && isicon(photo_data.photo.img)) ? encode_newscaster_photo(photo_data.photo.img, "news_preview_[TGUI_REF(photo_data.photo)]") : null

	var/list/channels_data = list()
	var/total_messages = 0
	var/active_channels = 0
	if(connected_group)
		for(var/datum/feed_channel/FC as anything in connected_group.network_channels)
			if(!FC.censored)
				active_channels++
				total_messages += length(FC.messages)
			var/list/msgs_data = list()
			for(var/i in 1 to length(FC.messages))
				var/datum/feed_message/MSG = FC.messages[i]
				msgs_data += list(list(
					"index" = i,
					"ref" = "\ref[MSG]",
					"author" = clean_newscaster_text(MSG.author),
					"body" = clean_newscaster_text(MSG.body),
					"message_type" = MSG.message_type,
					"time_stamp" = MSG.time_stamp,
					"is_admin" = !!MSG.is_admin_message,
					"caption" = clean_newscaster_text(MSG.caption),
					"photo" = isicon(MSG.img) ? encode_newscaster_photo(MSG.img, "newscaster_photo_[FC.channel_id]_[i]") : null,
					"body_censored" = (MSG.body == "\[REDACTED\]" || MSG.body == "<B>\[REDACTED\]</B>"),
					"author_censored" = (MSG.author == "\[REDACTED\]" || MSG.author == "<B>\[REDACTED\]</B>"),
				))
			var/can_post = (!FC.locked || FC.author == scanned_user) && !FC.censored
			channels_data += list(list(
				"ref" = "\ref[FC]",
				"id" = FC.channel_id,
				"name" = clean_newscaster_text(FC.channel_name),
				"author" = clean_newscaster_text(FC.author),
				"locked" = !!FC.locked,
				"censored" = !!FC.censored,
				"is_admin" = !!FC.is_admin_channel,
				"views" = FC.views,
				"can_post" = !!can_post,
				"author_censored" = (FC.author == "\[REDACTED\]" || FC.author == "<B>\[REDACTED\]</B>"),
				"messages" = msgs_data,
			))

		if(connected_group.wanted_issue)
			var/datum/feed_message/W = connected_group.wanted_issue
			data["wanted_issue"] = list(
				"criminal" = clean_newscaster_text(W.author),
				"description" = clean_newscaster_text(W.body),
				"prosecutor" = clean_newscaster_text(W.backup_author),
				"is_admin" = !!W.is_admin_message,
				"photo" = isicon(W.img) ? encode_newscaster_photo(W.img, "newscaster_wanted_[TGUI_REF(W)]") : null,
			)
		else
			data["wanted_issue"] = null

	data["channels"] = channels_data
	data["total_messages"] = total_messages
	data["active_channels"] = active_channels
	return data

/obj/machinery/newscaster/proc/find_feed_channel_by_ref(ref_str)
	if(!connected_group || !istext(ref_str))
		return null
	for(var/datum/feed_channel/FC as anything in connected_group.network_channels)
		if("\ref[FC]" == ref_str)
			return FC
	return null

/obj/machinery/newscaster/proc/find_feed_message_by_ref(ref_str)
	if(!connected_group || !istext(ref_str))
		return null
	for(var/datum/feed_channel/FC as anything in connected_group.network_channels)
		for(var/datum/feed_message/MSG as anything in FC.messages)
			if("\ref[MSG]" == ref_str)
				return MSG
	return null

/obj/machinery/newscaster/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	if(!connected_group)
		return FALSE

	if(isliving(usr))
		scan_user(usr)

	switch(action)
		if("rescan")
			return TRUE
		if("view_channel")
			var/datum/feed_channel/FC = find_feed_channel_by_ref(params["channel_ref"])
			if(!FC)
				return FALSE
			FC.views++
			return TRUE
		if("attach_photo")
			AttachPhoto(usr)
			return TRUE
		if("clear_photo")
			if(photo_data)
				QDEL_NULL(photo_data)
			return TRUE
		if("create_channel")
			var/new_name = sanitizeSafe(params["name"], MAX_LNAME_LEN, encode = 0)
			var/is_locked = !!params["locked"]
			if(!new_name || new_name == "\[REDACTED\]" || scanned_user == "Unknown")
				to_chat(usr, SPAN_WARNING("Cannot create feed channel: verify your ID and provide a valid channel name."))
				return FALSE
			for(var/datum/feed_channel/FC as anything in connected_group.network_channels)
				var/owner_name = (FC.author == "\[REDACTED\]" || FC.author == "<B>\[REDACTED\]</B>") ? FC.backup_author : FC.author
				if(owner_name == scanned_user)
					to_chat(usr, SPAN_WARNING("There already exists a feed channel under your name."))
					return FALSE
				if(FC.channel_name == new_name)
					to_chat(usr, SPAN_WARNING("Channel name already in use."))
					return FALSE
			connected_group.CreateFeedChannel(new_name, scanned_user, is_locked)
			to_chat(usr, SPAN_NOTICE("Feed channel '[new_name]' created."))
			return TRUE
		if("submit_story")
			var/datum/feed_channel/FC = find_feed_channel_by_ref(params["channel_ref"])
			var/story_body = sanitize(params["body"], encode = 0)
			if(!FC || FC.censored || (FC.locked && FC.author != scanned_user))
				to_chat(usr, SPAN_WARNING("You cannot post to that feed channel."))
				return FALSE
			if(!story_body || story_body == "\[REDACTED\]" || scanned_user == "Unknown")
				to_chat(usr, SPAN_WARNING("Cannot submit story: verify your ID and provide a valid message."))
				return FALSE
			var/obj/item/photo/attached = photo_data ? photo_data.photo : null
			connected_group.SubmitArticle(story_body, scanned_user, FC.channel_name, attached, 0)
			if(photo_data)
				QDEL_NULL(photo_data)
			to_chat(usr, SPAN_NOTICE("Feed story submitted to [FC.channel_name]."))
			return TRUE
		if("print_paper")
			if(!paper_remaining)
				to_chat(usr, SPAN_WARNING("Unable to print newspaper. Insufficient paper."))
				return FALSE
			print_paper()
			to_chat(usr, SPAN_NOTICE("Newspaper printed."))
			return TRUE

	if(!securityCaster)
		return FALSE

	switch(action)
		if("submit_wanted")
			var/criminal = sanitizeSafe(params["criminal"], MAX_LNAME_LEN, encode = 0)
			var/description = sanitize(params["description"], encode = 0)
			if(!criminal || criminal == "\[REDACTED\]" || !description || description == "\[REDACTED\]" || scanned_user == "Unknown")
				to_chat(usr, SPAN_WARNING("Cannot publish wanted issue: verify your ID and fill all required fields."))
				return FALSE
			if(connected_group.wanted_issue)
				if(connected_group.wanted_issue.is_admin_message)
					to_chat(usr, SPAN_WARNING("The wanted issue was distributed by a [GLOB.using_map.company_name] higher-up and cannot be edited."))
					return FALSE
				connected_group.wanted_issue.author = criminal
				connected_group.wanted_issue.body = description
				connected_group.wanted_issue.backup_author = scanned_user
				if(photo_data?.photo)
					connected_group.wanted_issue.img = photo_data.photo.img
					QDEL_NULL(photo_data)
				to_chat(usr, SPAN_NOTICE("Wanted issue updated."))
				return TRUE
			var/datum/feed_message/WANTED = new /datum/feed_message
			WANTED.author = criminal
			WANTED.body = description
			WANTED.backup_author = scanned_user
			if(photo_data?.photo)
				WANTED.img = photo_data.photo.img
				QDEL_NULL(photo_data)
			connected_group.wanted_issue = WANTED
			connected_group.alert_readers()
			to_chat(usr, SPAN_NOTICE("Wanted issue published."))
			return TRUE
		if("cancel_wanted")
			if(!connected_group.wanted_issue)
				return FALSE
			if(connected_group.wanted_issue.is_admin_message)
				to_chat(usr, SPAN_WARNING("The wanted issue was distributed by a [GLOB.using_map.company_name] higher-up and cannot be removed."))
				return FALSE
			connected_group.wanted_issue = null
			for(var/obj/machinery/newscaster/NEWSCASTER as anything in connected_group.newscasters)
				NEWSCASTER.update_icon()
			to_chat(usr, SPAN_NOTICE("Wanted issue removed."))
			return TRUE
		if("censor_channel_author")
			var/datum/feed_channel/FC = find_feed_channel_by_ref(params["channel_ref"])
			if(!FC || FC.is_admin_channel)
				return FALSE
			if(FC.author != "<B>\[REDACTED\]</B>")
				FC.backup_author = FC.author
				FC.author = "<B>\[REDACTED\]</B>"
			else
				FC.author = FC.backup_author
			FC.update()
			return TRUE
		if("censor_story_author")
			var/datum/feed_message/MSG = find_feed_message_by_ref(params["message_ref"])
			if(!MSG || MSG.is_admin_message)
				return FALSE
			if(MSG.author != "<B>\[REDACTED\]</B>")
				MSG.backup_author = MSG.author
				MSG.author = "<B>\[REDACTED\]</B>"
			else
				MSG.author = MSG.backup_author
			MSG.parent_channel.update()
			return TRUE
		if("censor_story_body")
			var/datum/feed_message/MSG = find_feed_message_by_ref(params["message_ref"])
			if(!MSG || MSG.is_admin_message)
				return FALSE
			if(MSG.body != "<B>\[REDACTED\]</B>")
				MSG.backup_body = MSG.body
				MSG.backup_caption = MSG.caption
				MSG.backup_img = MSG.img
				MSG.body = "<B>\[REDACTED\]</B>"
				MSG.caption = "<B>\[REDACTED\]</B>"
				MSG.img = null
			else
				MSG.body = MSG.backup_body
				MSG.caption = MSG.backup_caption
				MSG.img = MSG.backup_img
			MSG.parent_channel.update()
			return TRUE
		if("toggle_d_notice")
			var/datum/feed_channel/FC = find_feed_channel_by_ref(params["channel_ref"])
			if(!FC || FC.is_admin_channel)
				return FALSE
			FC.censored = !FC.censored
			FC.update()
			return TRUE
