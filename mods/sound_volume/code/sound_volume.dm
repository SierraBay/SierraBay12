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
		// SOUND_UPDATE применяет все настройки датума, а SoundQuery не отдаёт ни громкость, ни 3D.
		// Поэтому шлём копию того, что отправили: иначе звук теряет положение и «центрируется»
		var/sound/update = C.sound_by_channel?["[playing_sound.channel]"]
		if (!update)
			continue
		var/base_volume = update.volume
		update.volume = base_volume * C.get_volume_slider_multiplier(type)
		update.status = SOUND_UPDATE
		sound_to(C, update)
		update.volume = base_volume
		update.status = 0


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
				// Через Loc: координаты звука у токена общие и остаются от последнего слушателя, которого он пересчитал
				token.PrivUpdateListenerLoc(listener)
			else if (listener_turf && (listener_turf in token.can_be_heard_from) && (listener in all_hearers(token.source, token.range)))
				token.PrivAddListener(listener) // настройку проверяет сам токен


/// Все переключения Yes/No проходят здесь: окна, статпанель, верб Toggle Preference, Settings ядра.
/// Yes при ползунке на 0 возвращает громкость по умолчанию, иначе звука не будет
/client/set_preference(preference, set_preference)
	var/datum/client_preference/cp = get_client_preference(preference)
	var/singleton/sound_volume/volume = get_sound_volume_by_preference(cp?.type)
	if (!volume || !prefs)
		return ..()

	var/volume_reset = FALSE
	if (set_preference == GLOB.PREF_YES && prefs.get_sound_volume(volume.type) <= 0)
		if (!islist(prefs.sound_volumes))
			prefs.sound_volumes = list()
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


/singleton/sound_volume/lobby/get_channels()
	return list(GLOB.lobby_sound_channel)


/singleton/sound_volume/admin
	key = "admin"
	preference = /datum/client_preference/play_admin_midis


/singleton/sound_volume/admin/get_channels()
	return list(GLOB.admin_sound_channel)


/// В ядре No не глушил уже играющую админскую музыку
/datum/client_preference/play_admin_midis/changed(mob/preference_mob, new_value)
	if (preference_mob && new_value == GLOB.PREF_NO)
		sound_to(preference_mob, sound(null, channel = GLOB.admin_sound_channel))


/singleton/sound_volume/ambience
	key = "ambience"
	preference = /datum/client_preference/play_ambiance


/singleton/sound_volume/ambience/get_channels()
	return list(GLOB.ambience_channel_vents, GLOB.ambience_channel_forced, GLOB.ambience_channel_common)


/// В ядре No глушил гул вентиляции, но не сбрасывал флаг playing_vent_ambience,
/// и после Yes гул не возвращался, пока не побываешь в зоне без вентиляции
/datum/client_preference/play_ambiance/changed(mob/preference_mob, new_value)
	..()
	var/client/C = preference_mob?.client
	if (!C)
		return
	C.playing_vent_ambience = FALSE
	if (new_value != GLOB.PREF_YES || !isliving(preference_mob))
		return
	var/area/A = get_area(preference_mob)
	A?.play_ambience(preference_mob) // гул сразу, а не при следующей смене зоны


/singleton/sound_volume/weather
	key = "weather"
	preference = /datum/client_preference/play_weather_ambience


/singleton/sound_volume/weather/get_channels()
	return list(GLOB.weather_channel, GLOB.ambience_channel_weather)


/singleton/sound_volume/announcement
	key = "announcement"
	preference = /datum/client_preference/play_announcement_sfx


/// Сигнал уровня тревоги и суперматерии (sound token), пожарная и воздушная тревоги (playsound с volume_type)
/datum/client_preference/play_alarms
	description = "Play alarms"
	key = "SOUND_ALARMS"


/singleton/sound_volume/alarm
	key = "alarm"
	preference = /datum/client_preference/play_alarms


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
	/// Канал = копия последнего звука на нём, с громкостью до ползунка, для update_channels()
	var/list/sound_by_channel


/// Копия звука со всеми настройками, которые применяет SOUND_UPDATE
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
	if (!volume)
		return 100
	var/value = sound_volumes?[volume.key]
	return isnum(value) ? value : volume.default_volume


/// 0 переключает на No, больше 0 - на Yes. source - окно с ползунком ("setup" или "popup"), его не перерисовываем
/datum/preferences/proc/set_sound_volume(key, value, source)
	var/singleton/sound_volume/volume = get_sound_volume_by_key(key)
	if (!volume)
		return
	value = text2num(value)
	if (!isnum(value))
		return
	value = clamp(round(value, 1), 0, 100)
	if (!islist(sound_volumes))
		sound_volumes = list()
	if (sound_volumes[volume.key] == value)
		return
	sound_volumes[volume.key] = value
	SScharacter_setup.queue_preferences_save(src)
	if (!client)
		return

	// Переключение Yes/No само применит громкость и перерисует окна (/client/set_preference)
	var/wanted = value > 0 ? GLOB.PREF_YES : GLOB.PREF_NO
	if (volume.preference && client.get_preference_value(volume.preference) != wanted)
		client.set_preference(volume.preference, wanted)
		return
	volume.apply(client)
	client.refresh_sound_volume_windows(source)


/// Ссылки ползунков и кнопок Yes/No - общие для окна Sound Volume и раздела Settings. TRUE, если ссылка наша
/datum/preferences/proc/sound_volume_topic(list/href_list, source)
	if (href_list["set_sound_volume"])
		set_sound_volume(href_list["set_sound_volume"], href_list["value"], source)
		return TRUE
	if (href_list["set_sound_toggle"])
		var/singleton/sound_volume/volume = get_sound_volume_by_key(href_list["set_sound_toggle"])
		if (volume?.preference && client)
			client.set_preference(volume.preference, href_list["value"]) // значение проверяет set_preference
		return TRUE
	return FALSE


/client/proc/get_sound_volume(volume_type)
	if (prefs)
		return prefs.get_sound_volume(volume_type)
	var/singleton/sound_volume/volume = GET_SINGLETON(volume_type)
	return volume ? volume.default_volume : 100


/// Множитель ползунка (0-1). Не путать с /mob/proc/get_sound_volume_multiplier() - это глухота и защита ушей
/client/proc/get_volume_slider_multiplier(volume_type)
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
		LAZYSET(C.sound_by_channel, "[S.channel]", copy_sound_settings(S, base_volume))
	S.volume = base_volume * C.get_volume_slider_multiplier(volume_type)
	sound_to(target, S)
	S.volume = base_volume
