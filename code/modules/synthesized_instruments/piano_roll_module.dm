// [SIERRA-EDIT] - Migrate Piano Roll Editor from NanoUI to TGUI 6
/datum/nano_module/piano_editor
	name = "Piano Roll Editor"
	available_to_ai = FALSE
	var/datum/synthesized_song/song
	var/datum/real_instrument/instrument
	var/list/save_buffer = list()
	var/expected_chunks = 0

/datum/nano_module/piano_editor/New(datum/real_instrument/I, datum/synthesized_song/S)
	..()
	src.instrument = I
	src.song = S
	if(I)
		src.host = I.owner

/datum/nano_module/piano_editor/Destroy()
	save_buffer = list()
	expected_chunks = 0
	song = null
	instrument = null
	return ..()

/datum/nano_module/piano_editor/tgui_host(mob/user)
	return instrument?.owner ? instrument.owner : (host ? host : src)

/datum/nano_module/piano_editor/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/datum/nano_module/piano_editor/ui_interact(mob/user, ui_key = "piano_editor", datum/nanoui/ui = null, force_open = 0)
	tgui_interact(user)

/datum/nano_module/piano_editor/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	if(!instrument || !instrument.owner || !song)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PianoRollEditor", name, parent_ui)
		ui.open()

/datum/nano_module/piano_editor/tgui_static_data(mob/user)
	return list(
		"min_note" = 21,
		"max_note" = 108,
		"max_lines" = GLOB.musical_config.max_lines,
		"max_line_length" = GLOB.musical_config.max_line_length,
		"min_bpm" = 1,
		"max_bpm" = 500,
		"snap_options" = list(4, 8, 16, 32),
	)

/datum/nano_module/piano_editor/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	if(!song)
		return data

	var/display_bpm = 120
	if(song.tempo > 0)
		display_bpm = round(600 / song.tempo)

	// When loading into editor, check for BPM header
	if(length(song.lines) && findtext(song.lines[1], "BPM: "))
		var/found_bpm = text2num(copytext(song.lines[1], 6))
		if(isnum(found_bpm) && !isnan(found_bpm) && !isinf(found_bpm) && found_bpm > 0)
			display_bpm = found_bpm

	data["tempo"] = display_bpm

	var/list/chords = list()
	if(length(song.lines))
		var/list/last_octaves = list("c" = 3, "d" = 3, "e" = 3, "f" = 3, "g" = 3, "a" = 3, "b" = 3)
		for(var/line in song.lines)
			if(!line || findtext(line, "BPM: "))
				continue
			var/list/line_chords = splittext(line, ",")
			for(var/chord_str in line_chords)
				if(!chord_str)
					chords += list(list("notes" = list(), "div" = 1))
					continue
				var/list/parts = splittext(chord_str, "/")
				if(!length(parts))
					continue
				var/list/notes_raw = splittext(parts[1], "-")
				var/div = 1
				if(length(parts) > 1)
					var/parsed_div = text2num(parts[2])
					if(isnum(parsed_div) && !isnan(parsed_div) && !isinf(parsed_div) && parsed_div > 0)
						div = parsed_div
				var/list/notes = list()
				for(var/N in notes_raw)
					if(!N)
						continue
					var/n_lower = lowertext(N)
					var/note_letter = copytext(n_lower, 1, 2)
					if(!(note_letter in last_octaves))
						continue
					var/acc = ""
					var/oct_idx = 2
					if(copytext(n_lower, 2, 3) in list("#", "b", "n", "s"))
						acc = copytext(n_lower, 2, 3)
						oct_idx = 3
					var/oct_str = copytext(n_lower, oct_idx)
					var/oct = last_octaves[note_letter]
					var/parsed_oct = oct_str ? text2num(oct_str) : null
					if(isnum(parsed_oct) && !isnan(parsed_oct) && !isinf(parsed_oct))
						oct = round(parsed_oct)
						last_octaves[note_letter] = oct
					notes += "[note_letter][acc][oct]"
				chords += list(list("notes" = notes, "div" = div))

	data["chords"] = chords
	data["playback"] = list(
		"playing" = song.playing ? TRUE : FALSE,
		"pos" = song.current_playback_time,
		"can_resume" = (song.current_line > 1 && !song.playing),
		"song_version" = song.song_version,
	)
	return data

/datum/nano_module/piano_editor/proc/commit_song_text(full_text, fallback_tempo, mob/user)
	if(!song || !istext(full_text) || !length(full_text))
		to_chat(user, "<span class='warning'>Save failed: Received empty song data.</span>")
		return FALSE
	var/max_total_len = 2 * GLOB.musical_config.max_lines * GLOB.musical_config.max_line_length
	if(length(full_text) > max_total_len)
		to_chat(user, "<span class='warning'>Save failed: Song exceeds maximum length.</span>")
		return FALSE
	var/cr = ascii2text(13)
	var/cleaned = replacetext(full_text, "[cr]\n", "\n")
	cleaned = replacetext(cleaned, cr, "\n")
	var/list/new_lines = splittext(cleaned, "\n")
	var/max_lines = GLOB.musical_config.max_lines
	var/max_line_length = GLOB.musical_config.max_line_length
	if(length(new_lines) > max_lines)
		new_lines.Cut(max_lines + 1)
	var/list/validated_lines = list()
	for(var/i in 1 to length(new_lines))
		var/line_text = new_lines[i]
		if(length(line_text) > max_line_length)
			line_text = copytext(line_text, 1, max_line_length + 1)
		validated_lines += line_text
	song.lines = validated_lines
	var/bpm_set = FALSE
	if(length(song.lines) && findtext(song.lines[1], "BPM: "))
		var/bpm = text2num(copytext(song.lines[1], 6))
		if(isnum(bpm) && !isnan(bpm) && !isinf(bpm) && bpm > 0)
			song.tempo = song.sanitize_tempo(600 / clamp(bpm, 1, 500))
			bpm_set = TRUE
	if(!bpm_set && isnum(fallback_tempo) && !isnan(fallback_tempo) && !isinf(fallback_tempo) && fallback_tempo > 0)
		song.tempo = song.sanitize_tempo(600 / clamp(fallback_tempo, 1, 500))
	song.song_version++
	to_chat(user, "Project saved successfully!")
	if(instrument)
		instrument.update_child_uis()
	return TRUE

/datum/nano_module/piano_editor/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!song || !instrument)
		return FALSE

	var/max_chunks = max(1, ceil((2 * GLOB.musical_config.max_lines * GLOB.musical_config.max_line_length) / 1000) + 5)

	switch(action)
		if("save")
			var/raw_text = params["text"]
			var/fallback_bpm = text2num(params["tempo"])
			if(!istext(raw_text))
				return FALSE
			return commit_song_text(raw_text, fallback_bpm, ui.user)

		if("save_chunk")
			var/idx = text2num(params["idx"])
			var/total = text2num(params["total"])
			var/chunk = params["data"]
			if(!isnum(idx) || isnan(idx) || isinf(idx) || !isnum(total) || isnan(total) || isinf(total) || !istext(chunk))
				return FALSE
			idx = round(idx)
			total = round(total)
			if(total < 1 || total > max_chunks || idx < 0 || idx >= total || length(chunk) > 4000)
				return FALSE
			if(idx == 0 || !islist(save_buffer) || length(save_buffer) != total)
				save_buffer = list()
				for(var/i in 1 to total)
					save_buffer += ""
				expected_chunks = total
			save_buffer[idx + 1] = chunk
			return FALSE

		if("save_commit")
			if(!expected_chunks || !islist(save_buffer) || length(save_buffer) != expected_chunks)
				to_chat(ui.user, "<span class='warning'>Save failed: Missing data chunks. Please try saving again.</span>")
				save_buffer = list()
				expected_chunks = 0
				return FALSE
			var/received_count = 0
			for(var/C in save_buffer)
				if(istext(C) && length(C))
					received_count++
			if(received_count < expected_chunks)
				to_chat(ui.user, "<span class='warning'>Save failed: Missing data chunks. Please try saving again.</span>")
				save_buffer = list()
				expected_chunks = 0
				return FALSE
			var/full_text = jointext(save_buffer, "")
			save_buffer = list()
			expected_chunks = 0
			var/fallback_bpm = text2num(params["tempo"])
			return commit_song_text(full_text, fallback_bpm, ui.user)

		if("play")
			return instrument.tgui_act_call("play", list("value" = 1), ui, state)

		if("pause")
			return instrument.tgui_act_call("play", list("value" = 0), ui, state)

		if("stop")
			return instrument.tgui_act_call("stop", list(), ui, state)

	return FALSE
// [/SIERRA-EDIT]
