/datum/jukebox
	var/atom/owner
	var/sound_id
	var/datum/sound_token/token
	var/list/tracks
	var/index = 1
	var/volume = 20
	var/volume_max = 50
	var/volume_step = 10
	var/frequency = 1
	var/range = 7
	var/falloff = 1
	var/template
	var/ui_title
	var/ui_width
	var/ui_height
	var/playing


/datum/jukebox/New(atom/_owner, _template, _ui_title, _ui_width, _ui_height)
	. = ..()
	if (QDELETED(_owner) || !istom(_owner))
		qdel(src)
		return
	owner = _owner
	tracks = list()
	for (var/path in GLOB.jukebox_tracks)
		var/singleton/audio/track/track = GET_SINGLETON(path)
		AddTrack(track.display || track.title, track.source)
	sound_id = "[/datum/jukebox]_[sequential_id(/datum/jukebox)]"
	template = _template
	ui_title = _ui_title
	ui_width = _ui_width
	ui_height = _ui_height


/datum/jukebox/Destroy()
	QDEL_NULL_LIST(tracks)
	QDEL_NULL(token)
	owner = null
	return ..()


/datum/jukebox/proc/AddTrack(title = "Track [length(tracks) + 1]", source)
	tracks += new /datum/jukebox_track (title, source)


/datum/jukebox/proc/ClearTracks()
	QDEL_NULL_LIST(tracks)
	tracks = list()


/datum/jukebox/proc/Next()
	if (++index > length(tracks))
		index = 1
	if (playing)
		Stop()
		Play()


/datum/jukebox/proc/Last()
	if (--index < 1)
		index = length(tracks)
	if (playing)
		Stop()
		Play()


/datum/jukebox/proc/Track(_index)
	_index = text2num(_index)
	if (!IsInteger(_index))
		return
	index = clamp(_index, 1, length(tracks))
	if (playing)
		Stop()
		Play()


/datum/jukebox/proc/Stop()
	playing = FALSE
	QDEL_NULL(token)
	owner.queue_icon_update()


/datum/jukebox/proc/Play()
	if (playing)
		return
	var/datum/jukebox_track/track = tracks[index]
	if (!track.source)
		return
	playing = TRUE
	token = GLOB.sound_player.PlayLoopingSound(owner, sound_id, track.source,
		volume, range, falloff, frequency = frequency, prefer_mute = TRUE)
	owner.queue_icon_update()


/datum/jukebox/proc/Volume(_volume)
	_volume = text2num(_volume)
	if (!isfinite(_volume))
		return
	if (_volume >= 0)
		volume = min(_volume, volume_max)
	else if (_volume == -1)
		volume = max(volume - volume_step, 0)
	else if (_volume == -2)
		volume = min(volume + volume_step, volume_max)
	if (token)
		token.SetVolume(volume)


/datum/jukebox/proc/ModifyCurrentTrack()
	if (!isadmin(usr.client))
		return
	var/track_name = sanitize(input(usr, "Give the current track a new name.", "Name track") as text|null)
	if (!track_name)
		return
	var/track_file = input(usr, "Pick an audio file. Mono-tracked ogg files are recommended, for file size.", "Upload audio file") as file|null
	if (!track_file)
		return
	var/datum/jukebox_track/track = tracks[index]
	track.title = track_name
	track.source = track_file
	log_and_message_admins("has modified a jukebox track belonging to [src.owner]. New title: '[track_name]' with file [track_file]")
	if (playing)
		Stop()
		Play()


/datum/jukebox/nano_host()
	return owner


/datum/jukebox/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui, force_open = TRUE, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)


/datum/jukebox/Topic(href, href_list)
	switch ("[href_list["act"]]")
		if ("next")
			Next()
		if ("last")
			Last()
		if ("stop")
			Stop()
		if ("play")
			Play()
		if ("volume")
			Volume("[href_list["dat"]]")
		if ("track")
			Track("[href_list["dat"]]")
		if ("modify_track")
			ModifyCurrentTrack()
	return TOPIC_REFRESH



/datum/jukebox_track
	var/title
	var/source


/datum/jukebox_track/New(_title, _source)
	title = _title
	source = _source



GLOBAL_LIST_AS(jukebox_tracks, list(
	/singleton/audio/track/absconditus,
	/singleton/audio/track/ambispace,
	/singleton/audio/track/asfarasitgets,
	/singleton/audio/track/clouds_of_fire,
	/singleton/audio/track/comet_haley,
	/singleton/audio/track/df_theme,
	/singleton/audio/track/digit_one,
	/singleton/audio/track/dilbert,
	/singleton/audio/track/eighties,
	/singleton/audio/track/elevator,
	/singleton/audio/track/elibao,
	/singleton/audio/track/endless_space,
	/singleton/audio/track/floating,
	/singleton/audio/track/hull_rupture,
	/singleton/audio/track/human,
	/singleton/audio/track/inorbit,
	/singleton/audio/track/lasers,
	/singleton/audio/track/level3_mod,
	/singleton/audio/track/lysendraa,
	/singleton/audio/track/marhaba,
	/singleton/audio/track/martiancowboy,
	/singleton/audio/track/misanthropic_corridors,
	/singleton/audio/track/monument,
	/singleton/audio/track/nebula,
	/singleton/audio/track/on_the_rocks,
	/singleton/audio/track/one_loop,
	/singleton/audio/track/pwmur,
	/singleton/audio/track/rimward_cruise,
	/singleton/audio/track/space_oddity,
	/singleton/audio/track/thunderdome,
	/singleton/audio/track/torch,
	/singleton/audio/track/torn,
	/singleton/audio/track/treacherous_voyage,
	/singleton/audio/track/voidsent,
	/singleton/audio/track/wake,
	/singleton/audio/track/wildencounters
))

/obj/machinery/jukebox/interface_interact(mob/user)
	jukebox.tgui_interact(user)
	return TRUE

/obj/machinery/jukebox/custom_tape/interface_interact(mob/user)
	jukebox.tgui_interact(user)
	return TRUE

/datum/jukebox/tgui_host(mob/user)
	return owner

/datum/jukebox/tgui_status(mob/user, datum/tgui_state/state)
	if(istype(owner, /obj/machinery))
		var/obj/machinery/M = owner
		return min(..(), M.CanUseTopic(user))
	return ..()

/datum/jukebox/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Jukebox", ui_title || "MediaTronic Library")
		ui.open()

/datum/jukebox/proc/get_track_meta_map()
	var/static/list/track_meta_cache
	if(!track_meta_cache)
		track_meta_cache = list()
		for(var/path in GLOB.jukebox_tracks)
			var/singleton/audio/track/T = GET_SINGLETON(path)
			if(!istype(T))
				continue
			track_meta_cache["[T.source]"] = list(
				"author" = T.author,
				"collection" = T.collection,
			)
	return track_meta_cache

/datum/jukebox/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/meta_map = get_track_meta_map()
	var/obj/machinery/jukebox/custom_tape/CT = istype(owner, /obj/machinery/jukebox/custom_tape) ? owner : null
	var/obj/item/music_tape/tape_obj = CT ? CT.tape : null

	var/list/data_tracks = list()
	var/cur_author = null
	var/cur_collection = null
	for(var/i in 1 to length(tracks))
		var/datum/jukebox_track/T = tracks[i]
		var/is_tape_track = (tape_obj && tape_obj.track == T)
		var/list/M = T.source ? meta_map["[T.source]"] : null
		var/author = is_tape_track ? "Cassette Tape" : (M ? M["author"] : null)
		var/collection = is_tape_track ? tape_obj.name : (M ? M["collection"] : null)
		if(i == index)
			cur_author = author
			cur_collection = collection
		data_tracks += list(list(
			"index" = i,
			"title" = T.title,
			"author" = author,
			"collection" = collection,
			"is_tape" = !!is_tape_track,
		))

	var/datum/jukebox_track/current = is_valid_index(index, tracks) ? tracks[index] : null
	var/obj/machinery/MO = istype(owner, /obj/machinery) ? owner : null
	var/is_emagged = MO ? !!MO.emagged : FALSE

	var/list/data = list(
		"track" = current ? current.title : "None",
		"author" = cur_author,
		"collection" = cur_collection,
		"index" = index,
		"playing" = !!playing,
		"volume" = volume,
		"volume_max" = volume_max,
		"emagged" = is_emagged,
		"has_tape" = !!tape_obj,
		"tape_name" = tape_obj ? tape_obj.name : null,
		"is_admin" = isadmin(user?.client),
		"tracks" = data_tracks,
	)
	return data

/datum/jukebox/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("play")
			Play()
			return TRUE
		if("stop")
			Stop()
			return TRUE
		if("next")
			Next()
			return TRUE
		if("last")
			Last()
			return TRUE
		if("shuffle")
			if(!length(tracks))
				return FALSE
			index = rand(1, length(tracks))
			if(playing)
				Stop()
			Play()
			return TRUE
		if("track")
			var/target = params["index"]
			if(isnull(target))
				return FALSE
			Track(target)
			return TRUE
		if("volume")
			var/target = params["target"]
			if(isnull(target))
				return FALSE
			Volume(target)
			return TRUE
		if("modify_track")
			ModifyCurrentTrack()
			return TRUE
		if("eject")
			if(istype(owner, /obj/machinery/jukebox/custom_tape))
				var/obj/machinery/jukebox/custom_tape/J = owner
				if(!J.tape)
					return FALSE
				Stop()
				if(J.tape.track)
					tracks -= J.tape.track
				index = clamp(index, 1, max(1, length(tracks)))
				var/obj/item/music_tape/removed = J.tape
				J.tape = null
				if(!usr.put_in_hands(removed))
					removed.dropInto(J.loc)
				J.visible_message(SPAN_NOTICE("[usr] ejects \a [removed] from \the [J]."))
				J.verbs -= /obj/machinery/jukebox/custom_tape/verb/eject
				playsound(J, 'mods/jukebox_tapes/sounds/tape_eject.ogg', 40)
				return TRUE
			return FALSE
