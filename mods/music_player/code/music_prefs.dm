// Music players share one preference and one volume slider (SOUND_VOLUME mod) with jukeboxes and boomboxes
/datum/client_preference/play_jukeboxes
	description ="Play jukeboxes and boomboxes"
	key = "SOUND_JUKEBOXES"

/// Tracks uploaded by players (every tape track), in music players and jukeboxes alike.
/// On No the file is not sent to the client at all. Shown in the sound group of the SOUND_VOLUME mod, without a slider
/datum/client_preference/play_uploaded_music
	description = "Play uploaded music"
	key = "SOUND_UPLOADED_MUSIC"

/datum/client_preference/play_uploaded_music/changed(mob/preference_mob, new_value)
	if(!preference_mob)
		return
	for(var/sound_id in GLOB.sound_player.sound_tokens_by_sound_id)
		for(var/datum/sound_token/token as anything in GLOB.sound_player.sound_tokens_by_sound_id[sound_id])
			if(token.uploaded)
				token.RecheckListener(preference_mob)

/// "Play music players" (SOUND_PMPS) was removed. Music players only ever played uploaded tapes, so its No carries over here
/datum/category_item/player_setup_item/player_global/settings/sanitize_preferences()
	var/list/values = pref.preference_values
	if(islist(values) && values["SOUND_PMPS"] == GLOB.PREF_NO && !("SOUND_UPLOADED_MUSIC" in values))
		values["SOUND_UPLOADED_MUSIC"] = GLOB.PREF_NO
	..()

/datum/jukebox_track
	/// Uploaded by a player: a custom tape or the tape rewriter
	var/uploaded = FALSE

/datum/sound_token
	var/datum/client_preference/preference
	/// Plays an uploaded track, so Play uploaded music is checked too
	var/uploaded = FALSE

/datum/sound_token/proc/check_preference(atom/listener)
	if(preference)
		var/mob/M = listener
		if(istype(M))
			if((M.get_preference_value(preference) != GLOB.PREF_YES))
				return FALSE
	if(uploaded && ismob(listener))
		var/mob/M = listener
		if(M.get_preference_value(/datum/client_preference/play_uploaded_music) != GLOB.PREF_YES)
			return FALSE
	return TRUE

/// After a preference change: drops the listener on No, on Yes adds them at once if they are in range
/datum/sound_token/proc/RecheckListener(mob/listener)
	if(!source || !listener)
		return
	if(listener in listeners)
		// Via Loc: the token's sound coordinates are shared and left over from the last listener it updated
		PrivUpdateListenerLoc(listener)
		return
	var/turf/listener_turf = get_turf(listener)
	if(listener_turf && (listener_turf in can_be_heard_from) && (listener in all_hearers(source, range)))
		PrivAddListener(listener) // checks the preferences itself

/singleton/sound_player/PlaySoundDatum(atom/source, sound_id, sound/sound, range, prefer_mute, datum/client_preference/preference, uploaded)
	var/token_type = isnum(sound.environment) ? /datum/sound_token : /datum/sound_token/static_environment
	return new token_type(source, sound_id, sound, range, prefer_mute, preference, uploaded)

/singleton/sound_player/PlayLoopingSound(atom/source, sound_id, sound, volume, range, falloff = 1, echo, frequency, prefer_mute, datum/client_preference/preference, uploaded)
	var/sound/S = istype(sound, /sound) ? sound : new(sound)
	S.environment = 0 // Ensures a 3D effect even if x/y offset happens to be 0 the first time it's played
	S.volume  = volume
	S.falloff = falloff
	S.echo = echo
	S.frequency = frequency
	S.repeat = TRUE

	return PlaySoundDatum(source, sound_id, S, range, prefer_mute, preference, uploaded)

/datum/sound_token/New(atom/source, sound_id, sound/sound, range = 4, prefer_mute = FALSE, datum/client_preference/preference, uploaded)
	src.preference	= preference
	src.uploaded = uploaded
	..()

/datum/sound_token/PrivAddListener(atom/listener)
	if(!check_preference(listener))
		return
	..()

/datum/sound_token/PrivUpdateListener(listener, update_sound = TRUE)
	if(!check_preference(listener))
		PrivRemoveListener(listener)
		return
	..()


/datum/jukebox/Play()
	if (playing)
		return
	var/datum/jukebox_track/track = tracks[index]
	if (!track.source)
		return
	playing = TRUE
	token = GLOB.sound_player.PlayLoopingSound(owner, sound_id, track.source,
		volume, range, falloff, frequency = frequency, prefer_mute = TRUE, preference = /datum/client_preference/play_jukeboxes, uploaded = track.uploaded)
	owner.queue_icon_update()