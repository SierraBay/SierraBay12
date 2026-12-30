#define NEWSCAST_HOME 1
#define NEWSCAST_VIEW_CHANNEL 2

/datum/computer_file/program/newscast
	filename = "newscast"
	filedesc = "Newscast"
	program_icon_state = "generic"
	program_menu_icon = "image"
	extended_desc = "A newsfeed browser that connects to standard channels, including personalized recommendations that you can't turn off! Requires a connection to NTNet."
	size = 4 // Cloud-based, but requires the software to actually fetch the data
	requires_ntnet = TRUE
	available_on_ntnet = TRUE
	usage_flags = PROGRAM_ALL
	nanomodule_path = /datum/nano_module/program/newscast

/datum/nano_module/program/newscast
	name = "Newscast"
	var/prog_state = NEWSCAST_HOME
	var/notifs_enabled = TRUE
	var/datum/feed_channel/active_channel
	var/datum/feed_network/connected_group

/datum/nano_module/program/newscast/proc/news_alert(announcement)
	if (!notifs_enabled || !announcement)
		return
	program.computer.visible_notification(announcement)
	program.computer.audible_notification("sound/machines/twobeep.ogg")

/datum/nano_module/program/newscast/Destroy()
	if (connected_group)
		LAZYREMOVE(connected_group.news_programs, src)
	. = ..()

/datum/nano_module/program/newscast/Topic(href, href_list)
	if(..())
		return TRUE

	if (href_list["view_channel"])
		// We cache a byond text ref of the selected channel, and use it here to get a proper DM pointer to that channel
		var/datum/feed_channel/new_feed = locate(href_list["view_channel"]) in connected_group.network_channels
		if (istype(new_feed))
			active_channel = new_feed // and then if it's valid, it becomes our new active channel
			prog_state = NEWSCAST_VIEW_CHANNEL
		return TRUE

	else if (href_list["view_photo"])
		var/datum/feed_message/story = locate(href_list["view_photo"]) in active_channel.messages
		if (istype(story) && story.img)
			send_rsc(usr, story.img, "tmp_photo.png")
			var/output = "<html><head><title>photo - [story.author]</title></head>"
			output += "<body style='overflow:hidden; margin:0; text-align:center'>"
			output += "<img src='tmp_photo.png' width='192' style='-ms-interpolation-mode:nearest-neighbor;image-rendering:pixelated;' />"
			output += "</body></html>"
			show_browser(usr, output, "window=book; size=192x192]")
		return TRUE

	else if (href_list["toggle_notifs"])
		notifs_enabled = !notifs_enabled
		return TRUE

	else if (href_list["return_to_home"])
		active_channel = null
		prog_state = NEWSCAST_HOME
		return TRUE

	return FALSE

/datum/nano_module/program/newscast/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

#undef NEWSCAST_HOME
#undef NEWSCAST_VIEW_CHANNEL

#define NEWSCAST_HOME 1

#define NEWSCAST_VIEW_CHANNEL 2

/datum/nano_module/program/newscast/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosNewscast", name)
		ui.open()

/datum/nano_module/program/newscast/proc/clean_newscast_text(raw_text)
	if(!istext(raw_text))
		return ""
	return html_decode(strip_html_properly(raw_text))

/datum/nano_module/program/newscast/proc/sync_feed_network()
	var/datum/computer_file/program/newscast/prog = program
	var/turf/T = get_turf(prog?.computer?.get_physical_host())
	if(!T)
		if(connected_group)
			LAZYREMOVE(connected_group.news_programs, src)
			connected_group = null
		active_channel = null
		prog_state = NEWSCAST_HOME
		return FALSE

	if(!connected_group)
		for(var/datum/feed_network/G as anything in news_network)
			if(T.z in G.z_levels)
				connected_group = G
				LAZYADD(G.news_programs, src)
				break
	else if(!(T.z in connected_group.z_levels))
		prog.computer.visible_error("Newscaster connection lost. Attempting to re-establish.")
		LAZYREMOVE(connected_group.news_programs, src)
		connected_group = null
		active_channel = null
		prog_state = NEWSCAST_HOME

	return !!connected_group

/datum/nano_module/program/newscast/tgui_static_data(mob/user)
	var/list/data = list()
	data["company_name"] = GLOB.using_map.company_name
	data["station_name"] = station_name()
	return data

/datum/nano_module/program/newscast/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/has_network = sync_feed_network()

	data["has_network"] = has_network
	data["notifs_enabled"] = !!notifs_enabled
	data["prog_state"] = prog_state
	data["channels"] = list()
	data["active_channel"] = null
	data["active_stories"] = list()

	if(!has_network)
		return data

	if(active_channel && !(active_channel in connected_group.network_channels))
		active_channel = null
		prog_state = NEWSCAST_HOME

	var/list/channels = list()
	for(var/datum/feed_channel/channel as anything in connected_group.network_channels)
		channels += list(list(
			"ref" = "\ref[channel]",
			"id" = channel.channel_id,
			"name" = clean_newscast_text(channel.channel_name),
			"author" = clean_newscast_text(channel.author),
			"admin" = !!channel.is_admin_channel,
			"censored" = !!channel.censored,
			"story_count" = length(channel.messages),
		))
	data["channels"] = channels

	if(active_channel)
		data["active_channel"] = list(
			"ref" = "\ref[active_channel]",
			"id" = active_channel.channel_id,
			"name" = clean_newscast_text(active_channel.channel_name),
			"author" = clean_newscast_text(active_channel.author),
			"admin" = !!active_channel.is_admin_channel,
			"censored" = !!active_channel.censored,
		)
		if(!active_channel.censored)
			var/list/stories = list()
			for(var/i in 1 to length(active_channel.messages))
				var/datum/feed_message/message = active_channel.messages[i]
				stories += list(list(
					"story_ref" = "\ref[message]",
					"author" = clean_newscast_text(message.author),
					"body" = clean_newscast_text(message.body),
					"timestamp" = message.time_stamp,
					"message_type" = message.message_type,
					"caption" = clean_newscast_text(message.caption),
					"photo" = isicon(message.img) ? tgui_single_frame_icon_base64(message.img, "newscaster_photo_[active_channel.channel_id]_[i]") : null,
				))
			data["active_stories"] = stories

	return data

/datum/nano_module/program/newscast/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("toggle_notifs")
			notifs_enabled = !notifs_enabled
			return TRUE
		if("return_to_home")
			active_channel = null
			prog_state = NEWSCAST_HOME
			return TRUE
		if("view_channel")
			if(!sync_feed_network() || !istext(params["ref"]))
				return FALSE
			for(var/datum/feed_channel/channel as anything in connected_group.network_channels)
				if("\ref[channel]" == params["ref"])
					active_channel = channel
					prog_state = NEWSCAST_VIEW_CHANNEL
					return TRUE
			return FALSE

	return FALSE

#undef NEWSCAST_HOME

#undef NEWSCAST_VIEW_CHANNEL
