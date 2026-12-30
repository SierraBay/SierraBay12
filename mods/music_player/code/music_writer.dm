/obj/machinery/media/music_writer
	name = "music disks rewriter"
	desc = "A machine which rewrites musical disks."
	icon = 'packs/infinity/icons/obj/machinery/disk_writer.dmi'
	icon_state = "writer_off"
	density = FALSE
	power_channel = EQUIP
	use_power = 1
	idle_power_usage = 10
	active_power_usage = 100
	anchored = TRUE

	var/mob/customer //current user
	var/cooldown = 0 // Every 3 minute after successful re-write.

	var/writing = FALSE

	var/obj/item/music_tape/disk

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

/obj/machinery/media/music_writer/on_update_icon()
	if(writing)
		icon_state = "writer_on"
	else
		icon_state = "writer_off"

/obj/machinery/media/music_writer/proc/check_victim()
	if(customer && !QDELETED(customer) && Adjacent(customer))
		return TRUE
	return FALSE

/obj/machinery/media/music_writer/proc/set_off()
	if(customer)
		customer = null
	writing = FALSE
	update_icon()

/obj/machinery/media/music_writer/proc/set_on(mob/M)
	if(M)
		customer = M
		writing = TRUE
		update_icon()

/obj/machinery/media/music_writer/use_tool(obj/item/tool, mob/user, list/click_params)
	if(istype(tool, /obj/item/music_tape))
		var/obj/item/music_tape/D = tool
		if(disk)
			to_chat(user, SPAN_NOTICE("There is already a disk inside."))
			return TRUE

		if(D.ruined)
			to_chat(user, SPAN_NOTICE("\The [D] is ruined, you can't use it."))
			return TRUE

		visible_message(SPAN_NOTICE("[user] inserts the disk in \the [src]'s card slot."))
		user.drop_item()
		D.forceMove(src)
		disk = D
		update_tgui_static_data_for_all_viewers()
		return TRUE
	return ..()

/obj/machinery/media/music_writer/physical_attack_hand(mob/user)
	return FALSE

/obj/machinery/media/music_writer/interact(mob/user)
	tgui_interact(user)

/obj/machinery/media/music_writer/attack_ai(mob/user)
	return

/obj/machinery/media/music_writer/OnTopic(mob/user, list/href_list)
	if(href_list["write"])
		if(!writing && !customer && disk && cooldown == 0)
			if(disk.rewrites_left > 0)
				if(write_disk(usr))
					message_admins("[customer.real_name]([customer.ckey]) uploaded new sound <a href='byond://?_src_=holder;listensound=\ref[disk.track.source]'>(preview)</A> in <a href='byond://?_src_=holder;adminplayerobservefollow=\ref[src]'>the cassette</a> named as \"[disk.track.title]\". <a href='byond://?_src_=holder;wipedata=\ref[disk]'>Wipe</A> data.")
					cooldown += 3 MINUTES
					sleep(4 SECONDS)

					playsound(src, 'packs/infinity/sound/machines/console/console_success.ogg', 40, 1)
					sleep(2 SECONDS)

					eject(usr)
					set_off()
			else
				playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
				to_chat(usr, SPAN_DANGER("You can't rewrite this disk - the tape was rewriten too many times."))

	if(href_list["eject"])
		if(usr.incapacitated())
			return

		if(!disk)
			to_chat(usr, SPAN_NOTICE("There's no disk in \the [src]"))
			return

		if(writing)
			to_chat(usr, SPAN_DANGER("You can't eject the disk while \the [src] is working."))
			return

		visible_message(SPAN_NOTICE("[usr] eject the disk from \the [src]."))
		eject(usr)

	return TOPIC_REFRESH

/obj/machinery/media/music_writer/proc/write_disk(mob/user)
	set_on(user)

	playsound(src, pick(GLOB.console_interact_sound), 40, 1)

	var/new_sound_file = input(user, "Pick file:","File") as null|sound
	if(!new_sound_file)
		playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
		set_off()
		return

	playsound(src, pick(GLOB.console_interact_sound), 40, 1)

	var/new_name = input(user, "Name the cassette:") as null|text
	if(!new_name)
		playsound(src, 'packs/infinity/sound/machines/console/console_error.ogg', 40, 1)
		set_off()
		return

	playsound(src, pick(GLOB.console_interact_sound), 40, 1)

	new_name = sanitizeSafe(new_name)

	if(new_sound_file && new_name && writing)
		playsound(src, 'packs/infinity/sound/machines/console/console.ogg', 40)

		disk.SetName("cassette - \"[new_name]\"")

		if(disk.track) //Removing old datum disk if there one
			qdel(disk.track)

		var/datum/jukebox_track/T = new(new_name, new_sound_file)
		T.uploaded = TRUE
		disk.track = T
		disk.uploader_ckey = customer.ckey
		disk.rewrites_left--
		return 1
	return 0

/obj/machinery/media/music_writer/proc/eject(mob/user)
	playsound(src, 'packs/infinity/sound/machines/console/console3.ogg', 40, 1)
	user.put_in_hands(disk)
	disk = null
	update_tgui_static_data_for_all_viewers()

/obj/machinery/media/music_writer/Destroy()
	QDEL_NULL(disk)
	customer = null
	return ..()

/obj/machinery/media/music_writer/tgui_static_data(mob/user)
	return list("disk_icon" = disk ? tgui_item_icon_base64(disk) : null)

/obj/machinery/media/music_writer/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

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
