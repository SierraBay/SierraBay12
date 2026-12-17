// Погода - отдельная настройка: раньше погода ядра шла под Play ambience, а погоду мода weather нельзя было выключить

/datum/client_preference/play_weather_ambience
	description = "Play weather ambience"
	key = "SOUND_WEATHER"


/datum/client_preference/play_weather_ambience/changed(mob/preference_mob, new_value)
	if (!preference_mob)
		return
	sound_to(preference_mob, sound(null, channel = GLOB.weather_channel))
	sound_to(preference_mob, sound(null, channel = GLOB.ambience_channel_weather))
	// Погода ядра не шлёт звук, пока помнит, что он играет: забываем, на следующем Life вернётся
	global.current_mob_ambience -= weakref(preference_mob)
	if (new_value != GLOB.PREF_YES || !isliving(preference_mob))
		return
	var/obj/weather/weather = locate() in get_turf(preference_mob)
	weather?.update_sound(preference_mob)
