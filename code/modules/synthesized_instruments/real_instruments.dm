//This is the combination of logic pertaining music
//An atom should use the logic and call it as it wants
/datum/real_instrument
	var/datum/instrument/instruments
	var/datum/sound_player/player
	var/datum/nano_module/song_editor/song_editor
	var/datum/nano_module/usage_info/usage_info
	var/maximum_lines
	var/maximum_line_length
	var/obj/owner
	var/datum/nano_module/env_editor/env_editor
	var/datum/nano_module/echo_editor/echo_editor
	var/datum/nano_module/visualizer/visualizer // [SIERRA-ADD] - VISUALIZER
	var/datum/nano_module/piano_editor/piano_editor // [SIERRA-ADD] - PIANO EDITOR

/datum/real_instrument/New(obj/who, datum/sound_player/how, datum/instrument/what)
	player = how
	owner = who
	maximum_lines = GLOB.musical_config.max_lines
	maximum_line_length = GLOB.musical_config.max_line_length
	instruments = what //This can be a list, or it can also not be one

// [SIERRA-EDIT] - Migrate Synthesizer UI from NanoUI to TGUI 6
/datum/real_instrument/proc/update_child_uis()
	if(owner)
		SStgui.update_uis(owner)
	if(song_editor)
		SStgui.update_uis(song_editor)
	if(piano_editor)
		SStgui.update_uis(piano_editor)
	if(usage_info)
		SStgui.update_uis(usage_info)
	if(visualizer)
		SStgui.update_uis(visualizer)

/datum/real_instrument/proc/import_song_text(text, mob/user)
	if(!istext(text) || !length(text))
		return FALSE
	var/cr = ascii2text(13)
	var/cleaned = replacetext(text, "[cr]\n", "\n")
	cleaned = replacetext(cleaned, cr, "\n")
	var/list/new_lines = splittext(cleaned, "\n")
	if(!length(new_lines))
		return FALSE
	if(copytext(new_lines[1], 1, 6) == "BPM: ")
		var/bpm = text2num(copytext(new_lines[1], 6))
		if(isnum(bpm) && !isnan(bpm) && !isinf(bpm) && bpm > 0)
			player.song.tempo = player.song.sanitize_tempo(600 / bpm)
			new_lines.Cut(1, 2)
		else
			player.song.tempo = player.song.sanitize_tempo(5)
	else
		player.song.tempo = player.song.sanitize_tempo(5)
	if(length(new_lines) > maximum_lines)
		to_chat(user, "Too many lines!")
		new_lines.Cut(maximum_lines + 1)
	var/list/filtered_lines = list()
	var/linenum = 1
	for(var/line_text in new_lines)
		if(length(line_text) > maximum_line_length)
			to_chat(user, "Line [linenum] too long!")
		else
			filtered_lines += line_text
			linenum++
	player.song.lines = filtered_lines
	player.song.current_line = 1
	player.song.current_note_index = 1
	player.song.current_playback_time = 0
	player.song.song_version++
	update_child_uis()
	return TRUE

/datum/real_instrument/proc/tgui_act_call(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(!player || !player.song)
		return FALSE
	var/mob/user = ui.user
	switch(action)
		if("tempo")
			var/delta = text2num(params["value"])
			if(!isnum(delta) || isnan(delta) || isinf(delta))
				return FALSE
			player.song.tempo = player.song.sanitize_tempo(player.song.tempo + delta * world.tick_lag)
			return TRUE
		if("set_bpm")
			var/bpm = text2num(params["value"])
			if(!isnum(bpm) || isnan(bpm) || isinf(bpm))
				return FALSE
			bpm = clamp(round(bpm), 1, 500)
			player.song.tempo = player.song.sanitize_tempo(600 / bpm)
			return TRUE
		if("play")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			if(val)
				if(!length(player.song.lines))
					return FALSE
				player.song.playing = 1
				update_child_uis()
				if(player.song.playing)
					GLOB.instrument_synchronizer.raise_event(player.actual_instrument)
					player.song.play_song(user, resume = 1)
			else
				player.song.playing = 0
				update_child_uis()
			return TRUE
		if("stop")
			player.song.playing = 0
			player.song.current_line = 1
			player.song.current_note_index = 1
			player.song.current_playback_time = 0
			update_child_uis()
			return TRUE
		if("wait")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.wait = val ? weakref(user) : null
			return TRUE
		if("newsong")
			player.song.playing = 0
			player.song.current_line = 1
			player.song.current_note_index = 1
			player.song.current_playback_time = 0
			player.song.lines.Cut()
			player.song.song_version++
			player.song.tempo = player.song.sanitize_tempo(5)
			update_child_uis()
			return TRUE
		if("import")
			var/raw_text = params["text"]
			if(istext(raw_text))
				if(length(raw_text) > 2 * maximum_lines * maximum_line_length)
					to_chat(user, "Your message is too long!")
					return FALSE
				return import_song_text(raw_text, user)
			var/t = tgui_input_text(user, "Please paste the entire song, formatted:", owner.name, max_length = 2 * maximum_lines * maximum_line_length, multiline = TRUE, encode = FALSE)
			if(!istext(t) || !length(t) || QDELETED(src) || !player || tgui_status(user, state) != STATUS_INTERACTIVE)
				return FALSE
			return import_song_text(t, user)
		if("volume")
			var/delta = text2num(params["value"])
			if(!isnum(delta) || isnan(delta) || isinf(delta))
				return FALSE
			player.volume = clamp(round(player.volume + delta), 0, min(100, player.max_volume))
			return TRUE
		if("set_volume")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.volume = clamp(round(val), 0, min(100, player.max_volume))
			return TRUE
		if("transposition")
			var/delta = text2num(params["value"])
			if(!isnum(delta) || isnan(delta) || isinf(delta))
				return FALSE
			player.song.transposition = clamp(round(player.song.transposition + delta), GLOB.musical_config.lowest_transposition, GLOB.musical_config.highest_transposition)
			return TRUE
		if("set_transposition")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.song.transposition = clamp(round(val), GLOB.musical_config.lowest_transposition, GLOB.musical_config.highest_transposition)
			return TRUE
		if("min_octave")
			var/delta = text2num(params["value"])
			if(!isnum(delta) || isnan(delta) || isinf(delta))
				return FALSE
			player.song.octave_range_min = clamp(round(player.song.octave_range_min + delta), GLOB.musical_config.lowest_octave, GLOB.musical_config.highest_octave)
			player.song.octave_range_max = max(player.song.octave_range_max, player.song.octave_range_min)
			return TRUE
		if("set_min_octave")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.song.octave_range_min = clamp(round(val), GLOB.musical_config.lowest_octave, GLOB.musical_config.highest_octave)
			player.song.octave_range_max = max(player.song.octave_range_max, player.song.octave_range_min)
			return TRUE
		if("max_octave")
			var/delta = text2num(params["value"])
			if(!isnum(delta) || isnan(delta) || isinf(delta))
				return FALSE
			player.song.octave_range_max = clamp(round(player.song.octave_range_max + delta), GLOB.musical_config.lowest_octave, GLOB.musical_config.highest_octave)
			player.song.octave_range_min = min(player.song.octave_range_max, player.song.octave_range_min)
			return TRUE
		if("set_max_octave")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.song.octave_range_max = clamp(round(val), GLOB.musical_config.lowest_octave, GLOB.musical_config.highest_octave)
			player.song.octave_range_min = min(player.song.octave_range_max, player.song.octave_range_min)
			return TRUE
		if("sustain_timer")
			var/delta = text2num(params["value"])
			if(!isnum(delta) || isnan(delta) || isinf(delta))
				return FALSE
			player.song.sustain_timer = clamp(round(player.song.sustain_timer + delta), 1, GLOB.musical_config.longest_sustain_timer)
			return TRUE
		if("set_sustain_timer")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.song.sustain_timer = clamp(round(val), 1, GLOB.musical_config.longest_sustain_timer)
			return TRUE
		if("soft_coeff")
			var/new_coeff
			if(!isnull(params["value"]))
				new_coeff = text2num(params["value"])
			else
				new_coeff = tgui_input_number(user, "From [GLOB.musical_config.gentlest_drop] to [GLOB.musical_config.steepest_drop]", "Exponential Decay", player.song.soft_coeff, GLOB.musical_config.steepest_drop, GLOB.musical_config.gentlest_drop, round_value = FALSE)
			if(!isnum(new_coeff) || isnan(new_coeff) || isinf(new_coeff) || QDELETED(src) || !player || tgui_status(user, state) != STATUS_INTERACTIVE)
				return FALSE
			player.song.soft_coeff = round(clamp(new_coeff, GLOB.musical_config.gentlest_drop, GLOB.musical_config.steepest_drop), 0.001)
			return TRUE
		if("instrument")
			if(!islist(instruments))
				return FALSE
			var/list/as_list = instruments
			var/new_instrument = params["name"]
			if(!istext(new_instrument) || !(new_instrument in as_list))
				return FALSE
			player.song.instrument_data = as_list[new_instrument]
			return TRUE
		if("autorepeat")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.song.autorepeat = val ? 1 : 0
			return TRUE
		if("decay")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.song.linear_decay = val ? 1 : 0
			return TRUE
		if("echo")
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			player.apply_echo = val ? 1 : 0
			return TRUE
		if("select_env")
			if(!GLOB.musical_config.env_settings_available)
				return FALSE
			var/val = text2num(params["value"])
			if(!isnum(val) || isnan(val) || isinf(val))
				return FALSE
			val = round(val)
			if(val in -1 to 26)
				player.virtual_environment_selected = val
				return TRUE
			return FALSE
		if("show_song_editor")
			if(!song_editor)
				song_editor = new(host = owner, song = player.song)
			song_editor.tgui_interact(user, parent_ui = ui)
			return FALSE
		if("show_usage")
			if(!usage_info)
				usage_info = new(owner, player)
			usage_info.tgui_interact(user, parent_ui = ui)
			return FALSE
		if("show_env_editor")
			if(GLOB.musical_config.env_settings_available)
				if(!env_editor)
					env_editor = new(player)
				env_editor.tgui_interact(user, parent_ui = ui)
			else
				to_chat(user, "Virtual environment is disabled")
			return FALSE
		if("show_echo_editor")
			if(!echo_editor)
				echo_editor = new /datum/nano_module/echo_editor(player)
			echo_editor.tgui_interact(user, parent_ui = ui)
			return FALSE
		if("show_visualizer")
			if(!visualizer)
				visualizer = new /datum/nano_module/visualizer(src)
			visualizer.tgui_interact(user, parent_ui = ui)
			return FALSE
		if("show_piano_editor")
			if(!piano_editor)
				piano_editor = new /datum/nano_module/piano_editor(src, player.song)
			piano_editor.tgui_interact(user, parent_ui = ui)
			return FALSE
	return FALSE

/datum/real_instrument/proc/Topic_call(href, href_list, mob/user)
	return FALSE

/datum/real_instrument/proc/on_note_played(note_num, duration)
	if(visualizer)
		visualizer.note_on(note_num, duration)

/datum/real_instrument/proc/tgui_static_data_call(mob/user)
	var/list/inst_list = list()
	var/list/categories = list()
	if(islist(instruments))
		var/list/as_list = instruments
		for(var/key in as_list)
			var/datum/instrument/inst = as_list[key]
			if(!istype(inst))
				continue
			var/cat = inst.category ? inst.category : "Other"
			categories |= cat
			inst_list += list(list(
				"key" = key,
				"name" = inst.name,
				"category" = cat,
			))
	return list(
		"instruments" = inst_list,
		"categories" = categories,
		"all_environments" = GLOB.musical_config.all_environments,
		"env_settings_available" = GLOB.musical_config.env_settings_available ? TRUE : FALSE,
		"bounds" = list(
			"volume_max" = player ? min(100, player.max_volume) : 50,
			"min_transposition" = GLOB.musical_config.lowest_transposition,
			"max_transposition" = GLOB.musical_config.highest_transposition,
			"min_octave" = GLOB.musical_config.lowest_octave,
			"max_octave" = GLOB.musical_config.highest_octave,
			"max_sustain_timer" = GLOB.musical_config.longest_sustain_timer,
			"min_soft_coeff" = GLOB.musical_config.gentlest_drop,
			"max_soft_coeff" = GLOB.musical_config.steepest_drop,
			"max_channels" = GLOB.musical_config.channels_per_instrument,
			"max_events" = GLOB.musical_config.max_events,
			"max_lines" = maximum_lines,
			"max_line_length" = maximum_line_length,
			"tick_lag" = world.tick_lag,
		),
	)

/datum/real_instrument/proc/tgui_data_call(mob/user)
	if(!player || !player.song)
		return list()
	return list(
		"playback" = list(
			"playing" = player.song.playing ? TRUE : FALSE,
			"autorepeat" = player.song.autorepeat ? TRUE : FALSE,
			"wait" = !isnull(player.wait),
			"can_resume" = (player.song.current_line > 1 && !player.song.playing),
			"has_song" = length(player.song.lines) > 0,
			"line_count" = length(player.song.lines),
		),
		"basic_options" = list(
			"cur_instrument" = player.song.instrument_data ? player.song.instrument_data.name : "None",
			"volume" = player.volume,
			"bpm" = player.song.tempo > 0 ? round(600 / player.song.tempo) : 120,
			"transposition" = player.song.transposition,
			"octave_min" = player.song.octave_range_min,
			"octave_max" = player.song.octave_range_max,
		),
		"advanced_options" = list(
			"selected_env_id" = player.virtual_environment_selected,
			"selected_environment" = GLOB.musical_config.id_to_environment(player.virtual_environment_selected),
			"custom_env_selected" = GLOB.musical_config.is_custom_env(player.virtual_environment_selected) ? TRUE : FALSE,
			"apply_echo" = player.apply_echo ? TRUE : FALSE,
		),
		"sustain" = list(
			"linear_decay" = player.song.linear_decay ? TRUE : FALSE,
			"sustain_timer" = player.song.sustain_timer,
			"soft_coeff" = player.song.soft_coeff,
		),
		"status" = list(
			"channels" = player.song.available_channels,
			"events" = length(player.event_manager.events),
		),
	)

/datum/real_instrument/proc/tgui_interact_call(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null)
	if(!owner || !player)
		return
	ui = SStgui.try_update_ui(user, owner, ui)
	if(!ui)
		ui = new(user, owner, "Synthesizer", owner.name, parent_ui)
		ui.open()

/datum/real_instrument/proc/ui_call(mob/user, ui_key, datum/nanoui/ui = null, force_open = 0)
	if(ui_key == "visualizer")
		if(visualizer)
			visualizer.tgui_interact(user)
		return
	if(ui_key == "piano_editor")
		if(piano_editor)
			piano_editor.tgui_interact(user)
		return
	tgui_interact_call(user)

/datum/real_instrument/Destroy()
	QDEL_NULL(song_editor)
	QDEL_NULL(usage_info)
	QDEL_NULL(env_editor)
	QDEL_NULL(echo_editor)
	QDEL_NULL(visualizer)
	QDEL_NULL(piano_editor)
	QDEL_NULL(player)
	owner = null
	return ..()

/obj/structure/synthesized_instrument
	var/datum/real_instrument/real_instrument
	icon = 'icons/obj/musician.dmi'
	//Initialization data
	var/list/instruments = list()
	var/path = /datum/instrument
	var/sound_player = /datum/sound_player
	obj_flags = OBJ_FLAG_ANCHORABLE

/obj/structure/synthesized_instrument/Initialize()
	. = ..()
	for (var/type in typesof(path))
		var/datum/instrument/new_instrument = new type
		if (!new_instrument.id) continue
		new_instrument.create_full_sample_deviation_map()
		src.instruments[new_instrument.name] = new_instrument
	src.real_instrument = new /datum/real_instrument(src, new sound_player(src, instruments[pick(instruments)]), instruments)

/obj/structure/synthesized_instrument/Destroy()
	QDEL_NULL(src.real_instrument)
	if (islist(instruments))
		var/list/as_list = instruments
		for (var/key in as_list)
			qdel(as_list[key])
	instruments = null
	. = ..()

/obj/structure/synthesized_instrument/attack_hand(mob/user)
	src.interact(user)

/obj/structure/synthesized_instrument/interact(mob/user) // CONDITIONS ..(user) that shit in subclasses
	tgui_interact(user)

/obj/structure/synthesized_instrument/ui_interact(mob/user, ui_key = "instrument", datum/nanoui/ui = null, force_open = 0)
	real_instrument?.ui_call(user, ui_key, ui, force_open)

/obj/structure/synthesized_instrument/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/structure/synthesized_instrument/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	real_instrument?.tgui_interact_call(user, ui, parent_ui)

/obj/structure/synthesized_instrument/tgui_static_data(mob/user)
	return real_instrument ? real_instrument.tgui_static_data_call(user) : list()

/obj/structure/synthesized_instrument/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return real_instrument ? real_instrument.tgui_data_call(user) : list()

/obj/structure/synthesized_instrument/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	return real_instrument ? real_instrument.tgui_act_call(action, params, ui, state) : FALSE

/obj/structure/synthesized_instrument/proc/shouldStopPlaying(mob/user)
	return 0

/obj/structure/synthesized_instrument/Topic(href, href_list)
	if (..())
		return 1
	return real_instrument.Topic_call(href, href_list, usr)

////////////////////////
//DEVICE VERSION
////////////////////////

/obj/item/device/synthesized_instrument
	var/datum/real_instrument/real_instrument
	icon = 'icons/obj/musician.dmi'
	var/list/instruments = list()
	var/path = /datum/instrument
	var/sound_player = /datum/sound_player

/obj/item/device/synthesized_instrument/Initialize()
	. = ..()
	for (var/type in typesof(path))
		var/datum/instrument/new_instrument = new type
		if (!new_instrument.id) continue
		new_instrument.create_full_sample_deviation_map()
		src.instruments[new_instrument.name] = new_instrument
	src.real_instrument = new /datum/real_instrument(src, new sound_player(src, instruments[pick(instruments)]), instruments)

/obj/item/device/synthesized_instrument/Destroy()
	QDEL_NULL(src.real_instrument)
	if (islist(instruments))
		var/list/as_list = instruments
		for (var/key in as_list)
			qdel(as_list[key])
	instruments = null
	. = ..()

/obj/item/device/synthesized_instrument/attack_self(mob/user as mob)
	src.interact(user)

/obj/item/device/synthesized_instrument/interact(mob/user) // CONDITIONS ..(user) that shit in subclasses
	tgui_interact(user)

/obj/item/device/synthesized_instrument/ui_interact(mob/user, ui_key = "instrument", datum/nanoui/ui = null, force_open = 0)
	real_instrument?.ui_call(user, ui_key, ui, force_open)

/obj/item/device/synthesized_instrument/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/item/device/synthesized_instrument/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	real_instrument?.tgui_interact_call(user, ui, parent_ui)

/obj/item/device/synthesized_instrument/tgui_static_data(mob/user)
	return real_instrument ? real_instrument.tgui_static_data_call(user) : list()

/obj/item/device/synthesized_instrument/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	return real_instrument ? real_instrument.tgui_data_call(user) : list()

/obj/item/device/synthesized_instrument/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	return real_instrument ? real_instrument.tgui_act_call(action, params, ui, state) : FALSE

/obj/item/device/synthesized_instrument/proc/shouldStopPlaying(mob/user)
	return !(src && in_range(src, user))

/obj/item/device/synthesized_instrument/Topic(href, href_list)
	if (..())
		return 1
	return real_instrument.Topic_call(href, href_list, usr)
// [/SIERRA-EDIT]
