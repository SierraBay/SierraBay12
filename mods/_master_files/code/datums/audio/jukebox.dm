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

/datum/jukebox/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui, force_open = TRUE, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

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
