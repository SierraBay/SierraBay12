/obj/machinery/disk_cloner
	name = "Disk cloner"
	desc = "Machine used for copying files from one disk to another disk."
	icon = 'mods/RnD/icons/disk_cloner.dmi'
	icon_state = "disk_cloner"
	density = TRUE
	anchored = TRUE
	use_power = POWER_USE_IDLE
	idle_power_usage = 5
	active_power_usage = 500

	var/copying_delay = 0

	var/obj/item/stock_parts/computer/hard_drive/original = null
	var/obj/item/stock_parts/computer/hard_drive/copy = null
	base_type = /obj/machinery/disk_cloner
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = list(
		/obj/item/stock_parts/scanning_module,
		/obj/item/stock_parts/scanning_module,
		/obj/item/stock_parts/micro_laser,
		/obj/item/stock_parts/micro_laser,

	)

	var/copying = FALSE


/obj/machinery/disk_cloner/Initialize()
	. = ..()
	update_icon()

/obj/machinery/disk_cloner/RefreshParts()
	..()
	var/laser_rating = 0
	var/scanner_rating = 0
	for(var/obj/item/stock_parts/scanning_module/SM in component_parts)
		scanner_rating += SM.rating
	for(var/obj/item/stock_parts/micro_laser/ML in component_parts)
		laser_rating += ML.rating

	if(scanner_rating+laser_rating >= 9)
		copying_delay = 5
	else if(scanner_rating+laser_rating >= 6)
		copying_delay = 10
	else
		copying_delay = 25

/obj/machinery/disk_cloner/use_tool(obj/item/I, mob/user)
	if ((. = ..()))
		return
	if(panel_open)
		return

	if(istype(I, /obj/item/stock_parts/computer/hard_drive))
		if(!original)
			original = put_disk(I, user)
			to_chat(user, SPAN_NOTICE("You put \the [I] into the first slot of [src]."))
		else if(!copy)
			copy = put_disk(I, user)
			to_chat(user, SPAN_NOTICE("You put \the [I] into the second slot of [src]."))
		else
			to_chat(user, SPAN_NOTICE("[src]'s slots is full."))

	user.set_machine(src)
	ui_interact(user)
	update_icon()


/obj/machinery/disk_cloner/Destroy()
	if(original)
		original.forceMove(src.loc)
		original = null
	if(copy)
		copy.forceMove(src.loc)
		copy = null
	. = ..()

/obj/machinery/disk_cloner/proc/put_disk(obj/item/stock_parts/computer/hard_drive/AD, mob/user)
	ASSERT(istype(AD))

	user.unEquip(AD,src)
	return AD


/obj/machinery/disk_cloner/attack_hand(mob/user as mob)
	if(..())
		return TRUE

	user.set_machine(src)
	ui_interact(user)
	update_icon()


/obj/machinery/disk_cloner/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"copying" = !!copying,
	)

	if(original)
		data["disk1"] = original.ui_data()
		data["copyingtotal"] = LAZYLEN(original.stored_files)

	if(copy)
		data["disk2"] = copy.ui_data()
		data["copyingnow"] = LAZYLEN(copy.stored_files)

	return data


/obj/machinery/disk_cloner/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/disk_cloner/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "DiskCloner", "Disk Cloner")
		ui.open()

/obj/machinery/disk_cloner/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	var/mob/user = ui.user
	user.set_machine(src)

	switch(action)
		if("start")
			if(copying)
				copying = FALSE
			else if(!inoperable() && original && copy && !copy.used_capacity)
				copy()
			return TRUE

		if("eject")
			if(copying)
				return FALSE
			var/slot = params["slot"]
			if(!(slot in list("f", "s")))
				return FALSE
			var/mob/living/H = isliving(user) ? user : null
			var/obj/item/stock_parts/computer/hard_drive/D = (H && istype(H.get_active_hand(), /obj/item/stock_parts/computer/hard_drive)) ? H.get_active_hand() : null

			if(slot == "f")
				if(original)
					original.forceMove(src.loc)
					if(H)
						H.put_in_active_hand(original)
					original = null
				else if(D && H.unEquip(D, src))
					original = D
			else
				if(copy)
					copy.forceMove(src.loc)
					if(H)
						H.put_in_active_hand(copy)
					copy = null
				else if(D && H.unEquip(D, src))
					copy = D

			SStgui.update_uis(src)
			update_icon()
			return TRUE

	return FALSE


/obj/machinery/disk_cloner/proc/copy()
	copying = TRUE
	update_use_power(POWER_USE_ACTIVE)
	SStgui.update_uis(src)
	update_icon()
	if(original && copy)
		copy.name = original.name

		for(var/f in original.stored_files)
			if(QDELETED(src) || !(original && copy) || !copying || !f)
				break

			var/datum/computer_file/original_file = f
			var/datum/computer_file/copying_file = original_file.clone()

			// Store the copied file. If the disc is faulty or out of space - stop the copying process.
			if(!copy.create_file(copying_file))
				break

			SStgui.update_uis(src)
			update_icon()
			sleep(copying_delay)

	if(QDELETED(src))
		return

	copying = FALSE
	update_use_power(POWER_USE_IDLE)
	SStgui.update_uis(src)
	update_icon()


/obj/machinery/disk_cloner/on_update_icon()
	ClearOverlays()

	if(panel_open)
		overlays.Add(image(icon, icon_state = "disk_cloner_panel"))

	if(!stat)
		overlays.Add(image(icon, icon_state = "disk_cloner_screen"))
		overlays.Add(image(icon, icon_state = "disk_cloner_keyboard"))

		if(original)
			overlays.Add(image(icon, icon_state = "disk_cloner_screen_disk1"))

			if(LAZYLEN(original.stored_files))
				overlays.Add(image(icon, icon_state = "disk_cloner_screen_list1"))

		if(copy)
			overlays.Add(image(icon, icon_state = "disk_cloner_screen_disk2"))

			if(LAZYLEN(copy.stored_files))
				overlays.Add(image(icon, icon_state = "disk_cloner_screen_list2"))

		if(copying)
			overlays.Add(image(icon, icon_state = "disk_cloner_cloning"))

/obj/machinery/disk_cloner/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/disk_cloner/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/disk_cloner/attack_ghost(mob/user)
	tgui_interact(user)


/obj/item/stock_parts/circuitboard/disk_cloner
	name = "circuit board (disk cloner)"
	build_path = /obj/machinery/disk_cloner
	board_type = "machine"
	origin_tech = list(TECH_DATA = 4)
	req_components = list(
							/obj/item/stock_parts/scanning_module = 2,
							/obj/item/stock_parts/micro_laser = 2
	)
	additional_spawn_components = list(
							/obj/item/stock_parts/console_screen = 1,
							/obj/item/stock_parts/keyboard = 1,
							/obj/item/stock_parts/power/apc/buildable = 1
	)

/datum/design/circuit/disk_cloner
	name = "disk cloner board"
	id = "disk_cloner"
	req_tech = list(TECH_DATA = 4, TECH_ENGINEERING = 3)
	build_path = /obj/item/stock_parts/circuitboard/disk_cloner
	sort_string = "HABZZ"
