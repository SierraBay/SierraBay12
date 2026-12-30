// Wire datums. Created by Giacomand.
// Was created to replace a horrible case of copy and pasted code with no care for maintability.
// Goodbye Door wires, Cyborg wires, Vending Machine wires, Autolathe wires
// Protolathe wires, APC wires and Camera wires!

#define MAX_FLAG 65535

var/global/list/same_wires = list()
// 14 colours, if you're adding more than 14 wires then add more colours here
var/global/list/wireColours = list("red", "blue", "green", "darkred", "orange", "brown", "gold", "gray", "cyan", "navy", "purple", "pink", "black", "yellow")

/datum/wires

	var/random = 0 // Will the wires be different for every single instance.
	var/atom/holder = null // The holder
	var/holder_type = null // The holder type; used to make sure that the holder is the correct type.
	var/wire_count = 0 // Max is 16
	var/wires_status = 0 // BITFLAG OF WIRES

	var/list/wires = list()
	var/list/signallers = list()

	var/table_options = " align='center'"
	var/row_options1 = " width='80px'"
	var/row_options2 = " width='370px'"
	var/window_x = 500
	var/window_y = 470

	var/list/descriptions // Descriptions of wires (datum/wire_description) for use with examining.

/datum/wires/New(atom/holder)
	..()
	src.holder = holder
	if(!istype(holder, holder_type))
		CRASH("Our holder is null/the wrong type!")

	// Generate new wires
	if(random)
		GenerateWires()
		for(var/datum/wire_description/desc in descriptions)
			if(prob(50))
				desc.skill_level++
	// Get the same wires
	else
		// We don't have any wires to copy yet, generate some and then copy it.
		if(!same_wires[holder_type])
			GenerateWires()
			same_wires[holder_type] = src.wires.Copy()
		else
			var/list/wires = same_wires[holder_type]
			src.wires = wires // Reference the wires list.

/datum/wires/Destroy()
	tgui_wire_orders = null
	holder = null
	return ..()

/datum/wires/proc/get_mechanics_info()
	return

/datum/wires/proc/get_interactions_info()
	RETURN_TYPE(/list)
	. = list()
	.["Multitool"] = "<p>While the wire panel is accessible, allows pulsing wires by clicking the Pulse button in the panel UI.</p>"
	.["Signaller"] = "<p>While the wire panel is accessible, can be attached to a wire by clicking the Attach Signaller button in the panel UI. An attached signaller will pulse the wire whenever it receives a signal.</p>"
	.["Wirecutters"] = "<p>While the wire panel is accessible, allows cutting and mending wires by clicking the Cut and Mend buttons in the panel UI.</p>"

/datum/wires/proc/GenerateWires()
	var/list/colours_to_pick = wireColours.Copy() // Get a copy, not a reference.
	var/list/indexes_to_pick = list()
	//Generate our indexes
	for(var/i = 1; i < MAX_FLAG && i < SHIFTL(1, wire_count); i += i)
		indexes_to_pick += i
	LIST_RESIZE(colours_to_pick, wire_count) // Downsize it to our specifications.

	while(length(colours_to_pick) && length(indexes_to_pick))
		// Pick and remove a colour
		var/colour = pick_n_take(colours_to_pick)

		// Pick and remove an index
		var/index = pick_n_take(indexes_to_pick)

		src.wires[colour] = index
		//wires = shuffle(wires)

/datum/wires/proc/Interact(mob/living/user)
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

/datum/wires/proc/GetInteractWindow(mob/user)
	if(tgui_collecting_status)
		return "<!-- wires -->"
	var/html = list()
	html += "<div class='block'>"
	html += "<h3>Exposed Wires</h3>"
	html += "<table[table_options]>"

	var/list/wires_used = list()
	for(var/colour in wires)
		wires_used += prob(user.skill_fail_chance(SKILL_ELECTRICAL, 20, SKILL_TRAINED)) ? pick(wires) : colour
	if(!user.skill_check(SKILL_ELECTRICAL, SKILL_BASIC))
		wires_used = shuffle(wires_used)

	var/show_labels = FALSE
	if (user.skill_check(SKILL_ELECTRICAL, SKILL_MASTER))
		show_labels = TRUE

	for(var/colour in wires_used)
		html += "<tr>"
		html += "<td[row_options1]>[SPAN_COLOR(colour, "&#9724;")][capitalize(colour)]</td>"
		html += "<td[row_options2]>"
		html += "<a href='byond://?src=\ref[src];action=1;cut=[colour]'>[IsColourCut(colour) ? "Mend" :  "Cut"]</A>"
		html += " <a href='byond://?src=\ref[src];action=1;pulse=[colour]'>Pulse</A>"
		html += " <a href='byond://?src=\ref[src];action=1;attach=[colour]'>[IsAttached(colour) ? "Detach" : "Attach"] Signaller</A>"
		var/label = "Examine"
		if (show_labels)
			var/datum/wire_description/wire_description = get_description(GetIndex(colour))
			if (wire_description && wire_description.skill_level <= SKILL_MASTER)
				label = "[label] ([wire_description.label])"
			else
				label = "[label] (???)"
		html += " <a href='byond://?src=\ref[src];action=1;examine=[colour]'>[label]</A></td></tr>"
	html += "</table>"
	html += "</div>"

	if (random)
		html += "<i>\The [holder] appears to have tamper-resistant electronics installed.</i><br><br>" //maybe this could be more generic?

	return JOINTEXT(html)

/datum/wires/Topic(href, href_list)
	..()
	if(in_range(holder, usr) && isliving(usr))

		var/mob/living/L = usr
		if(CanUse(L) && href_list["action"])

			var/obj/item/I = L.get_active_hand()

			var/obj/item/offhand_item
			if(ishuman(usr))
				var/mob/living/carbon/human/H = usr
				offhand_item = H.wearing_rig && H.wearing_rig.selected_module

			holder.add_hiddenprint(L)
			if(href_list["cut"]) // Toggles the cut/mend status
				if(isWirecutter(I) || isWirecutter(offhand_item))
					var/colour = href_list["cut"]
					var/message = ""
					if (CutWireColour(colour))
						message = SPAN_NOTICE("You mend the [colour] wire.")
					else
						message = SPAN_NOTICE("You cut the [colour] wire.")

					if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 20, SKILL_TRAINED)))
						RandomCut()
						message = SPAN_DANGER("You accidentally nick another wire in addition to the [colour] wire!")
					else if(!L.skill_check(SKILL_ELECTRICAL, SKILL_BASIC))
						RandomCutAll(10)
						message = SPAN_DANGER("You think you might have nicked some of the other wires in addition to the [colour] wire!")
					to_chat(usr, message)
					playsound(usr.loc, "sound/items/Wirecutter.ogg", 20)
				else
					to_chat(L, SPAN_CLASS("error", "You need wirecutters!"))
			else if(href_list["pulse"])
				if(isMultitool(I) || isMultitool(offhand_item))
					var/colour = href_list["pulse"]
					if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 30, SKILL_TRAINED)))
						RandomPulse()
						to_chat(L, SPAN_DANGER("You accidentally pulse another wire instead of the [colour] wire!"))
						if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 60, SKILL_BASIC)))
							RandomPulse() //or two
					else
						PulseColour(colour)
						to_chat(usr, SPAN_NOTICE("You pulse the [colour] wire."))
					playsound(usr.loc, "sound/effects/pop.ogg", 20)
					if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 50, SKILL_BASIC)))
						wires = shuffle(wires) //Leaves them in a different order for anyone else.
						to_chat(L, SPAN_DANGER("You get the wires all tangled up!"))
				else
					to_chat(L, SPAN_CLASS("error", "You need a multitool!"))
			else if(href_list["attach"])
				var/colour = href_list["attach"]
				var/failed = 0
				if(prob(L.skill_fail_chance(SKILL_ELECTRICAL, 80, SKILL_EXPERIENCED)))
					colour = pick(wires)
					to_chat(L, SPAN_DANGER("Are you sure you got the right wire?"))
					failed = 1
				// Detach
				if(IsAttached(colour))
					var/obj/item/O = Detach(colour)
					if(O)
						L.put_in_hands(O)
						to_chat(usr, SPAN_NOTICE("You detach the signaller from the [colour] wire."))

				// Attach
				else
					if(istype(I, /obj/item/device/assembly/signaler))
						if(L.unEquip(I))
							Attach(colour, I)
							if(!failed)
								to_chat(usr, SPAN_NOTICE("You attach the signaller to the [colour] wire."))
					else
						to_chat(L, SPAN_CLASS("error", "You need a remote signaller!"))
			else if(href_list["examine"])
				var/colour = href_list["examine"]
				to_chat(usr, ExamineWire(GetIndex(colour), usr))

		// Update Window
			Interact(usr)

	if(href_list["close"])
		close_browser(usr, "window=wires")
		usr.unset_machine(holder)

//
// Overridable Procs
//

/// Called when wires cut/mended.
/datum/wires/proc/UpdateCut(index, mended)
	return

/// Called when wire pulsed. Add code here.
/datum/wires/proc/UpdatePulsed(index)
	return

/// Intended to be called when a pulsed wire 'resets'. You'll have to call this yourself in an `addtimer()` call in `UpdatePulsed()`.
/datum/wires/proc/ResetPulsed(index)
	return

/datum/wires/proc/ExamineWire(index, mob/user)
	. = "You aren't sure what this wire does."

	var/datum/wire_description/wd = get_description(index)
	if(!wd)
		return
	if(wd.skill_level && !user.skill_check(SKILL_ELECTRICAL, wd.skill_level))
		return
	return wd.description

/datum/wires/proc/CanUse(mob/living/L)
	return 1

// Example of use:
/*

var/global/const/BOLTED= 1
var/global/const/SHOCKED = 2
var/global/const/SAFETY = 4
var/global/const/POWER = 8

/datum/wires/door/UpdateCut(index, mended)
	var/obj/machinery/door/airlock/A = holder
	switch(index)
		if(BOLTED)
		if(!mended)
			A.bolt()
	if(SHOCKED)
		A.shock()
	if(SAFETY )
		A.safety()

*/


//
// Helper Procs
//

/datum/wires/proc/get_description(index)
	for(var/datum/wire_description/desc in descriptions)
		if(desc.index == index)
			return desc

/datum/wires/proc/PulseColour(colour)
	PulseIndex(GetIndex(colour))

/datum/wires/proc/PulseIndex(index)
	if(IsIndexCut(index))
		return
	UpdatePulsed(index)

/datum/wires/proc/GetIndex(colour)
	if(wires[colour])
		var/index = wires[colour]
		return index
	else
		CRASH("[colour] is not a key in wires.")


/datum/wires/proc/RandomPulse()
	var/index = rand(1, length(wires))
	PulseColour(wires[index])

//
// Is Index/Colour Cut procs
//

/datum/wires/proc/IsColourCut(colour)
	var/index = GetIndex(colour)
	return IsIndexCut(index)

/datum/wires/proc/IsIndexCut(index)
	return (index & wires_status)

//
// Signaller Procs
//

/datum/wires/proc/IsAttached(colour)
	if(signallers[colour])
		return 1
	return 0

/datum/wires/proc/GetAttached(colour)
	if(signallers[colour])
		return signallers[colour]
	return null

/datum/wires/proc/Attach(colour, obj/item/device/assembly/signaler/S)
	if(colour && S)
		if(!IsAttached(colour))
			signallers[colour] = S
			S.forceMove(holder)
			S.connected = src
			return S

/datum/wires/proc/Detach(colour)
	if(colour)
		var/obj/item/device/assembly/signaler/S = GetAttached(colour)
		if(S)
			signallers -= colour
			S.connected = null
			S.dropInto(holder.loc)
			return S


/datum/wires/proc/Pulse(obj/item/device/assembly/signaler/S)

	for(var/colour in signallers)
		if(S == signallers[colour])
			PulseColour(colour)
			break

//
// Cut Wire Colour/Index procs
//

/datum/wires/proc/CutWireColour(colour)
	var/index = GetIndex(colour)
	return CutWireIndex(index)

/datum/wires/proc/CutWireIndex(index)
	if(IsIndexCut(index))
		wires_status &= ~index
		UpdateCut(index, 1)
		return 1
	else
		wires_status |= index
		UpdateCut(index, 0)
		return 0

/datum/wires/proc/RandomCut()
	var/r = rand(1, length(wires))
	CutWireColour(wires[r])

/datum/wires/proc/RandomCutAll(probability = 10)
	for(var/i = 1; i < MAX_FLAG && i < SHIFTL(1, wire_count); i += i)
		if(prob(probability))
			CutWireIndex(i)

/datum/wires/proc/CutAll()
	for(var/i = 1; i < MAX_FLAG && i < SHIFTL(1, wire_count); i += i)
		CutWireIndex(i)

/datum/wires/proc/IsAllCut()
	if(wires_status == SHIFTL(1, wire_count) - 1)
		return 1
	return 0

/datum/wires/proc/MendAll()
	for(var/i = 1; i < MAX_FLAG && i < SHIFTL(1, wire_count); i += i)
		if(IsIndexCut(i))
			CutWireIndex(i)

//
//Shuffle and Mend
//

/datum/wires/proc/Shuffle()
	wires_status = 0
	GenerateWires()


/// Update the wire at wire_flag according to cut, flipping if null.
/datum/wires/proc/UpdateWire(wire_flag, cut)
	var/state = HAS_FLAGS(wires_status, wire_flag)
	if (isnull(cut))
		FLIP_FLAGS(wires_status, wire_flag)
	else if (cut)
		SET_FLAGS(wires_status, wire_flag)
	else
		CLEAR_FLAGS(wires_status, wire_flag)
	if (HAS_FLAGS(wires_status, wire_flag) != state)
		UpdateCut(wire_flag, !state)

/datum/wires
	var/tgui_collecting_status = FALSE
	var/list/tgui_wire_orders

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

/datum/wires/proc/get_tgui_rig_module(mob/living/user)
	if(!ishuman(user))
		return null
	var/mob/living/carbon/human/H = user
	return H.wearing_rig?.selected_module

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
	var/obj/item/offhand_item = get_tgui_rig_module(L)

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
					var/obj/item/cur_offhand = get_tgui_rig_module(L)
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
				var/obj/item/cur_offhand_check = get_tgui_rig_module(L)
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
					var/obj/item/cur_offhand = get_tgui_rig_module(L)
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
