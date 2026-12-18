/singleton/sound_volume
	abstract_type = /singleton/sound_volume
	var/key
	var/default_volume = 100
	/// Yes/No preference; sound tokens are tagged with it too
	var/datum/client_preference/preference
	/// Position in the sound group (Settings, stat panel, Sound Volume window)
	var/sort_order = 0
	/// FALSE: only a Yes/No row, no volume slider
	var/slider = TRUE


/singleton/sound_volume/proc/get_channels()
	return list()


/singleton/sound_volume/proc/apply(client/C)
	if (!C)
		return
	var/list/channels = get_channels()
	if (length(channels))
		update_channels(C, channels)
	else // Channel categories have no sound tokens
		update_tokens(C)


/singleton/sound_volume/proc/update_channels(client/C, list/channels)
	set waitfor = FALSE
	var/list/playing = C?.SoundQuery()
	if (!C || !length(playing))
		return
	for (var/sound/playing_sound as anything in playing)
		if (!(playing_sound.channel in channels))
			continue
		// SoundQuery returns no volume or 3D, and SOUND_UPDATE applies every field: resend a copy of what was sent
		var/sound/update = C.sound_by_channel?["[playing_sound.channel]"]
		if (!update)
			continue
		var/base_volume = update.volume
		update.volume = base_volume * C.get_volume_slider_multiplier(type)
		update.status = SOUND_UPDATE
		sound_to(C, update)
		update.volume = base_volume
		update.status = 0


/// TRUE if the sound token belongs to this category, for update_tokens()
/singleton/sound_volume/proc/owns_token(datum/sound_token/token)
	return token.preference == preference


/// Rechecks this category's sound tokens for the client's mob
/singleton/sound_volume/proc/update_tokens(client/C)
	var/mob/listener = C?.mob
	if (!listener)
		return
	for (var/sound_id in GLOB.sound_player.sound_tokens_by_sound_id)
		for (var/datum/sound_token/token as anything in GLOB.sound_player.sound_tokens_by_sound_id[sound_id])
			if (owns_token(token))
				token.RecheckListener(listener)


/// Every Yes/No toggle ends up here; Yes with the slider at 0 restores the default volume
/client/set_preference(preference, set_preference)
	var/datum/client_preference/cp = get_client_preference(preference)
	var/singleton/sound_volume/volume = get_sound_volume_by_preference(cp?.type)
	if (!volume || !prefs)
		return ..()

	var/volume_reset = FALSE
	if (volume.slider && set_preference == GLOB.PREF_YES && prefs.get_sound_volume(volume.type) <= 0)
		prefs.sound_volumes[volume.key] = volume.default_volume
		volume_reset = TRUE

	. = ..()
	if (!. && !volume_reset)
		return
	volume.apply(src)
	SScharacter_setup.queue_preferences_save(prefs)
	refresh_sound_volume_windows()


/singleton/sound_volume/lobby
	key = "lobby"
	default_volume = 30
	preference = /datum/client_preference/play_lobby_music
	sort_order = 1


/singleton/sound_volume/lobby/get_channels()
	return list(GLOB.lobby_sound_channel)


/singleton/sound_volume/admin
	key = "admin"
	preference = /datum/client_preference/play_admin_midis
	sort_order = 2


/singleton/sound_volume/admin/get_channels()
	return list(GLOB.admin_sound_channel)


/// In core, No didn't stop admin music that was already playing
/datum/client_preference/play_admin_midis/changed(mob/preference_mob, new_value)
	if (preference_mob && new_value == GLOB.PREF_NO)
		sound_to(preference_mob, sound(null, channel = GLOB.admin_sound_channel))


/singleton/sound_volume/ambience
	key = "ambience"
	preference = /datum/client_preference/play_ambiance
	sort_order = 5


/singleton/sound_volume/ambience/get_channels()
	return list(GLOB.ambience_channel_vents, GLOB.ambience_channel_forced, GLOB.ambience_channel_common)


/// In core, vent hum and forced ambience didn't come back after No -> Yes until the area changed
/datum/client_preference/play_ambiance/changed(mob/preference_mob, new_value)
	..()
	var/client/C = preference_mob?.client
	if (!C)
		return
	C.playing_vent_ambience = FALSE
	if (new_value != GLOB.PREF_YES || !isliving(preference_mob))
		return
	var/area/A = get_area(preference_mob)
	if (!A)
		return
	// play_ambience() starts forced ambience only on an area change
	var/area/last_area = preference_mob.lastarea
	preference_mob.lastarea = null
	A.play_ambience(preference_mob)
	preference_mob.lastarea = last_area


/singleton/sound_volume/weather
	key = "weather"
	preference = /datum/client_preference/play_weather_ambience
	sort_order = 6


/singleton/sound_volume/weather/get_channels()
	return list(GLOB.weather_channel, GLOB.ambience_channel_weather)


/singleton/sound_volume/announcement
	key = "announcement"
	preference = /datum/client_preference/play_announcement_sfx
	sort_order = 4


/datum/client_preference/play_alarms
	description = "Play alarms"
	key = "SOUND_ALARMS"


/singleton/sound_volume/alarm
	key = "alarm"
	preference = /datum/client_preference/play_alarms
	sort_order = 3


/singleton/sound_volume/instrument
	key = "instrument"
	preference = /datum/client_preference/play_instruments
	sort_order = 7


/singleton/sound_volume/jukebox
	key = "jukebox"
	preference = /datum/client_preference/play_jukeboxes
	sort_order = 8


/// Tracks uploaded by players, under the jukebox row; their volume is the jukebox slider
/singleton/sound_volume/uploaded_music
	key = "uploaded_music"
	preference = /datum/client_preference/play_uploaded_music
	sort_order = 9
	slider = FALSE


/// Uploaded tracks play on play_jukeboxes tokens, so they are picked by the flag
/singleton/sound_volume/uploaded_music/owns_token(datum/sound_token/token)
	return token.uploaded


/// Category lookup tables, built on first use
GLOBAL_LIST(sound_volumes_by_key)
GLOBAL_LIST(sound_volumes_by_preference)
GLOBAL_LIST(sound_volumes_by_channel)
/// Categories in the order of the sound group
GLOBAL_LIST(sound_volumes_sorted)


/proc/cmp_sound_volume_order(singleton/sound_volume/a, singleton/sound_volume/b)
	return a.sort_order - b.sort_order


/proc/build_sound_volume_maps()
	GLOB.sound_volumes_by_key = list()
	GLOB.sound_volumes_by_preference = list()
	GLOB.sound_volumes_by_channel = list()
	var/list/volumes = GET_SINGLETON_SUBTYPE_LIST(/singleton/sound_volume)
	GLOB.sound_volumes_sorted = sortTim(volumes.Copy(), GLOBAL_PROC_REF(cmp_sound_volume_order))
	for (var/singleton/sound_volume/volume as anything in GLOB.sound_volumes_sorted)
		GLOB.sound_volumes_by_key[volume.key] = volume
		if (volume.preference)
			GLOB.sound_volumes_by_preference[volume.preference] = volume
		for (var/channel in volume.get_channels())
			GLOB.sound_volumes_by_channel["[channel]"] = volume


/proc/get_sound_volumes()
	RETURN_TYPE(/list)
	if (!GLOB.sound_volumes_sorted)
		build_sound_volume_maps()
	return GLOB.sound_volumes_sorted


/proc/get_sound_volume_by_key(key)
	RETURN_TYPE(/singleton/sound_volume)
	if (!key)
		return
	if (!GLOB.sound_volumes_by_key)
		build_sound_volume_maps()
	return GLOB.sound_volumes_by_key[key]


/proc/get_sound_volume_by_preference(datum/client_preference/preference)
	RETURN_TYPE(/singleton/sound_volume)
	if (!preference)
		return
	if (!GLOB.sound_volumes_by_preference)
		build_sound_volume_maps()
	return GLOB.sound_volumes_by_preference[preference]


/proc/get_sound_volume_by_channel(channel)
	RETURN_TYPE(/singleton/sound_volume)
	if (!channel)
		return
	if (!GLOB.sound_volumes_by_channel)
		build_sound_volume_maps()
	return GLOB.sound_volumes_by_channel["[channel]"]


/client
	/// Channel = copy of the last sound sent on it (volume before the slider), for update_channels().
	/// So sounds on slider channels must only be sent through sound_to_volume()
	var/list/sound_by_channel


/// Copy of a sound with every setting that SOUND_UPDATE applies
/proc/copy_sound_settings(sound/S, volume)
	var/sound/copy = sound(S.file, S.repeat, FALSE, S.channel, volume)
	copy.frequency = S.frequency
	copy.pan = S.pan
	copy.x = S.x
	copy.y = S.y
	copy.z = S.z
	copy.falloff = S.falloff
	copy.environment = S.environment
	copy.echo = S.echo
	copy.priority = S.priority
	return copy


/datum/preferences/proc/get_sound_volume(volume_type)
	var/singleton/sound_volume/volume = GET_SINGLETON(volume_type)
	var/value = sound_volumes[volume.key]
	return isnum(value) ? value : volume.default_volume


/// 0 switches to No, above 0 to Yes. source is the window with the slider ("setup" or "popup"), it is not redrawn
/datum/preferences/proc/set_sound_volume(key, value, source)
	var/singleton/sound_volume/volume = get_sound_volume_by_key(key)
	if (!volume?.slider)
		return
	value = text2num(value)
	if (!isnum(value))
		return
	value = clamp(round(value, 1), 0, 100)
	if (sound_volumes[volume.key] == value)
		return
	sound_volumes[volume.key] = value
	SScharacter_setup.queue_preferences_save(src)
	if (!client)
		return

	// The Yes/No toggle applies the volume and redraws the windows itself (/client/set_preference)
	var/wanted = value > 0 ? GLOB.PREF_YES : GLOB.PREF_NO
	if (volume.preference && client.get_preference_value(volume.preference) != wanted)
		client.set_preference(volume.preference, wanted)
		return
	volume.apply(client)
	client.refresh_sound_volume_windows(source)


/// Slider and Yes/No links, shared by the Sound Volume window and Settings. TRUE if the link is ours
/datum/preferences/proc/sound_volume_topic(list/href_list, source)
	if (href_list["set_sound_volume"])
		set_sound_volume(href_list["set_sound_volume"], href_list["value"], source)
		return TRUE
	if (href_list["set_sound_toggle"])
		var/singleton/sound_volume/volume = get_sound_volume_by_key(href_list["set_sound_toggle"])
		if (volume?.preference && client)
			client.set_preference(volume.preference, href_list["value"]) // set_preference validates the value
		return TRUE
	return FALSE


/client/proc/get_sound_volume(volume_type)
	if (prefs)
		return prefs.get_sound_volume(volume_type)
	var/singleton/sound_volume/volume = GET_SINGLETON(volume_type)
	return volume ? volume.default_volume : 100


/// Slider multiplier (0-1). Not to be confused with /mob/proc/get_sound_volume_multiplier(), which is deafness and ear protection
/client/proc/get_volume_slider_multiplier(volume_type)
	return get_sound_volume(volume_type) / 100


/// sound_to() scaled by the volume slider; without volume_type the slider is picked by channel. The datum is left unchanged
/proc/sound_to_volume(target, sound/S, volume_type)
	if (S && !istype(S))
		S = sound(S)
	if (!volume_type && S?.channel)
		var/singleton/sound_volume/by_channel = get_sound_volume_by_channel(S.channel)
		volume_type = by_channel?.type
	if (!volume_type)
		sound_to(target, S)
		return

	var/client/C = isclient(target) ? target : null
	if (!C && ismob(target))
		var/mob/M = target
		C = M.client
	if (!C)
		sound_to(target, S)
		return

	var/base_volume = isnull(S.volume) ? 100 : S.volume
	if (S.channel)
		LAZYSET(C.sound_by_channel, "[S.channel]", copy_sound_settings(S, base_volume))
	S.volume = base_volume * C.get_volume_slider_multiplier(volume_type)
	sound_to(target, S)
	S.volume = base_volume
