// [SIERRA-EDIT] - Migrate Song Editor from NanoUI to TGUI 6
/datum/nano_module/song_editor
	name = "Song Editor"
	available_to_ai = 0
	var/datum/synthesized_song/song
	var/show_help = FALSE
	var/page = 1

/datum/nano_module/song_editor/New(host, topic_manager, datum/synthesized_song/song)
	..()
	src.host = host
	src.song = song

/datum/nano_module/song_editor/Destroy()
	song = null
	return ..()

/datum/nano_module/song_editor/tgui_host(mob/user)
	return host ? host : src

/datum/nano_module/song_editor/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/datum/nano_module/song_editor/proc/pages()
	if(!song)
		return 1
	return max(1, ceil(length(song.lines) / GLOB.musical_config.song_editor_lines_per_page))

/datum/nano_module/song_editor/proc/current_page()
	if(!song)
		return 1
	var/total = pages()
	if(song.playing && song.current_line > 0)
		return clamp(ceil(song.current_line / GLOB.musical_config.song_editor_lines_per_page), 1, total)
	return clamp(page, 1, total)

/datum/nano_module/song_editor/proc/page_bounds(page_num)
	var/total_lines = song ? length(song.lines) : 0
	if(!total_lines)
		return list(1, 0)
	var/per_page = GLOB.musical_config.song_editor_lines_per_page
	return list(
		clamp(1 + per_page * (page_num - 1), 1, total_lines),
		min(per_page * page_num, total_lines)
	)

/datum/nano_module/song_editor/ui_interact(mob/user, ui_key = "song_editor", datum/nanoui/ui = null, force_open = 0)
	tgui_interact(user)

/datum/nano_module/song_editor/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	if(!song)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SongEditor", name, parent_ui)
		ui.open()

/datum/nano_module/song_editor/tgui_static_data(mob/user)
	return list(
		"max_lines" = GLOB.musical_config.max_lines,
		"max_line_length" = GLOB.musical_config.max_line_length,
		"lines_per_page" = GLOB.musical_config.song_editor_lines_per_page,
		"tick_lag" = world.tick_lag,
	)

/datum/nano_module/song_editor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/cur_page = current_page()
	var/total_pages = pages()
	var/per_page = GLOB.musical_config.song_editor_lines_per_page
	var/page_offset = per_page * (cur_page - 1)
	var/list/line_entries = list()

	if(song && length(song.lines))
		var/list/line_bounds = page_bounds(cur_page)
		var/start_idx = line_bounds[1]
		var/end_idx = line_bounds[2]
		if(start_idx <= end_idx)
			for(var/i in start_idx to end_idx)
				line_entries += list(list(
					"num" = i,
					"text" = song.lines[i],
				))

	data["lines"] = line_entries
	data["total_lines"] = song ? length(song.lines) : 0
	data["active_line"] = song ? song.current_line : 0
	data["playing"] = song ? (song.playing ? TRUE : FALSE) : FALSE
	data["show_help"] = show_help
	data["page_num"] = cur_page
	data["total_pages"] = total_pages
	data["page_offset"] = page_offset
	return data

/datum/nano_module/song_editor/proc/notify_song_changed()
	if(!song)
		return
	song.song_version++
	if(host)
		SStgui.update_uis(host)

/datum/nano_module/song_editor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!song)
		return FALSE

	switch(action)
		if("newline")
			if(length(song.lines) >= GLOB.musical_config.max_lines)
				return FALSE
			var/newline = params["text"]
			if(!istext(newline))
				newline = tgui_input_text(ui.user, "Enter your line:", "New Line", max_length = GLOB.musical_config.max_line_length, encode = FALSE)
			if(!istext(newline) || QDELETED(src) || !song || tgui_status(ui.user, state) != STATUS_INTERACTIVE)
				return FALSE
			newline = trim_right(trim_left(newline))
			if(!length(newline))
				return FALSE
			if(length(song.lines) >= GLOB.musical_config.max_lines)
				return FALSE
			if(length(newline) > GLOB.musical_config.max_line_length)
				newline = copytext(newline, 1, GLOB.musical_config.max_line_length + 1)
			song.lines.Add(newline)
			page = pages()
			notify_song_changed()
			return TRUE

		if("deleteline")
			var/num = text2num(params["line"])
			if(!isnum(num) || isnan(num) || isinf(num))
				return FALSE
			num = round(num)
			if(num < 1 || num > length(song.lines))
				return FALSE
			song.lines.Cut(num, num + 1)
			page = clamp(page, 1, pages())
			notify_song_changed()
			return TRUE

		if("modifyline")
			var/num = text2num(params["line"])
			if(!isnum(num) || isnan(num) || isinf(num))
				return FALSE
			num = round(num)
			if(num < 1 || num > length(song.lines))
				return FALSE
			var/content = params["text"]
			if(!istext(content))
				content = tgui_input_text(ui.user, "Enter your line:", "Edit Line [num]", default = song.lines[num], max_length = GLOB.musical_config.max_line_length, encode = FALSE)
			if(QDELETED(src) || !song || tgui_status(ui.user, state) != STATUS_INTERACTIVE)
				return FALSE
			if(num < 1 || num > length(song.lines))
				return FALSE
			if(!istext(content))
				return FALSE
			content = trim_right(trim_left(content))
			if(!length(content))
				return FALSE
			if(length(content) > GLOB.musical_config.max_line_length)
				content = copytext(content, 1, GLOB.musical_config.max_line_length + 1)
			song.lines[num] = content
			notify_song_changed()
			return TRUE

		if("help")
			var/val = text2num(params["value"])
			show_help = isnum(val) ? (val ? TRUE : FALSE) : !show_help
			return TRUE

		if("next_page")
			page = clamp(current_page() + 1, 1, pages())
			return TRUE

		if("prev_page")
			page = clamp(current_page() - 1, 1, pages())
			return TRUE

		if("last_page")
			page = pages()
			return TRUE

		if("first_page")
			page = 1
			return TRUE

		if("set_page")
			var/target_page = text2num(params["page"])
			if(!isnum(target_page) || isnan(target_page) || isinf(target_page))
				return FALSE
			page = clamp(round(target_page), 1, pages())
			return TRUE

	return FALSE
// [/SIERRA-EDIT]
