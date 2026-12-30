// [SIERRA-EDIT] - Migrate Usage Info from NanoUI to TGUI 6
/datum/nano_module/usage_info
	name = "Usage Info"
	available_to_ai = 0
	var/datum/sound_player/player

/datum/nano_module/usage_info/New(atom/source, datum/sound_player/player)
	src.host = source
	src.player = player

/datum/nano_module/usage_info/Destroy()
	player = null
	return ..()

/datum/nano_module/usage_info/tgui_host(mob/user)
	return host ? host : src

/datum/nano_module/usage_info/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/datum/nano_module/usage_info/ui_interact(mob/user, ui_key = "usage_info", datum/nanoui/ui = null, force_open = 0)
	tgui_interact(user)

// This will let you easily monitor when you're going overboard with tempo and sound duration, generally if the bars fill up it is BAD
/datum/nano_module/usage_info/tgui_interact(mob/user, datum/tgui/ui = null, datum/tgui/parent_ui = null, custom_state = null)
	if(!player)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "SongUsageInfo", name, parent_ui)
		ui.open()

/datum/nano_module/usage_info/tgui_static_data(mob/user)
	return list(
		"max_channels" = GLOB.sound_channels.channel_ceiling,
		"max_events" = GLOB.musical_config.max_events,
		"max_instrument_channels" = GLOB.musical_config.channels_per_instrument,
	)

/datum/nano_module/usage_info/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	data["channels_left"] = length(GLOB.sound_channels.available_channels.stack)
	data["events_active"] = (player && player.event_manager) ? length(player.event_manager.events) : 0
	data["instrument_channels"] = (player && player.song) ? player.song.available_channels : 0
	return data
// [/SIERRA-EDIT]
