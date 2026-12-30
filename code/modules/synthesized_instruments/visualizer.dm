// [SIERRA-EDIT] - Migrate Piano Visualizer from NanoUI to TGUI 6
/datum/nano_module/visualizer
	name = "Piano Visualizer"
	available_to_ai = FALSE
	var/datum/real_instrument/instrument
	var/list/active_notes = list()

/datum/nano_module/visualizer/New(datum/real_instrument/I)
	..(I)
	instrument = I
	if(I)
		host = I.owner

/datum/nano_module/visualizer/Destroy()
	active_notes = list()
	instrument = null
	return ..()

/datum/nano_module/visualizer/tgui_host(mob/user)
	return instrument?.owner ? instrument.owner : (host ? host : src)

/datum/nano_module/visualizer/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/datum/nano_module/visualizer/ui_interact(mob/user, ui_key = "visualizer", datum/nanoui/ui = null, force_open = 0)
	tgui_interact(user)

/datum/nano_module/visualizer/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	if(!instrument || !instrument.owner)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PianoVisualizer", name, parent_ui)
		ui.open()

/datum/nano_module/visualizer/tgui_static_data(mob/user)
	var/list/keys = list()
	var/list/note_names = list("C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B")
	for(var/i in 21 to 108)
		var/note_in_octave = i % 12
		var/is_black = (note_in_octave in list(1, 3, 6, 8, 10))
		var/note_name = "[note_names[note_in_octave + 1]][round(i / 12)]"
		keys += list(list(
			"id" = i,
			"is_black" = is_black ? TRUE : FALSE,
			"name" = note_name,
		))
	return list("keys" = keys)

/datum/nano_module/visualizer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/active_notes_list = list()
	for(var/N in active_notes)
		var/num = text2num(N)
		if(isnum(num))
			active_notes_list += num
	return list(
		"active_notes" = active_notes_list,
		"instrument_name" = instrument?.player?.song?.instrument_data?.name || "Unknown",
		"playing" = instrument?.player?.song?.playing ? TRUE : FALSE,
	)

/datum/nano_module/visualizer/proc/note_on(note_num, duration)
	if(!isnum(note_num) || !isnum(duration))
		return
	active_notes["[note_num]"] = 1
	SStgui.update_uis(src)
	addtimer(new Callback(src, PROC_REF(note_off), note_num), max(world.tick_lag, duration))

/datum/nano_module/visualizer/proc/note_off(note_num)
	active_notes -= "[note_num]"
	SStgui.update_uis(src)
// [/SIERRA-EDIT]
