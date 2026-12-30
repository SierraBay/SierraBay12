GLOBAL_LIST_EMPTY(mob_spawners)

/datum/build_mode/mob_mode
	name = "Mob Spawning"
	icon_state = "buildmode11"
	var/area/current_area
	var/turf/current_turf
	var/turf/center
	var/list/copied_spawner = list()
	var/color_pool/colors
	var/help_text = {"\
	***** Build Mode: Mob Spawner ******
	Left Click         - Create/Edit Spawner
	Left Click + Ctrl  - Copy Spawner
	Right Click        - Delete Spawner
	Right Click + Ctrl - Paste Spawner

	Definitions:
	Interval: The interval mobs will spawn on (in seconds)
	Variation: Adds a random number of seconds to the interval for each mob spawn, in the range of 0 - Variation.
	Left to spawn: How many mobs will be spawned by the spawner. (set to 0 to spawn mobs indefinitely).
	Radius: The radius in which mobs can spawn from around the designated center, (set to -1 to spawn anywhere in area).
	Faction: The faction the mob will have. 'X' will reset the faction to default.
	Mobs: List of mobs the spawner will randomly choose from when spawning a mob.
	Messages: List of visible messages that will be displayed to players who see a mob spawned.
	************************************\
	"}

/datum/build_mode/mob_mode/Destroy()
	Unselected()
	. = ..()

/datum/build_mode/mob_mode/Selected()
	if (!overlay)
		CreateOverlay("whiteOverlay")
	colors = new
	overlay.Show()

/datum/build_mode/mob_mode/Unselected()
	if (overlay)
		overlay.Hide()
	QDEL_NULL(colors)

/datum/build_mode/mob_mode/UpdateOverlay(atom/movable/M, turf/T)
	if (!overlay?.shown)
		return
	var/spawner = GLOB.mob_spawners[T]
	if (spawner)
		M.color = colors.get(spawner)
	M.alpha = spawner ? 255 : 0

/datum/build_mode/mob_mode/Help()
	to_chat(user, SPAN_NOTICE(help_text))

/datum/build_mode/mob_mode/ui_interact(mob/user, ui_key = "mob_spawner", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = GLOB.default_state)
// [SIERRA-EDIT] - Forward NanoUI entrypoint to TGUI
	tgui_interact(user)
// [/SIERRA-EDIT]

// [SIERRA-ADD] - TGUI backend for Buildmode Mob Spawner
/datum/build_mode/mob_mode/var/mob_search_query = ""
/datum/build_mode/mob_mode/var/list/mob_search_results = list()
/datum/build_mode/mob_mode/var/static/list/valid_span_classes = list(
	"italic",
	"bold",
	"notice",
	"warn",
	"danger",
	"occult",
	"mfauna",
	"subtle",
	"info",
	"none",
)

/datum/build_mode/mob_mode/tgui_state(mob/user)
	return GLOB.tgui_admin_state

/datum/build_mode/mob_mode/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !isadmin(user) || !check_rights(R_BUILDMODE, FALSE, user))
		return STATUS_CLOSE
	if(!current_turf || !GLOB.mob_spawners[current_turf])
		return STATUS_CLOSE
	return ..()

/datum/build_mode/mob_mode/tgui_interact(mob/user, datum/tgui/ui)
	if(!current_turf || !current_area)
		to_chat(user, SPAN_WARNING("Could not get an area and/or turf from the selected atom!"))
		return

	var/datum/mob_spawner/spawner = GLOB.mob_spawners[current_turf]
	if(!spawner)
		SStgui.close_uis(src)
		return

	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "MobModeEditor", name)
		ui.open()

/datum/build_mode/mob_mode/tgui_static_data(mob/user)
	return list(
		"span_classes" = valid_span_classes.Copy(),
	)

/datum/build_mode/mob_mode/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/datum/mob_spawner/spawner = current_turf ? GLOB.mob_spawners[current_turf] : null
	if(!spawner)
		return list()

	var/list/mob_paths = list()
	for(var/mob_type in spawner.mobs)
		mob_paths += "[mob_type]"

	return list(
		"area_name" = current_area ? current_area.name : "Unknown",
		"mobs" = mob_paths,
		"messages" = spawner.messages.Copy(),
		"message_class" = spawner.message_class,
		"interval" = spawner.interval / 10,
		"variation" = spawner.variation / 10,
		"radius" = spawner.radius,
		"atmos_immune" = !!spawner.atmos_immune,
		"faction" = spawner.faction ? spawner.faction : "",
		"spawn_count" = spawner.spawn_count,
		"paused" = !!spawner.paused,
		"search_query" = mob_search_query,
		"search_results" = mob_search_results.Copy(),
	)

/datum/build_mode/mob_mode/proc/parse_finite_num(raw_value)
	var/num_val = isnum(raw_value) ? raw_value : (istext(raw_value) ? text2num(raw_value) : null)
	if(!isnum(num_val) || isnan(num_val) || isinf(num_val))
		return null
	return num_val

/datum/build_mode/mob_mode/proc/run_mob_search(query)
	var/list/matches = list()
	var/static/list/all_simple_animals
	if(!all_simple_animals)
		all_simple_animals = typesof(/mob/living/simple_animal)

	var/max_results = 50
	for(var/mob_type in all_simple_animals)
		var/path_text = "[mob_type]"
		if(!length(query) || findtext(path_text, query))
			matches += path_text
			if(length(matches) >= max_results)
				break
	mob_search_query = query
	mob_search_results = matches

/datum/build_mode/mob_mode/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/datum/mob_spawner/spawner = current_turf ? GLOB.mob_spawners[current_turf] : null
	if(!spawner)
		SStgui.close_uis(src)
		return FALSE

	switch(action)
		if("search_mobs")
			var/query = params["query"]
			if(!istext(query))
				return FALSE
			query = trimtext(copytext_char(query, 1, 128))
			run_mob_search(query)
			return TRUE

		if("add_mob")
			var/raw_path = params["mob"]
			if(!istext(raw_path))
				return FALSE
			var/mob_type = text2path(raw_path)
			if(!ispath(mob_type, /mob/living/simple_animal))
				return FALSE
			spawner.mobs |= mob_type
			return TRUE

		if("remove_mob")
			var/raw_path = params["mob"]
			if(!istext(raw_path))
				return FALSE
			var/mob_type = text2path(raw_path)
			if(!ispath(mob_type, /mob/living/simple_animal) || !(mob_type in spawner.mobs))
				return FALSE
			spawner.mobs -= mob_type
			return TRUE

		if("set_spawn_count")
			var/count = parse_finite_num(params["count"])
			if(isnull(count))
				return FALSE
			spawner.spawn_count = clamp(round(count), 0, 10000)
			return TRUE

		if("set_spawn_interval")
			var/interval_sec = parse_finite_num(params["interval"])
			if(isnull(interval_sec))
				return FALSE
			interval_sec = clamp(interval_sec, 0, 36000)
			spawner.interval = interval_sec SECONDS
			spawner.next_spawn_time = 0
			return TRUE

		if("set_spawn_time_variation")
			var/variation_sec = parse_finite_num(params["variation"])
			if(isnull(variation_sec))
				return FALSE
			variation_sec = clamp(variation_sec, 0, 36000)
			spawner.variation = variation_sec SECONDS
			return TRUE

		if("set_radius")
			var/radius = parse_finite_num(params["radius"])
			if(isnull(radius))
				return FALSE
			spawner.radius = clamp(round(radius), -1, 50)
			return TRUE

		if("atmos_immune")
			spawner.atmos_immune = !spawner.atmos_immune
			return TRUE

		if("set_faction")
			if(params["reset"])
				spawner.faction = null
				return TRUE
			var/faction = params["faction"]
			if(!istext(faction))
				return FALSE
			faction = sanitizeSafe(faction, MAX_NAME_LEN, encode = 0)
			spawner.faction = length(faction) ? faction : null
			return TRUE

		if("add_message")
			var/message = params["message"]
			if(!istext(message))
				return FALSE
			message = sanitizeSafe(message, MAX_MESSAGE_LEN, encode = 0)
			if(!length(message))
				return FALSE
			spawner.messages += message
			return TRUE

		if("remove_message")
			var/idx = parse_finite_num(params["index"])
			if(isnum(idx))
				idx = round(idx)
				if(idx >= 1 && idx <= length(spawner.messages))
					spawner.messages.Cut(idx, idx + 1)
					return TRUE
				return FALSE
			var/message = params["message"]
			if(istext(message) && (message in spawner.messages))
				spawner.messages -= message
				return TRUE
			return FALSE

		if("set_span_class")
			var/span_class = params["span_class"]
			if(!istext(span_class) || !(span_class in valid_span_classes))
				return FALSE
			spawner.message_class = span_class
			return TRUE

		if("pause")
			spawner.paused = !spawner.paused
			if(spawner.paused)
				STOP_PROCESSING(SSprocessing, spawner)
			else
				START_PROCESSING(SSprocessing, spawner)
			return TRUE

		if("delete")
			SStgui.close_uis(src)
			qdel(GLOB.mob_spawners[current_turf])
			return TRUE

	return FALSE
// [/SIERRA-ADD]

// [SIERRA-REMOVE] - Replaced NanoUI CanUseTopic and Topic with TGUI state/status/act
/*
/datum/build_mode/mob_mode/CanUseTopic(mob/user)
	if (!isadmin(user))
		return STATUS_CLOSE
	return ..()

/datum/build_mode/mob_mode/Topic(user, href_list)
	..()
	var/datum/mob_spawner/spawner = GLOB.mob_spawners[current_turf]

	if (!spawner)
		return TOPIC_HANDLED

	if (href_list["pick"])
		var/type = input("Search for a mob", "Mob") as text
		var/list/types = typesof(/mob/living/simple_animal)
		var/list/matches = new()

		for (var/M in types)
			if (findtext("[M]", type))
				matches += M

		if (length(matches))
			var/mob/living/simple_animal/chosen
			chosen = input("Choose a mob", "Mob") as null | anything in matches

			if (chosen && !(chosen in spawner.mobs))
				spawner.mobs |= chosen

		return TOPIC_HANDLED

	if (href_list["remove"])
		var/chosen = input("Choose mob to remove", "Mob") as null | anything in spawner.mobs

		if (chosen)
			spawner.mobs -= chosen

		return TOPIC_HANDLED

	if (href_list["set_spawn_count"])
		var/count = input("Set how many mobs will spawn:", "Mob Spawner") as num | null

		if (!isnull(count))
			spawner.spawn_count = count

		return TOPIC_HANDLED

	if (href_list["set_spawn_interval"])
		var/count = input("Set the interval mobs spawn on (in seconds):", "Mob Spawner") as num | null

		if (!isnull(count))
			spawner.interval = count SECONDS
			spawner.next_spawn_time = 0

		return TOPIC_HANDLED

	if (href_list["set_spawn_time_variation"])
		var/count = input("Set the random max variation of the spawn interval:", "Mob Spawner") as num | null

		if (count)
			spawner.variation = count SECONDS

		return TOPIC_HANDLED

	if (href_list["set_radius"])
		var/radius = input("Set the radius mobs can spawn in:", "Mob Spawner") as num | null

		if (!isnull(radius))
			spawner.radius = radius

		return TOPIC_HANDLED

	if (href_list["atmos_immune"])
		spawner.atmos_immune = !spawner.atmos_immune

		return TOPIC_HANDLED

	if (href_list["set_faction"])

		if (href_list["set_faction"] == "reset")
			spawner.faction = null

			return TOPIC_HANDLED

		var/faction = input("Enter a faction name, leave blank to set it to default", "Mob Spawner") as text | null

		if (faction)
			spawner.faction = faction

		return TOPIC_HANDLED

	if (href_list["add_message"])
		var/message = input("Enter a VISIBLE message to display alongside spawning mobs:", "Mob Spawner") as text | null

		if (message)
			spawner.messages += message

		return TOPIC_HANDLED

	if (href_list["remove_message"])
		var/message = input("Choose a message to remove:", "Mob Spawner") as null | anything in spawner.messages

		if (message)
			spawner.messages -= message

		return TOPIC_HANDLED

	if (href_list["set_span_class"])
		var/list/classes = list(
			"italic",
			"bold",
			"notice",
			"warn",
			"danger",
			"occult",
			"mfauna",
			"subtle",
			"info",
			"none"
		)

		var/class = input("Pick a span-class to be applied to the spawn message:", "Mob Spawner") as null | anything in classes

		if (class)
			spawner.message_class = class

		return TOPIC_HANDLED

	if (href_list["pause"])
		spawner.paused = !spawner.paused

		if (spawner.paused)
			STOP_PROCESSING(SSprocessing, spawner)
		else
			START_PROCESSING(SSprocessing, spawner)

		return TOPIC_HANDLED

	if (href_list["delete"])
		var/datum/nanoui/ui = SSnano.try_update_ui(user, src, "mob_spawner", null)
		if (ui)
			ui.close()

		qdel(GLOB.mob_spawners[current_turf])

		return TOPIC_HANDLED
*/
// [/SIERRA-REMOVE]

/datum/build_mode/mob_mode/OnClick(atom/object, list/pa)
	current_area = get_area(object)
	current_turf = get_turf(object)

	if(!current_area)
		to_chat(user, SPAN_WARNING("Selected atom is not in an area, a spawner cannot be put here!"))
		return

	if(!current_turf)
		to_chat(user, SPAN_WARNING("That atom does not have a turf!"))
		return

	var/datum/mob_spawner/spawner = GLOB.mob_spawners[current_turf]

	if (!spawner)
		spawner = new /datum/mob_spawner
		spawner.area = current_area
		GLOB.mob_spawners[current_turf] = spawner

		spawner.center = current_turf
		to_chat(user, "Spawner created in [current_area].")

	if (pa[MOUSE_CTRL])
		if (pa[MOUSE_1])
			copied_spawner = spawner.copy()
			to_chat(user, "Spawner from area [current_area] copied.")

		else if (pa[MOUSE_2])
			if (length(copied_spawner) == 0)
				to_chat(user, SPAN_WARNING("No spawner copied, cannot paste settings!"))
				return

			spawner.paste(copied_spawner)
// [SIERRA-ADD] - Sync open TGUI window after pasting spawner settings
			SStgui.update_uis(src)
// [/SIERRA-ADD]
			to_chat(user, "Spawner pasted in area [current_area].")

	else if (pa[MOUSE_1])
// [SIERRA-EDIT] - Open TGUI MobModeEditor instead of NanoUI
		tgui_interact(user)
// [/SIERRA-EDIT]

	else if (pa[MOUSE_2])
		if (spawner)
// [SIERRA-ADD] - Close open TGUI window when deleting the active spawner
			SStgui.close_uis(src)
// [/SIERRA-ADD]
			QDEL_NULL(spawner)
			to_chat(user, "Deleted spawner in [current_area].")
