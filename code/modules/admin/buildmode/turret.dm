/datum/build_mode/turret
	name = "Turret Editor"
	icon_state = "buildmode15"
	var/list/settings = list()
	var/help_text = {"\
	***** Build Mode: Turret ******
	Left Click             - Spawn a turret or update an existing turret.
	Right Click            - Delete a turret
	Right Click build icon - Configure turret settings.
	************************************\
	"}

/datum/build_mode/turret/New(host)
	. = ..()
	settings["health"] = 100
	settings["repair"] = 0
	settings["weapon"] = /obj/item/gun/energy/gun
	settings["check_weapons"] = 0
	settings["check_access"] = 0
	settings["check_synth"] = 0
	settings["lethal"] = 0
	settings["access_list"] = list()

/datum/build_mode/turret/Help()
	to_chat(user, SPAN_NOTICE(help_text))

/datum/build_mode/turret/Configurate()
// [SIERRA-EDIT] - Open TGUI TurretEditor instead of NanoUI
	tgui_interact(user)
// [/SIERRA-EDIT]

/datum/build_mode/turret/ui_interact(mob/user, ui_key = "turret_editor", datum/nanoui/ui = null, force_open = 1, master_ui = null, datum/topic_state/state = GLOB.default_state)
// [SIERRA-EDIT] - Forward NanoUI entrypoint to TGUI
	tgui_interact(user)
// [/SIERRA-EDIT]

// [SIERRA-ADD] - TGUI backend for Buildmode Turret Editor
/datum/build_mode/turret/tgui_state(mob/user)
	return GLOB.tgui_admin_state

/datum/build_mode/turret/tgui_status(mob/user, datum/tgui_state/state)
	if(!user?.client || !isadmin(user) || !check_rights(R_BUILDMODE, FALSE, user))
		return STATUS_CLOSE
	return ..()

/datum/build_mode/turret/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "TurretEditor", name)
		ui.open()

/datum/build_mode/turret/tgui_static_data(mob/user)
	var/list/weapons = list()
	for(var/obj/item/gun/energy/W as anything in subtypesof(/obj/item/gun/energy))
		var/weapon_name = initial(W.name)
		weapons += list(list(
			"path" = "[W]",
			"name" = weapon_name ? weapon_name : "[W]",
		))

	var/list/region_buckets = list()
	for(var/datum/access/A as anything in get_all_access_datums())
		var/reg_key = "[A.region]"
		if(!region_buckets[reg_key])
			region_buckets[reg_key] = list(
				"name" = get_region_accesses_name(A.region) || "Other",
				"regid" = A.region,
				"accesses" = list(),
			)
		var/list/entries = region_buckets[reg_key]["accesses"]
		entries += list(list(
			"ref" = A.id,
			"desc" = A.desc ? A.desc : "[A.id]",
		))

	var/list/regions = list()
	for(var/reg_key in region_buckets)
		regions += list(region_buckets[reg_key])

	return list(
		"weapons" = weapons,
		"regions" = regions,
	)

/datum/build_mode/turret/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/selected_ids = list()
	var/list/access_entries = list()
	for(var/datum/access/A in settings["access_list"])
		selected_ids += A.id
		access_entries += list(list(
			"id" = A.id,
			"desc" = A.desc ? A.desc : "[A.id]",
		))

	return list(
		"health" = settings["health"],
		"repair" = !!settings["repair"],
		"weapon" = "[settings["weapon"]]",
		"check_weapons" = !!settings["check_weapons"],
		"check_access" = !!settings["check_access"],
		"check_synth" = !!settings["check_synth"],
		"lethal" = !!settings["lethal"],
		"selected_access" = selected_ids,
		"access_list" = access_entries,
	)

/datum/build_mode/turret/proc/parse_finite_num(raw_value)
	var/num_val = isnum(raw_value) ? raw_value : (istext(raw_value) ? text2num(raw_value) : null)
	if(!isnum(num_val) || isnan(num_val) || isinf(num_val))
		return null
	return num_val

/datum/build_mode/turret/proc/lookup_access_datum(raw_id)
	var/access_id = parse_finite_num(raw_id)
	if(isnull(access_id))
		return null
	var/list/by_id = get_all_access_datums_by_id()
	return by_id["[round(access_id)]"]

/datum/build_mode/turret/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/list/current_access = settings["access_list"]
	if(!islist(current_access))
		current_access = list()
		settings["access_list"] = current_access

	switch(action)
		if("health")
			var/health = parse_finite_num(params["health"])
			if(isnull(health))
				return FALSE
			settings["health"] = clamp(round(health), 1, 10000)
			return TRUE

		if("repair")
			settings["repair"] = !settings["repair"]
			return TRUE

		if("weapon")
			var/raw_path = params["weapon"]
			if(!istext(raw_path))
				return FALSE
			var/weapon_path = text2path(raw_path)
			if(!ispath(weapon_path, /obj/item/gun/energy) || weapon_path == /obj/item/gun/energy)
				return FALSE
			settings["weapon"] = weapon_path
			return TRUE

		if("check_weapons")
			settings["check_weapons"] = !settings["check_weapons"]
			return TRUE

		if("check_access")
			settings["check_access"] = !settings["check_access"]
			return TRUE

		if("check_synth")
			settings["check_synth"] = !settings["check_synth"]
			return TRUE

		if("lethal")
			settings["lethal"] = !settings["lethal"]
			return TRUE

		if("toggle_access")
			var/datum/access/A = lookup_access_datum(params["id"])
			if(!istype(A))
				return FALSE
			if(A in current_access)
				current_access -= A
			else
				current_access |= A
			return TRUE

		if("add_access")
			var/datum/access/A = lookup_access_datum(params["id"])
			if(!istype(A))
				return FALSE
			current_access |= A
			return TRUE

		if("remove_access")
			var/datum/access/A = lookup_access_datum(params["id"])
			if(!istype(A))
				return FALSE
			current_access -= A
			return TRUE

		if("grant_region")
			var/regid = parse_finite_num(params["region"])
			if(isnull(regid))
				return FALSE
			regid = round(regid)
			for(var/datum/access/A as anything in get_all_access_datums())
				if(A.region == regid)
					current_access |= A
			return TRUE

		if("deny_region")
			var/regid = parse_finite_num(params["region"])
			if(isnull(regid))
				return FALSE
			regid = round(regid)
			for(var/datum/access/A as anything in get_all_access_datums())
				if(A.region == regid)
					current_access -= A
			return TRUE

		if("grant_all")
			settings["access_list"] = get_all_access_datums()
			return TRUE

		if("deny_all")
			current_access.Cut()
			return TRUE

	return FALSE
// [/SIERRA-ADD]

// [SIERRA-REMOVE] - Replaced NanoUI CanUseTopic and Topic with TGUI state/status/act
/*
/datum/build_mode/turret/CanUseTopic(mob/user)
	if (!isadmin(user))
		return STATUS_CLOSE
	return ..()

/datum/build_mode/turret/Topic(user, href_list)
	if (href_list["health"])
		var/health = input("Set Starting Health", "Set Starting Health") as null | num

		if (health)
			settings["health"] = health

		. = TOPIC_HANDLED

	if (href_list["repair"])
		var/repair = alert("Should the turret repair itself over time?", "Auto Repair", "Yes", "No") == "Yes"

		if (repair)
			settings["repair"] = TRUE

		. = TOPIC_HANDLED

	if (href_list["weapon"])
		var/weapon = input("What weapon should the turret use?", "Weapon type") as anything in subtypesof(/obj/item/gun/energy) | null

		if (weapon)
			settings["weapon"] = weapon

		. = TOPIC_HANDLED

	if (href_list["check_weapons"])
		var/check_weapons = alert("Shoot at people with weapons out?", "Shoot Baddies", "Yes", "No") == "Yes"

		settings["check_weapons"] = check_weapons

		. = TOPIC_HANDLED

	if (href_list["check_access"])
		var/check_access = alert("Shoot at those without access? ", "Shoot No Access", "Yes", "No") == "Yes"

		settings["check_access"] = check_access

		. = TOPIC_HANDLED

	if (href_list["check_synth"])
		var/check_synth = alert("Shoot at only non-synths?", "Shoot Organics", "Yes", "No") == "Yes"

		settings["check_synth"] = check_synth

		. = TOPIC_HANDLED

	if (href_list["lethal"])
		var/lethal = alert("Lethal or stun?", "Lethality", "Lethal", "Stun") == "Lethal"

		settings["lethal"] = lethal

		. = TOPIC_HANDLED

	if (href_list["add_access"])
		var/access_list = input("Add Access type", "Access List") as anything in get_all_access_datums()|null

		if (!access_list)
			return

		settings["access_list"] += list(access_list)

		. = TOPIC_HANDLED

	if (href_list["remove_access"])
		var/access_list = input("Remove Access type", "Access List") as anything in settings["access_list"]|null

		if (!access_list)
			return

		settings["access_list"] -= access_list

		. = TOPIC_HANDLED
*/
// [/SIERRA-REMOVE]

/datum/build_mode/turret/OnClick(atom/object, list/pa)
	if (pa[MOUSE_2])
		if (istype(object, /obj/machinery/porta_turret))
			qdel(object)

	if (pa[MOUSE_1])
		if (!object)
			return


		var/turf/T = get_turf(object)

		if (!T)
			return

		var/obj/machinery/porta_turret/P
		if (istype(object, /obj/machinery/porta_turret))
			P = object
			to_chat(usr, SPAN_NOTICE("Updated turret settings."))
		else
			P = new /obj/machinery/porta_turret(T)

		P.set_max_health(settings["health"])
		P.auto_repair = settings["repair"]
		P.installation = settings["weapon"]
		P.check_weapons = settings["check_weapons"]
		P.check_access = settings["check_access"]
		P.check_synth = settings["check_synth"]
// [SIERRA-ADD] - Apply configured lethality setting when spawning/updating turret
		P.lethal = settings["lethal"]
// [/SIERRA-ADD]

		var/access_types = list()
		for (var/datum/access/A in settings["access_list"])
			access_types += A.id

		P.req_access = access_types
		P.setup()
