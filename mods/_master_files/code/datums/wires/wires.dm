/datum/wires
	var/tgui_collecting_status = FALSE
	var/list/tgui_wire_orders

/datum/wires/Destroy()
	tgui_wire_orders = null
	return ..()

/datum/wires/tgui_host(mob/user)
	return holder ? holder : src

/datum/wires/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/datum/wires/tgui_status(mob/user, datum/tgui_state/state)
	if(!holder || QDELETED(holder) || !isliving(user) || !user.client)
		return STATUS_CLOSE
	return ..()

/datum/wires/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Wires", holder ? holder.name : "Wires")
		ui.open()

/datum/wires/Interact(mob/living/user)
	if(!user)
		return FALSE
	if(!holder || !CanUse(user))
		user.unset_machine()
		SStgui.close_uis(src)
		return FALSE
	build_tgui_wire_order(user)
	user.set_machine(holder)
	tgui_interact(user)
	return TRUE

/datum/wires/GetInteractWindow(mob/user)
	if(tgui_collecting_status)
		return "<!-- wires -->"
	return ..()

/datum/wires/proc/build_tgui_wire_order(mob/user)
	var/list/wires_used = list()
	for(var/colour in wires)
		wires_used += prob(user.skill_fail_chance(SKILL_ELECTRICAL, 20, SKILL_TRAINED)) ? pick(wires) : colour
	if(!user.skill_check(SKILL_ELECTRICAL, SKILL_BASIC))
		wires_used = shuffle(wires_used)
	LAZYINITLIST(tgui_wire_orders)
	tgui_wire_orders["[REF(user)]"] = wires_used
	return wires_used

/datum/wires/proc/get_tgui_status_lines(mob/user)
	var/list/lines = list()
	tgui_collecting_status = TRUE
	var/raw_html = GetInteractWindow(user)
	tgui_collecting_status = FALSE
	if(!raw_html)
		return lines

	var/normalized = replacetextEx(raw_html, "<!-- wires -->", "")
	normalized = replacetext(normalized, "<br>", "\n")
	normalized = replacetext(normalized, "<BR>", "\n")
	normalized = replacetext(normalized, "</li>", "\n")
	normalized = replacetext(normalized, "<li>", "")
	for(var/chunk in splittext(normalized, "\n"))
		if(findtext(chunk, "remove_cell="))
			continue
		var/clean = html_decode(strip_html_properly(chunk))
		clean = trimtext(clean)
		if(length(clean))
			lines += clean
	return lines

/datum/wires/proc/tgui_extra_data(mob/user)
	return list()

/datum/wires/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	var/user_key = "[REF(user)]"
	var/list/ordered = LAZYACCESS(tgui_wire_orders, user_key)
	if(!islist(ordered) || !length(ordered))
		ordered = build_tgui_wire_order(user)

	var/list/colorblind_data = replace_colors_for_colorblind(user, ordered)
	var/list/wires_used = colorblind_data[1]
	var/list/color_mappings = colorblind_data[2]
	var/show_labels = user.skill_check(SKILL_ELECTRICAL, SKILL_MASTER)

	var/list/wire_entries = list()
	for(var/i in 1 to length(wires_used))
		var/original_colour = wires_used[i]
		if(!(original_colour in wires))
			continue
		var/display_colour = color_mappings[original_colour] || original_colour
		var/label = null
		if(show_labels)
			var/datum/wire_description/wire_desc = get_description(GetIndex(original_colour))
			if(wire_desc && wire_desc.skill_level <= SKILL_MASTER)
				label = wire_desc.label
			else
				label = "???"
		wire_entries += list(list(
			"key" = i,
			"color" = original_colour,
			"display_color" = display_colour,
			"cut" = !!IsColourCut(original_colour),
			"attached" = !!IsAttached(original_colour),
			"label" = label,
		))

	data["wires"] = wire_entries
	data["statuses"] = get_tgui_status_lines(user)
	data["tamper_resistant"] = !!random
	data["holder_name"] = holder ? holder.name : "Wires"
	var/list/extra = tgui_extra_data(user)
	if(islist(extra))
		data += extra
	return data

/datum/wires/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/living/L = usr
	if(!holder || !istype(L) || !in_range(holder, L) || !CanUse(L))
		SStgui.close_uis(src)
		return FALSE

	if(action == "remove_cell" && istype(src, /datum/wires/radio))
		var/obj/item/device/radio/R = holder
		if(R.cell && R.b_stat)
			L.put_in_hands(R.cell)
			to_chat(L, SPAN_NOTICE("You remove [R.cell] from \the [R]."))
			R.cell = null
			return TRUE
		return FALSE

	var/colour = params["wire"]
	if(!istext(colour) || !(colour in wires))
		return FALSE

	var/obj/item/I = L.get_active_hand()
	var/obj/item/offhand_item = null
	if(ishuman(L))
		var/mob/living/carbon/human/H = L
		offhand_item = H.wearing_rig && H.wearing_rig.selected_module

	holder.add_hiddenprint(L)
	switch(action)
		if("cut")
			if(!isWirecutter(I) && !isWirecutter(offhand_item))
				to_chat(L, SPAN_CLASS("error", "You need wirecutters!"))
				return FALSE
			var/message = CutWireColour(colour) ? SPAN_NOTICE("You mend the [colour] wire.") : SPAN_NOTICE("You cut the [colour] wire.")
			if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 20, SKILL_TRAINED)))
				RandomCut()
				message = SPAN_DANGER("You accidentally nick another wire in addition to the [colour] wire!")
			else if(!L.skill_check(SKILL_ELECTRICAL, SKILL_BASIC))
				RandomCutAll(10)
				message = SPAN_DANGER("You think you might have nicked some of the other wires in addition to the [colour] wire!")
			to_chat(L, message)
			playsound(L.loc, "sound/items/Wirecutter.ogg", 20)
			return TRUE
		if("pulse")
			var/obj/item/device/multitool/multimeter/meter = istype(I, /obj/item/device/multitool/multimeter) ? I : (istype(offhand_item, /obj/item/device/multitool/multimeter) ? offhand_item : null)
			if(meter)
				if(meter.in_use)
					return FALSE
				if(!L.skill_check(SKILL_ELECTRICAL, SKILL_TRAINED))
					to_chat(L, SPAN_NOTICE(meter.mode == "Measuring" ? "Вы не знаете с каким напряжением работает этот провод." : "Вы не умеете подключать мультиметр."))
					return TRUE
				meter.in_use = TRUE
				if(meter.mode == "Measuring")
					to_chat(L, SPAN_NOTICE("Вы подаёте напряжение на провод..."))
					var/completed = do_after(L, 50, holder)
					if(!QDELETED(meter))
						meter.in_use = FALSE
					if(!completed || QDELETED(src) || !holder || QDELETED(holder) || QDELETED(meter) || !CanUse(L))
						return FALSE
					var/obj/item/cur_offhand = ishuman(L) ? (L:wearing_rig && L:wearing_rig.selected_module) : null
					if(L.get_active_hand() != meter && cur_offhand != meter)
						return FALSE
					PulseColour(colour)
					to_chat(L, SPAN_NOTICE("Провод пропульсован."))
					return TRUE
				var/probed = do_after(L, 10, holder)
				if(!QDELETED(meter))
					meter.in_use = FALSE
				if(!probed || QDELETED(src) || !holder || QDELETED(holder) || QDELETED(meter) || !CanUse(L))
					return FALSE
				var/obj/item/cur_offhand_check = ishuman(L) ? (L:wearing_rig && L:wearing_rig.selected_module) : null
				if(L.get_active_hand() != meter && cur_offhand_check != meter)
					return FALSE
				if(!IsColourCut(colour))
					var/solved_fn = SolveWireFunction(wires[colour])
					if(solved_fn != "")
						to_chat(L, "the [colour] wire connected to [solved_fn]")
						playsound(get_turf(holder), 'mods/utility_items/sounds/mbeep.ogg', 20, 1)
					else
						to_chat(L, "the [colour] wire not connected")
				else
					to_chat(L, "the [colour] wire not connected")
				return TRUE
			if(!isMultitool(I) && !isMultitool(offhand_item))
				to_chat(L, SPAN_CLASS("error", "You need a multitool!"))
				return FALSE
			if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 30, SKILL_TRAINED)))
				RandomPulse()
				to_chat(L, SPAN_DANGER("You accidentally pulse another wire instead of the [colour] wire!"))
				if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 60, SKILL_BASIC)))
					RandomPulse()
			else
				PulseColour(colour)
				to_chat(L, SPAN_NOTICE("You pulse the [colour] wire."))
			playsound(L.loc, "sound/effects/pop.ogg", 20)
			if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 50, SKILL_BASIC)))
				wires = shuffle(wires)
				tgui_wire_orders = null
				to_chat(L, SPAN_DANGER("You get the wires all tangled up!"))
			return TRUE
		if("attach")
			var/failed = FALSE
			if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 80, SKILL_EXPERIENCED)))
				colour = pick(wires)
				to_chat(L, SPAN_DANGER("Are you sure you got the right wire?"))
				failed = TRUE
			if(IsAttached(colour))
				var/obj/item/O = Detach(colour)
				if(O)
					L.put_in_hands(O)
					to_chat(L, SPAN_NOTICE("You detach the signaller from the [colour] wire."))
				return TRUE
			if(istype(I, /obj/item/device/assembly/signaler))
				if(L.unEquip(I))
					Attach(colour, I)
					if(!failed)
						to_chat(L, SPAN_NOTICE("You attach the signaller to the [colour] wire."))
				return TRUE
			to_chat(L, SPAN_CLASS("error", "You need a remote signaller!"))
			return FALSE
		if("examine")
			var/obj/item/device/multitool/multimeter/meter = istype(I, /obj/item/device/multitool/multimeter) ? I : (istype(offhand_item, /obj/item/device/multitool/multimeter) ? offhand_item : null)
			if(meter)
				if(meter.in_use)
					return FALSE
				if(!L.skill_check(SKILL_ELECTRICAL, SKILL_TRAINED))
					to_chat(L, SPAN_NOTICE("Вы не знаете как с этим работать."))
					return TRUE
				if(meter.mode != "Checking")
					to_chat(L, SPAN_NOTICE("Переключите мультиметр в режим прозвонки."))
					return TRUE
				meter.in_use = TRUE
				to_chat(L, SPAN_NOTICE("Перебираем провода..."))
				to_chat(L, "[name_by_type()] wires:")
				var/list/unsolved_wires = wires.Copy()
				for(var/wire_colour in unsolved_wires)
					if(!do_after(L, 10, holder) || QDELETED(src) || !holder || QDELETED(holder) || QDELETED(meter) || !CanUse(L))
						if(!QDELETED(meter))
							meter.in_use = FALSE
						return FALSE
					var/obj/item/cur_offhand = ishuman(L) ? (L:wearing_rig && L:wearing_rig.selected_module) : null
					if(L.get_active_hand() != meter && cur_offhand != meter)
						meter.in_use = FALSE
						return FALSE
					if(!IsColourCut(wire_colour))
						var/solved_fn = SolveWireFunction(unsolved_wires[wire_colour])
						if(solved_fn != "")
							to_chat(L, "the [wire_colour] wire connected to [solved_fn]")
							playsound(get_turf(holder), 'mods/utility_items/sounds/mbeep.ogg', 20, 1)
						else
							to_chat(L, "the [wire_colour] wire not connected")
					else
						to_chat(L, "the [wire_colour] wire not connected")
				if(!QDELETED(meter))
					meter.in_use = FALSE
				return TRUE
			to_chat(L, ExamineWire(GetIndex(colour), L))
			return TRUE

/datum/wires/radio/tgui_extra_data(mob/user)
	var/obj/item/device/radio/R = holder
	return list("can_remove_cell" = !!R?.cell)

/datum/wires/tactical_terminal/tgui_status(mob/user, datum/tgui_state/state)
	var/obj/item/tactical_terminal/T = holder
	if(!istype(T) || T.hack_phase != 1)
		return STATUS_CLOSE
	return ..()
