// The instrument token constructor doesn't call the parent, so preference is set here
/datum/sound_token/instrument
	preference = /datum/client_preference/play_instruments


/datum/sound_token/PrivUpdateListener(listener, update_sound = TRUE)
	var/mob/M = listener
	var/singleton/sound_volume/volume = get_sound_volume_by_preference(preference)
	if (!volume || !istype(M) || !M.client)
		return ..()

	var/base_volume = sound.volume
	sound.volume = base_volume * M.client.get_volume_slider_multiplier(volume.type)
	. = ..()
	sound.volume = base_volume
