/obj/machinery/tele_pad
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	machine_name = "teleporter pad"
	machine_desc = "Scans whatever enters it and wraps it in a temporary shield, so it survives the trip through bluespace. Requires a teleporter projector and a control console."

/obj/machinery/tele_pad/set_broken(new_state, cause)
	. = ..()
	computer?.check_equipment()

/obj/machinery/tele_pad/power_change()
	. = ..()
	computer?.check_equipment()

/obj/machinery/tele_projector
	construct_state = /singleton/machine_construction/default/panel_closed
	uncreated_component_parts = null
	machine_name = "teleporter projector"
	machine_desc = "Opens and holds a short bluespace channel to the target set on the control console. Requires a teleporter pad to send anything through it."

/obj/machinery/tele_projector/set_broken(new_state, cause)
	. = ..()
	computer?.check_equipment()

/obj/machinery/tele_projector/power_change()
	. = ..()
	computer?.check_equipment()

/obj/machinery/computer/teleporter/proc/equipment_operable()
	return projector?.operable() && pad?.operable()

/obj/machinery/computer/teleporter/proc/check_equipment()
	if (!active || equipment_operable())
		return
	audible_message(SPAN_WARNING("\The [src] buzzes, \"Projector or pad malfunction.\""))
	set_active(FALSE)

/obj/machinery/computer/teleporter/set_active(_active, notify)
	if (_active && !equipment_operable())
		audible_message(SPAN_WARNING("\The [src] buzzes, \"Projector or pad malfunction.\""))
		return
	return ..()

// до 5 клеток овермапы 0, дальше растёт до 100% на 15
/obj/machinery/computer/teleporter/proc/get_interlude_chance()
	if (!target || !GLOB.using_map.use_overmap || !GLOB.using_map.use_bluespace_interlude)
		return 0
	var/obj/overmap/overmap_target = map_sectors["[get_z(target)]"]
	var/obj/overmap/overmap_source = map_sectors["[get_z(src)]"]
	if (!overmap_target || !overmap_source)
		return 0
	var/distance = get_dist(overmap_target, overmap_source)
	if (distance <= GLOB.minimum_safe_teleport_distance)
		return 0
	return min(100, round(distance / GLOB.maximum_safe_teleport_distance * 100))

/obj/machinery/computer/teleporter/emag_act(remaining_charges, mob/user)
	if (emagged)
		return NO_EMAG_ACT
	emagged = TRUE
	to_chat(user, SPAN_WARNING("You short out the bluespace safety interlock of \the [src]."))
	return 1

/obj/machinery/computer/teleporter/get_antag_interactions_info()
	. = ..()
	.[CODEX_INTERACTION_EMAG] += "<p>Disables the bluespace safety interlock. Anyone or anything carrying a bag of holding will no longer be repelled, but sent through: badly hurt and scattered near the target. Works on the pad as well.</p>"

/singleton/teleport/proc/carries_forbidden(atom/movable/target)
	for (var/type in teleport_blacklist)
		if (istype(target, type) || length(target.search_contents_for(type)))
			return TRUE
	return FALSE

/singleton/teleport/proc/get_bluespace_bags(atom/movable/AM)
	. = list()
	for (var/type in list(/obj/item/storage/backpack/holding, /obj/item/storage/bag/trash/bluespace))
		if (istype(AM, type))
			. += AM
		. += AM.search_contents_for(type)
	var/obj/O = AM
	if (istype(O) && O.buckled_mob)
		. += get_bluespace_bags(O.buckled_mob)

/singleton/teleport/proc/burst_effects(turf/T)
	playsound(T, 'sound/magic/repulse.ogg', 100, TRUE)
	playsound(T, 'sound/effects/phasein.ogg', 50, TRUE)
	sparks(5, 0, T)
	for (var/turf/near in range(1, T))
		new /obj/temporary(near, 1 SECOND, 'icons/effects/effects.dmi', "shieldsparkles")
	for (var/mob/M in range(5, T))
		shake_camera(M, 5, 1)

/// снимает сумки и вытряхивает их на T, возвращает всё, что выпало
/singleton/teleport/proc/spill_bags(list/bags, turf/T)
	. = list()
	for (var/obj/item/storage/bag as anything in bags)
		if (QDELETED(bag))
			continue
		var/list/holders = list()
		for (var/atom/movable/holder = bag.loc, istype(holder), holder = holder.loc)
			holders += holder
		if (ismob(bag.loc))
			var/mob/wearer = bag.loc
			wearer.drop_from_inventory(bag, T)
		else if (istype(bag.loc, /obj/item/storage))
			var/obj/item/storage/outer = bag.loc
			outer.remove_from_storage(bag, T)
		else if (bag.loc != T)
			bag.forceMove(T)
		for (var/atom/movable/holder as anything in holders)
			if (istype(holder, /obj/structure/closet))
				var/obj/structure/closet/closet = holder
				. |= closet.contents
				closet.break_open()
			else if (istype(holder, /obj/structure/bigDelivery))
				. |= holder.contents
				qdel(holder)
		bag.close_all()
		for (var/obj/item/I in bag)
			bag.remove_from_storage(I, T, TRUE)
			. |= I
		bag.finish_bulk_removal()
		. |= bag

/singleton/teleport/proc/scatter(list/things, turf/T)
	var/list/around = circlerangeturfs(T, 5) - T
	for (var/atom/movable/thing as anything in things)
		if (QDELETED(thing) || thing.anchored || get_turf(thing) != T)
			continue
		if (thing.loc != T)
			thing.forceMove(T)
		thing.throw_at(pick(around), rand(3, 5), 2)

/// срывает сумки с носителя, вытряхивает их и всё раскидывает, салют!
/singleton/teleport/proc/bluespace_burst(list/movers, list/bags, push_dir, dangerous = FALSE)
	var/atom/movable/carrier = movers[1]
	var/turf/T = get_turf(carrier)
	if (QDELETED(carrier) || !T)
		return
	push_dir = push_dir || pick(GLOB.alldirs)
	burst_effects(T)

	var/list/victims = list()
	for (var/atom/movable/mover as anything in movers)
		if (isliving(mover))
			victims |= mover
		for (var/mob/living/L in mover.GetAllContents())
			victims |= L

	var/list/flung = spill_bags(bags, T)

	for (var/mob/living/L as anything in victims)
		if (QDELETED(L))
			continue
		if (L.buckled)
			L.buckled.unbuckle_mob()
		L.Weaken(3)
		if (dangerous)
			to_chat(L, SPAN_DANGER("The bluespace pocket collapses around you, searing and wrenching your whole body!"))
			L.take_overall_damage(30, 50)
			L.set_confused(10)
	if (dangerous && isobj(carrier) && !(carrier in bags))
		carrier.damage_health(carrier.get_max_health() / 2, DAMAGE_BURN)

	var/turf/push_target = get_ranged_target_turf(T, push_dir, 6)
	for (var/atom/movable/mover as anything in movers)
		if (!QDELETED(mover) && !mover.anchored)
			mover.throw_at(push_target, 6, 3)
	scatter(flung - movers, T)

/obj/machinery/tele_pad/emag_act(remaining_charges, mob/user, emag_source)
	return computer ? computer.emag_act(remaining_charges, user, emag_source) : NO_EMAG_ACT

/obj/machinery/tele_pad/try_teleport(atom/movable/teleportee)
	if (!computer?.active)
		return FALSE
	var/singleton/teleport/rules = GET_SINGLETON(/singleton/teleport)
	var/list/bags = rules.get_bluespace_bags(teleportee)
	if (length(bags))
		return handle_bluespace_bags(teleportee, bags)
	// корабль мог улететь, а консоль сбрасывает шанс при выключении
	var/chance = computer.get_interlude_chance()
	interlude_chance = interference ? max(interlude_chance, chance) : chance
	return ..()

/obj/machinery/tele_pad/proc/handle_bluespace_bags(atom/movable/AM, list/bags)
	var/turf/destination = get_turf(computer.target)
	if (!destination)
		return FALSE
	var/singleton/teleport/sparks/tele = GET_SINGLETON(/singleton/teleport/sparks)
	var/list/movers = list(AM)
	var/obj/O = AM
	if (istype(O) && O.buckled_mob)
		movers += O.buckled_mob
	if (!computer.emagged)
		visible_message(
			SPAN_DANGER("Space around \the [AM] buckles, and \the [src] violently hurls \the [AM] away!"),
			SPAN_DANGER("You hear a deep, booming thud!")
		)
		computer.audible_message(SPAN_WARNING("\The [computer] buzzes, \"Unstable bluespace pocket detected. Safety interlock engaged, teleporter shut down.\""))
		computer.set_active(FALSE)
		addtimer(new Callback(tele, TYPE_PROC_REF(/singleton/teleport, bluespace_burst), movers, bags, get_dir(src, AM)), 1)
		return TRUE

	for (var/atom/movable/mover as anything in movers)
		if (length(mover.search_contents_for(/obj/item/disk/nuclear)))
			AM.visible_message(SPAN_WARNING("\The [AM] bounces off the teleporter!"))
			return TRUE
	use_power_oneoff(15 KILOWATTS)
	if (istype(computer.target, /obj/machinery/tele_beacon))
		var/obj/machinery/tele_beacon/beacon = computer.target
		beacon.use_power_oneoff(5 KILOWATTS)
	var/list/landing = list()
	for (var/turf/T in circlerangeturfs(destination, 5))
		if (!T.density && not_turf_contains_dense_objects(T))
			landing += T
	if (length(landing))
		destination = pick(landing)
	visible_message(SPAN_DANGER("\The [src] shrieks as \the [AM] is torn through it!"))
	for (var/atom/movable/mover as anything in movers)
		tele.teleport_target(mover, destination, 0)
	computer.set_timer()
	addtimer(new Callback(tele, TYPE_PROC_REF(/singleton/teleport, bluespace_burst), movers, bags, pick(GLOB.alldirs), TRUE), 1)
	return TRUE

/obj/item/stock_parts/circuitboard/tele_pad
	name = "circuit board (teleporter pad)"
	board_type = "machine"
	origin_tech = list(TECH_DATA = 4, TECH_BLUESPACE = 4)
	build_path = /obj/machinery/tele_pad
	req_components = list(
		/obj/item/bluespace_crystal = 1,
		/obj/item/stock_parts/subspace/crystal = 1,
		/obj/item/stock_parts/scanning_module = 1,
		/obj/item/stock_parts/micro_laser = 1,
		/obj/item/stock_parts/capacitor = 1
	)

/obj/item/stock_parts/circuitboard/tele_projector
	name = "circuit board (telepad projector)"
	board_type = "machine"
	origin_tech = list(TECH_DATA = 4, TECH_BLUESPACE = 4)
	build_path = /obj/machinery/tele_projector
	req_components = list(
		/obj/item/bluespace_crystal = 2,
		/obj/item/stock_parts/subspace/transmitter = 1,
		/obj/item/stock_parts/capacitor/super = 2
	)

/datum/design/circuit/tele_pad
	name = "telepad machine"
	id = "teleporter_pad"
	req_tech = list(TECH_DATA = 4, TECH_BLUESPACE = 4)
	build_path = /obj/item/stock_parts/circuitboard/tele_pad
	sort_string = "MAAAA"

/datum/design/circuit/tele_projector
	name = "telepad projector machine"
	id = "teleprojector"
	req_tech = list(TECH_DATA = 4, TECH_BLUESPACE = 4)
	build_path = /obj/item/stock_parts/circuitboard/tele_projector
	sort_string = "MAAAA"

/obj/item/stock_parts/circuitboard/telepad
	name = "circuit board (telepad)"
	board_type = "machine"
	origin_tech = list(TECH_DATA = 4, TECH_ENGINEERING = 3, TECH_MATERIAL = 3, TECH_BLUESPACE = 4)
	build_path = /obj/machinery/telepad
	req_components = list(
		/obj/item/bluespace_crystal = 2,
		/obj/item/stock_parts/capacitor = 1
	)
	additional_spawn_components = list(
		/obj/item/stock_parts/console_screen = 1,
		/obj/item/stock_parts/keyboard = 1,
		/obj/item/stock_parts/power/apc/buildable = 1
	)

/obj/item/stock_parts/circuitboard/telesci_console
	name = "circuit board (telescience console)"
	build_path = /obj/machinery/computer/telescience
	origin_tech = list(TECH_DATA = 3, TECH_BLUESPACE = 2)

/datum/design/circuit/telepad
	name = "telepad"
	id = "telepad"
	req_tech = list(TECH_DATA = 4, TECH_ENGINEERING = 3, TECH_MATERIAL = 3, TECH_BLUESPACE = 4)
	build_path = /obj/item/stock_parts/circuitboard/telepad
	sort_string = "HAAAF"

/datum/design/circuit/telesci_console
	name = "telepad control console"
	id = "telesci_console"
	req_tech = list(TECH_DATA = 3, TECH_BLUESPACE = 2)
	build_path = /obj/item/stock_parts/circuitboard/telesci_console
	sort_string = "HAAAD"

/datum/design/item/telesci/artificial/bluespace
	name = "artificial bluespace crystal"
	id = "artificial_bluespace_crystal"
	category = list("Misc")
	req_tech = list(TECH_DATA = 4, TECH_BLUESPACE = 4)
	materials = list(MATERIAL_GOLD = 1500, MATERIAL_DIAMOND = 1500, MATERIAL_PHORON = 1500)
	build_path = /obj/item/bluespace_crystal/artificial
	sort_string = "BOABS"
