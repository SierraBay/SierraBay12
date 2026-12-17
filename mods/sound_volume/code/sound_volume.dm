/singleton/sound_volume
	abstract_type = /singleton/sound_volume
	var/key
	var/default_volume = 100
	/// Настройка Yes/No; ею же помечены sound token
	var/datum/client_preference/preference


/singleton/sound_volume/proc/get_channels()
	return list()


/singleton/sound_volume/proc/apply(client/C)
	if (!C)
		return
	var/list/channels = get_channels()
	if (length(channels))
		update_channels(C, channels)
	update_tokens(C)


/singleton/sound_volume/proc/update_channels(client/C, list/channels)
	set waitfor = FALSE
	var/list/playing = C?.SoundQuery()
	if (!C || !length(playing))
		return
	for (var/sound/playing_sound as anything in playing)
		if (!(playing_sound.channel in channels))
			continue
		var/base_volume = C.sound_base_volumes?["[playing_sound.channel]"]
		if (isnull(base_volume))
			continue
		var/sound/update = sound(playing_sound.file, playing_sound.repeat, FALSE, playing_sound.channel)
		update.volume = base_volume * C.get_sound_volume_multiplier(type)
		update.status = SOUND_UPDATE
		sound_to(C, update)


/// Sound token: новая громкость, при No отключение, при Yes - подключение к тому, что играет рядом
/// (сам токен подключает только при входе в зону слышимости или новом треке)
/singleton/sound_volume/proc/update_tokens(client/C)
	var/mob/listener = C?.mob
	if (!listener)
		return
	var/turf/listener_turf = get_turf(listener)
	for (var/sound_id in GLOB.sound_player.sound_tokens_by_sound_id)
		for (var/datum/sound_token/token as anything in GLOB.sound_player.sound_tokens_by_sound_id[sound_id])
			if (token.preference != preference || !token.source)
				continue
			if (listener in token.listeners)
				token.PrivUpdateListener(listener)
			else if (listener_turf && (listener_turf in token.can_be_heard_from) && (listener in all_hearers(token.source, token.range)))
				token.PrivAddListener(listener) // настройку проверяет сам токен


/// Yes/No sound token переключили откуда угодно - применяем сразу
/datum/client_preference/changed(mob/preference_mob, new_value)
	. = ..()
	var/singleton/sound_volume/volume = get_sound_volume_by_preference(type)
	if (volume && preference_mob?.client)
		volume.update_tokens(preference_mob.client)


/singleton/sound_volume/lobby
	key = "lobby"
	default_volume = 30
	preference = /datum/client_preference/play_lobby_music


/singleton/sound_volume/lobby/get_channels()
	return list(GLOB.lobby_sound_channel)


/singleton/sound_volume/admin
	key = "admin"
	preference = /datum/client_preference/play_admin_midis


/singleton/sound_volume/admin/get_channels()
	return list(GLOB.admin_sound_channel)


/singleton/sound_volume/ambience
	key = "ambience"
	preference = /datum/client_preference/play_ambiance


/singleton/sound_volume/ambience/get_channels()
	return list(GLOB.ambience_channel_vents, GLOB.ambience_channel_forced, GLOB.ambience_channel_common)


/singleton/sound_volume/weather
	key = "weather"
	preference = /datum/client_preference/play_weather_ambience


/singleton/sound_volume/weather/get_channels()
	return list(GLOB.weather_channel, GLOB.ambience_channel_weather)


/singleton/sound_volume/announcement
	key = "announcement"
	preference = /datum/client_preference/play_announcement_sfx


/singleton/sound_volume/jukebox
	key = "jukebox"
	preference = /datum/client_preference/play_jukeboxes


/singleton/sound_volume/instrument
	key = "instrument"
	preference = /datum/client_preference/play_instruments


/proc/get_sound_volume_by_key(key)
	RETURN_TYPE(/singleton/sound_volume)
	for (var/singleton/sound_volume/volume as anything in GET_SINGLETON_SUBTYPE_LIST(/singleton/sound_volume))
		if (volume.key == key)
			return volume


/// Таблицы для частых вызовов (каждый звук, каждый шаг у джукбокса), строятся при первом обращении
GLOBAL_LIST(sound_volumes_by_preference)
GLOBAL_LIST(sound_volumes_by_channel)


/proc/build_sound_volume_maps()
	GLOB.sound_volumes_by_preference = list()
	GLOB.sound_volumes_by_channel = list()
	for (var/singleton/sound_volume/volume as anything in GET_SINGLETON_SUBTYPE_LIST(/singleton/sound_volume))
		if (volume.preference)
			GLOB.sound_volumes_by_preference[volume.preference] = volume
		for (var/channel in volume.get_channels())
			GLOB.sound_volumes_by_channel["[channel]"] = volume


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
	/// Канал = громкость звука до ползунка, для update_channels()
	var/list/sound_base_volumes


/datum/preferences/proc/get_sound_volume(volume_type)
	var/singleton/sound_volume/volume = GET_SINGLETON(volume_type)
	if (!volume)
		return 100
	var/value = sound_volumes?[volume.key]
	return isnum(value) ? value : volume.default_volume


/// 0 переключает на No, больше 0 - на Yes. TRUE, если Yes/No переключился (нужна перерисовка).
/datum/preferences/proc/set_sound_volume(key, value)
	var/singleton/sound_volume/volume = get_sound_volume_by_key(key)
	if (!volume)
		return FALSE
	value = text2num(value)
	if (!isnum(value))
		return FALSE
	value = clamp(round(value, 1), 0, 100)
	if (!islist(sound_volumes))
		sound_volumes = list()
	if (sound_volumes[volume.key] != value)
		sound_volumes[volume.key] = value
		SScharacter_setup.queue_preferences_save(src)
		volume.apply(client)

	if (!client || !volume.preference)
		return FALSE
	var/wanted = value > 0 ? GLOB.PREF_YES : GLOB.PREF_NO
	if (client.get_preference_value(volume.preference) == wanted)
		return FALSE
	client.set_preference(volume.preference, wanted)
	SScharacter_setup.queue_preferences_save(src)
	return TRUE


/// Yes при ползунке на 0 возвращает громкость по умолчанию, иначе звука не будет
/datum/preferences/proc/set_sound_toggle(key, value)
	var/singleton/sound_volume/volume = get_sound_volume_by_key(key)
	if (!volume?.preference || !client)
		return FALSE
	if (value != GLOB.PREF_YES && value != GLOB.PREF_NO)
		return FALSE
	if (value == GLOB.PREF_YES && get_sound_volume(volume.type) <= 0)
		if (!islist(sound_volumes))
			sound_volumes = list()
		sound_volumes[volume.key] = volume.default_volume
		volume.apply(client)
	client.set_preference(volume.preference, value)
	SScharacter_setup.queue_preferences_save(src)
	return TRUE


/client/proc/get_sound_volume(volume_type)
	if (prefs)
		return prefs.get_sound_volume(volume_type)
	var/singleton/sound_volume/volume = GET_SINGLETON(volume_type)
	return volume ? volume.default_volume : 100


/client/proc/get_sound_volume_multiplier(volume_type)
	return get_sound_volume(volume_type) / 100


/// sound_to() с громкостью по ползунку; без volume_type ползунок берётся по каналу. Датум не меняется.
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
		LAZYSET(C.sound_base_volumes, "[S.channel]", base_volume)
	S.volume = base_volume * C.get_sound_volume_multiplier(volume_type)
	sound_to(target, S)
	S.volume = base_volume
