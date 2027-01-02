/client/proc/set_chat_output(use_browser)
	// Separate panes prevent BYOND 516 from revealing legacy output over the chat.
	if(winexists(src, "legacy_output_selector"))
		winset(src, "legacy_output_selector", use_browser ? "left=output_browser" : "left=output_legacy")
		return
	// Preserve chat switching for custom skins using the original layout.
	winset(src, "output", use_browser ? "is-visible=false" : "is-visible=true;is-disabled=false")
	winset(src, "browseroutput", use_browser ? "is-disabled=false;is-visible=true" : "is-disabled=true;is-visible=false")

/proc/log_tgui(user_or_client, text, context)
	if(!text)
		return
	var/prefix = "TGUI[context ? " ([context])" : ""] [key_name(user_or_client)]:"
	if(config.log_debug)
		game_log("DEBUG", "[prefix] [text]")
	// Same as log_debug(), but the file gets the text as is
	to_debug_listeners("[prefix] [html_encode(text)]")

/// Return HTML to load an asset URL, including assets hosted on a CDN.
/proc/url2htmlloader(url)
	return {"<html><head><meta http-equiv="refresh" content="0;URL='[url]'"/></head><body onLoad="parent.location='[url]'"></body></html>"}

/// Donor list inputs distinguish objects sharing the same display name.
/proc/avoid_assoc_duplicate_keys(input_key, list/used_key_list)
	if(!input_key || !istype(used_key_list))
		return
	if(used_key_list[input_key])
		used_key_list[input_key]++
		input_key = "[input_key] ([used_key_list[input_key]])"
	else
		used_key_list[input_key] = 1
	return input_key

/proc/stripped_input(mob/user, message = "", title = "", default = "", max_length = MAX_MESSAGE_LEN, no_trim = FALSE)
	var/user_input = input(user, message, title, default) as text|null
	if(isnull(user_input))
		return
	user_input = html_encode(user_input)
	return copytext_char(no_trim ? user_input : trimtext(user_input), 1, max_length + 1)

/proc/stripped_multiline_input(mob/user, message = "", title = "", default = "", max_length = MAX_MESSAGE_LEN, no_trim = FALSE)
	var/user_input = input(user, message, title, default) as message|null
	if(isnull(user_input))
		return
	user_input = html_encode(user_input)
	return copytext_char(no_trim ? user_input : trimtext(user_input), 1, max_length + 1)

/datum/tgui/Destroy()
	if(!closing)
		close(can_be_suspended = FALSE)
	user = null
	src_object = null
	window = null
	state = null
	parent_ui = null
	children = null
	return ..()

/datum/tgui_window/Destroy()
	clear_oversized_payloads()
	if(locked_by && !QDELETED(locked_by))
		locked_by.close(can_be_suspended = FALSE)
	if(client?.tgui_windows?[id] == src)
		client.tgui_windows -= id
	client = null
	locked_by = null
	subscriber_object = null
	subscriber_delegate = null
	message_queue = null
	sent_assets = null
	initial_assets = null
	return ..()

/datum/tgui_module/Destroy()
	host = null
	return ..()

/// Return a cached PNG or just its appearance key without rendering the icon.
/proc/tgui_item_icon_base64(item_or_path, key_only = FALSE)
	var/static/list/tgui_item_icon_cache = list()
	var/icon_file = null
	var/icon_state_name = null
	var/item_color = null

	if(istype(item_or_path, /atom))
		var/atom/A = item_or_path
		icon_file = A.icon
		icon_state_name = A.icon_state
		item_color = A.color
		if(!icon_state_name && istype(A, /obj/item/reagent_containers/food/drinks/glass2))
			var/obj/item/reagent_containers/food/drinks/glass2/G = A
			icon_state_name = G.base_icon
	else if(ispath(item_or_path, /atom))
		var/atom/P = item_or_path
		icon_file = initial(P.icon)
		icon_state_name = initial(P.icon_state)
		item_color = initial(P.color)
		if(!icon_state_name && ispath(P, /obj/item/reagent_containers/food/drinks/glass2))
			var/obj/item/reagent_containers/food/drinks/glass2/G = P
			icon_state_name = initial(G.base_icon)

	if(!icon_file || !icon_state_name)
		return null

	var/color_key = istext(item_color) ? item_color : ""
	var/cache_key = "[icon_file]|[icon_state_name]|[color_key]"
	if(key_only)
		return cache_key
	if(!tgui_item_icon_cache[cache_key])
		var/list/states = icon_states(icon_file)
		if(!(icon_state_name in states))
			return null
		var/icon/I = icon(icon_file, icon_state_name, SOUTH, 1)
		if(!isicon(I) || I.Width() <= 0)
			return null
		if(color_key)
			I.Blend(color_key, ICON_MULTIPLY)
		tgui_item_icon_cache[cache_key] = icon2base64(I, md5(cache_key))
	return tgui_item_icon_cache[cache_key]

/proc/tgui_single_frame_icon_base64(icon/source_icon, cache_key = "tgui_photo")
	if(!isicon(source_icon))
		return null
	var/list/states = icon_states(source_icon)
	var/state_name = ("" in states) ? "" : (length(states) ? states[1] : "")
	var/icon/single_frame = icon(source_icon, state_name, SOUTH, 1)
	if(!isicon(single_frame) || single_frame.Width() <= 0)
		single_frame = icon(source_icon, state_name, frame = 1)
	if(!isicon(single_frame) || single_frame.Width() <= 0)
		return icon2base64(source_icon, cache_key)
	return icon2base64(single_frame, cache_key)

/// Builds structured crew manifest departments data shared across NTOS TGUI programs.
/proc/tgui_build_manifest_departments()
	var/list/dept_data = list(
		list("id" = "command", "name" = "Heads of Staff", "flag" = COM, "entries" = list()),
		list("id" = "support", "name" = "Command Support", "flag" = SPT, "entries" = list()),
		list("id" = "science", "name" = "Research", "flag" = SCI, "entries" = list()),
		list("id" = "security", "name" = "Security", "flag" = SEC, "entries" = list()),
		list("id" = "medical", "name" = "Medical", "flag" = MED, "entries" = list()),
		list("id" = "engineering", "name" = "Engineering", "flag" = ENG, "entries" = list()),
		list("id" = "supply", "name" = "Supply", "flag" = SUP, "entries" = list()),
		list("id" = "exploration", "name" = "Exploration", "flag" = EXP, "entries" = list()),
		list("id" = "service", "name" = "Service", "flag" = SRV, "entries" = list()),
		list("id" = "civilian", "name" = "Civilian", "flag" = CIV, "entries" = list()),
		list("id" = "misc", "name" = "Miscellaneous", "flag" = MSC, "entries" = list()),
		list("id" = "silicon", "name" = "Silicon", "flag" = null, "entries" = list()),
	)

	var/list/misc_entries
	var/list/silicon_entries
	for(var/list/department as anything in dept_data)
		if(department["flag"] == MSC)
			misc_entries = department["entries"]
		else if(isnull(department["flag"]))
			silicon_entries = department["entries"]

	var/has_ranks = !!(GLOB.using_map.flags & MAP_HAS_RANK)
	for(var/datum/computer_file/report/crew_record/CR as anything in GLOB.all_crew_records)
		var/crew_name = html_decode(CR.get_formal_name())
		var/crew_rank = html_decode(CR.get_job())
		var/crew_status = CR.get_status()

		var/mil_rank = null
		var/mil_rank_title = null
		var/mil_rank_job_prefix = FALSE
		if(has_ranks)
			var/datum/mil_branch/branch_obj = GLOB.mil_branches.get_branch(CR.get_branch())
			var/datum/mil_rank/rank_obj = GLOB.mil_branches.get_rank(CR.get_branch(), CR.get_rank())
			if(branch_obj && rank_obj)
				mil_rank = rank_obj.name_short
				mil_rank_title = "[rank_obj.name], [branch_obj.name]"
				mil_rank_job_prefix = !!rank_obj.name_short_job_prefix

		var/list/entry = list(
			"name" = crew_name,
			"rank" = crew_rank,
			"status" = crew_status,
			"mil_rank" = mil_rank,
			"mil_rank_title" = mil_rank_title,
			"mil_rank_job_prefix" = mil_rank_job_prefix,
		)

		var/datum/job/job = SSjobs.get_by_title(CR.get_job())
		var/found_place = FALSE
		if(job)
			for(var/list/department as anything in dept_data)
				if(department["flag"] && (job.department_flag & department["flag"]))
					var/list/entries = department["entries"]
					entries += list(entry)
					found_place = TRUE
		if(!found_place)
			misc_entries += list(entry)

	for(var/mob/living/silicon/ai/ai in SSmobs.mob_list)
		silicon_entries += list(list(
			"name" = html_decode(ai.name),
			"rank" = "Artificial Intelligence",
			"status" = "",
			"mil_rank" = null,
			"mil_rank_title" = null,
			"mil_rank_job_prefix" = FALSE,
		))

	for(var/mob/living/silicon/robot/robot in SSmobs.mob_list)
		if(robot.module && robot.module.hide_on_manifest)
			continue
		silicon_entries += list(list(
			"name" = html_decode(robot.name),
			"rank" = html_decode("[robot.modtype] [robot.braintype]"),
			"status" = "",
			"mil_rank" = null,
			"mil_rank_title" = null,
			"mil_rank_job_prefix" = FALSE,
		))

	var/list/result = list()
	for(var/list/department as anything in dept_data)
		var/list/entries = department["entries"]
		if(length(entries))
			result += list(list(
				"id" = department["id"],
				"name" = department["name"],
				"entries" = entries,
			))
	return result

/// Generates pseudo-binary progress strings for NTNet hacking/DoS UIs.
/proc/tgui_generate_binary_noise(percentage, rows = 10, cols = 20)
	var/clamped = clamp(round(percentage), 0, 100)
	var/list/strings = list()
	for(var/j in 1 to rows)
		var/line = ""
		for(var/i in 1 to cols)
			line += "[prob(clamped)]"
		strings += line
	return strings



