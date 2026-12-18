/obj/machinery/media/music_writer/Destroy()
	QDEL_NULL(disk)
	customer = null
	return ..()

/obj/machinery/media/music_writer/Process()
	var/needs_update = FALSE
	if(writing && !check_victim())
		set_off()
		needs_update = TRUE
	if(cooldown > 0)
		cooldown = max(0, cooldown - 1 SECOND)
		needs_update = TRUE
	if(needs_update)
		SStgui.update_uis(src)

/obj/machinery/media/music_writer/check_victim()
	if(customer && !QDELETED(customer) && Adjacent(customer))
		return TRUE
	return FALSE

/obj/machinery/media/music_writer/use_tool(obj/item/tool, mob/user, list/click_params)
	var/had_disk = !!disk
	. = ..()
	if(!had_disk && disk)
		update_tgui_static_data_for_all_viewers()

/obj/machinery/media/music_writer/eject(mob/user)
	. = ..()
	update_tgui_static_data_for_all_viewers()

/obj/machinery/media/music_writer/tgui_static_data(mob/user)
	return list("disk_icon" = disk ? tgui_item_icon_base64(disk) : null)

/obj/machinery/media/music_writer/physical_attack_hand(mob/user)
	return FALSE

/obj/machinery/media/music_writer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/media/music_writer/interact(mob/user)
	tgui_interact(user)

/obj/machinery/media/music_writer/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/media/music_writer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		playsound(src, 'packs/infinity/sound/machines/console/console2.ogg', 40, 1)
		ui = new(user, src, "MusicWriter", name)
		ui.open()

/obj/machinery/media/music_writer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"writing" = !!writing,
		"customer_name" = customer ? customer.name : null,
		"cooldown" = cooldown,
		"cooldown_max" = 3 MINUTES,
		"holding_tape" = istype(user?.get_active_hand(), /obj/item/music_tape),
		"disk" = null,
	)
	if(disk)
		data["disk"] = list(
			"name" = disk.name,
			"track_title" = disk.track ? disk.track.title : null,
			"rewrites_left" = disk.rewrites_left,
			"rewrites_max" = initial(disk.rewrites_left),
			"ruined" = !!disk.ruined,
			"icon_state" = disk.icon_state,
		)
	return data

/obj/machinery/media/music_writer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("insert")
			if(usr.incapacitated() || disk || writing)
				return FALSE
			var/obj/item/music_tape/D = usr.get_active_hand()
			if(!istype(D))
				to_chat(usr, SPAN_NOTICE("Hold a music cassette in your active hand to insert it."))
				return FALSE
			return use_tool(D, usr)

		if("eject")
			if(usr.incapacitated())
				return FALSE
			if(!disk)
				to_chat(usr, SPAN_NOTICE("There's no disk in \the [src]"))
				return FALSE
			if(writing)
				to_chat(usr, SPAN_DANGER("You can't eject the disk while \the [src] is working."))
				return FALSE
			visible_message(SPAN_NOTICE("[usr] eject the disk from \the [src]."))
			eject(usr)
			return TRUE

		if("write")
			if(writing || customer || !disk || cooldown > 0)
				return FALSE
			if(disk.rewrites_left <= 0)
				playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
				to_chat(usr, SPAN_DANGER("You can't rewrite this disk - the tape was rewriten too many times."))
				return TRUE

			var/prefill_title = sanitizeSafe(params["title"], encode = 0)
			if(tgui_write_disk(usr, prefill_title))
				message_admins("[customer.real_name]([customer.ckey]) uploaded new sound <a href='byond://?_src_=holder;listensound=\ref[disk.track.source]'>(preview)</A> in <a href='byond://?_src_=holder;adminplayerobservefollow=\ref[src]'>the cassette</a> named as \"[disk.track.title]\". <a href='byond://?_src_=holder;wipedata=\ref[disk]'>Wipe</A> data.")
				cooldown += 3 MINUTES
				SStgui.update_uis(src)
				addtimer(new Callback(src, PROC_REF(tgui_write_complete_chime), usr), 4 SECONDS)
			return TRUE

/obj/machinery/media/music_writer/proc/tgui_write_disk(mob/user, prefill_title)
	set_on(user)
	SStgui.update_uis(src)

	playsound(src, pick(GLOB.console_interact_sound), 40, 1)

	var/new_sound_file = input(user, "Pick file:", "File") as null|sound
	if(!new_sound_file || QDELETED(src) || QDELETED(user) || !disk || !writing || customer != user || !check_victim())
		if(!QDELETED(src))
			playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
			set_off()
			SStgui.update_uis(src)
		return FALSE

	var/new_name = prefill_title
	if(!new_name)
		playsound(src, pick(GLOB.console_interact_sound), 40, 1)
		new_name = input(user, "Name the cassette:") as null|text
		if(!new_name || QDELETED(src) || QDELETED(user) || !disk || !writing || customer != user || !check_victim())
			if(!QDELETED(src))
				playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
				set_off()
				SStgui.update_uis(src)
			return FALSE
		new_name = sanitizeSafe(new_name, encode = 0)

	if(!new_name)
		playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
		set_off()
		SStgui.update_uis(src)
		return FALSE

	playsound(src, 'packs/infinity/sound/machines/console/console.ogg', 40)
	disk.SetName("cassette - \"[new_name]\"")

	if(disk.track)
		qdel(disk.track)

	var/datum/jukebox_track/T = new(new_name, new_sound_file)
	if(!T)
		set_off()
		SStgui.update_uis(src)
		return FALSE

	disk.track = T
	disk.uploader_ckey = customer.ckey
	disk.rewrites_left--
	return TRUE

/obj/machinery/media/music_writer/proc/tgui_write_complete_chime(mob/user)
	if(QDELETED(src))
		return
	playsound(src, 'packs/infinity/sound/machines/console/console_success.ogg', 40, 1)
	addtimer(new Callback(src, PROC_REF(tgui_write_finish), user), 2 SECONDS)

/obj/machinery/media/music_writer/proc/tgui_write_finish(mob/user)
	if(QDELETED(src))
		return
	if(writing && disk && user && !QDELETED(user) && Adjacent(user))
		eject(user)
	set_off()
	SStgui.update_uis(src)
