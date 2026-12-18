#define BOTTLE_SPRITES list("bottle-1", "bottle-2", "bottle-3", "bottle-4") //list of available bottle sprites
#define MAX_PILL_SPRITE 25 //max icon state of the pill sprites

//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
//////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////

#define CHEMMASTER_OPTIONS_BASE "BASE"
#define CHEMMASTER_OPTIONS_CONDIMENTS "CONDIMENTS"

/obj/machinery/chem_master
	name = "\improper ChemMaster 3000"
	desc = "This large machine uses a complex filtration system to split, merge, condense, or bottle up any kind of chemical, for all your medicinal* needs."
	density = TRUE
	anchored = TRUE
	icon = 'icons/obj/machines/medical/mixer.dmi'
	icon_state = "mixer"
	layer = BELOW_OBJ_LAYER
	idle_power_usage = 20
	clicksound = "button"
	clickvol = 20
	core_skill = SKILL_CHEMISTRY
	var/obj/item/reagent_containers/beaker = null
	var/obj/item/storage/pill_bottle/loaded_pill_bottle = null

	var/to_beaker = FALSE // If TRUE, reagents will move from buffer -> beaker. If FALSE, reagents will be destroyed when moved from the buffer.
	var/max_pill_count = 20

	var/bottle_dosage = 60
	var/pill_dosage = 30
	var/blister_dosage = 30 //[SiERRA-ADD] - KONVALUTKI - mods\medical\code\konvalutki.dm
	var/blister_type = 6  //[SiERRA-ADD] - KONVALUTKI - mods\medical\code\konvalutki.dm

	var/bottlesprite = "bottle-1" //yes, strings
	var/pillsprite = "1"

	var/sloppy = TRUE // Whether reagents will not be fully purified (sloppy = TRUE) or there will be reagent loss (sloppy = FALSE) on reagent transfer.
	var/production_options = CHEMMASTER_OPTIONS_BASE // Determines what the machine can make from its buffer. A condimaster can't make pills, and so on
	var/reagent_limit = 120
	var/datum/reagent/analyzed_reagent = null // Datum housing the reagent we're currently trying to fetch data about

/obj/machinery/chem_master/New()
	create_reagents(reagent_limit)
	..()

/obj/machinery/chem_master/on_update_icon()
	ClearOverlays()
	if(panel_open)
		AddOverlays("[icon_state]_panel")
	if(is_powered())
		AddOverlays(emissive_appearance(icon, "[icon_state]_lights"))
		AddOverlays("[icon_state]_lights")
	if((beaker) || (loaded_pill_bottle))
		if(!is_powered())
			AddOverlays("[icon_state]_working_nopower")
		else
			AddOverlays(emissive_appearance(icon, "[icon_state]_lights_working"))
			AddOverlays("[icon_state]_lights_working")
			AddOverlays("[icon_state]_working")

/obj/machinery/chem_master/ex_act(severity)
	switch(severity)
		if(EX_ACT_DEVASTATING)
			qdel(src)
			return
		if(EX_ACT_HEAVY)
			if (prob(50))
				qdel(src)
				return

/obj/machinery/chem_master/use_tool(obj/item/B, mob/living/user, list/click_params)
	if(istype(B, /obj/item/reagent_containers/glass) || istype(B, /obj/item/reagent_containers/ivbag))
		if(beaker)
			to_chat(user, "A container is already loaded into the machine.")
			return TRUE
		if(!user.unEquip(B, src))
			return TRUE
		beaker = B
		to_chat(user, SPAN_NOTICE("You add \the [B] to \the [src]!"))
		atom_flags |= ATOM_FLAG_OPEN_CONTAINER
		update_icon()
		return TRUE

	if (istype(B, /obj/item/storage/pill_bottle))
		if(loaded_pill_bottle)
			to_chat(user, "A pill bottle is already loaded into \the [src].")
			return TRUE
		if(!user.unEquip(B, src))
			return TRUE
		loaded_pill_bottle = B
		loaded_pill_bottle.close_all()
		to_chat(user, SPAN_NOTICE("You add \the [B] into \the [src]'s dispenser slot!"))
		update_icon()
		return TRUE

	return ..()

/obj/machinery/chem_master/proc/eject_beaker(mob/user)
	if(!beaker)
		return
	var/obj/item/reagent_containers/B = beaker
	user.put_in_hands(B)
	beaker = null
	analyzed_reagent = null
	reagents.clear_reagents()
	update_icon()
	atom_flags &= ~ATOM_FLAG_OPEN_CONTAINER

/obj/machinery/chem_master/proc/get_remaining_volume()
	return clamp(reagent_limit - reagents.total_volume, 0, reagent_limit)

/obj/machinery/chem_master/AltClick(mob/user)
	if(CanDefaultInteract(user))
		eject_beaker(user)
		return TRUE
	return ..()

/obj/machinery/chem_master/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(inoperable())
		return FALSE
	if(action == "ejectp" && loaded_pill_bottle)
		user.put_in_hands(loaded_pill_bottle)
		loaded_pill_bottle = null
		update_icon()
		return TRUE
	if(!beaker)
		return FALSE

	var/value = params["value"]
	var/base = production_options == CHEMMASTER_OPTIONS_BASE
	var/datum/reagent/chemical
	if(action in list("add", "remove", "analyze"))
		if(!istext(params["id"]))
			return FALSE
		if(action != "remove")
			chemical = locate(params["id"]) in beaker.reagents.reagent_list
		if(!chemical && action != "add")
			chemical = locate(params["id"]) in reagents.reagent_list
		if(!chemical)
			return FALSE
		if(action == "analyze")
			analyzed_reagent = chemical
			return TRUE
		if(!isnum(value) || value <= 0)
			return FALSE
		var/amount = value
		if(action == "add")
			var/mult = 1
			amount = min(amount, get_remaining_volume())
			if(sloppy)
				var/contaminants = fetch_contaminants(user, beaker.reagents, chemical)
				for(var/datum/reagent/reagent in contaminants)
					beaker.reagents.trans_type_to(src, reagent.type, round(rand()*amount/5, 0.1))
			else
				mult -= 0.4 * (SKILL_MAX - user.get_skill_value(core_skill))/(SKILL_MAX-SKILL_MIN) //10% loss per skill level down from max
			beaker.reagents.trans_type_to(src, chemical.type, amount, mult)
		else
			amount = min(200, amount)
			var/contaminants = fetch_contaminants(user, reagents, chemical)
			if(to_beaker)
				reagents.trans_type_to(beaker, chemical.type, amount)
				for(var/datum/reagent/reagent in contaminants)
					reagents.trans_type_to(beaker, reagent.type, round(rand()*amount, 0.1))
			else
				reagents.remove_reagent(chemical.type, amount)
				for(var/datum/reagent/reagent in contaminants)
					reagents.remove_reagent(reagent.type, round(rand()*amount, 0.1))
		return TRUE

	switch(action)
		if("main")
			analyzed_reagent = null
		if("toggle")
			to_beaker = !to_beaker
		if("toggle_sloppy")
			sloppy = !sloppy
		if("eject")
			eject_beaker(user)
		if("dissolve_pill")
			dissolve_pill_from_bottle_into_buffer()
		if("dissolve_until_full")
			dissolve_pill_from_bottle_into_buffer_until_full()
		if("createbottle")
			create_bottle(user)
		else
			if(!base)
				return FALSE
			switch(action)
				if("pill_sprite")
					if(!isnum(value) || value != round(value) || value < 1 || value > MAX_PILL_SPRITE)
						return FALSE
					pillsprite = "[value]"
				if("bottle_sprite")
					if(!(value in BOTTLE_SPRITES))
						return FALSE
					bottlesprite = value
				if("blister_type")
					if(!(value in list(2, 4, 6)))
						return FALSE
					blister_type = value
				if("pill_dosage", "blister_dosage", "bottle_dosage")
					if(!isnum(value) || value <= 0)
						return FALSE
					switch(action)
						if("pill_dosage")
							pill_dosage = min(value, initial(pill_dosage))
						if("blister_dosage")
							blister_dosage = min(value, initial(blister_dosage))
						if("bottle_dosage")
							bottle_dosage = min(value, initial(bottle_dosage))
				if("createpill", "createkonvalutka")
					var/blister = action == "createkonvalutka"
					var/count = blister ? blister_type : value
					if(!isnum(count) || count != round(count) || count < 1 || count > max_pill_count || count > reagents.total_volume)
						return FALSE
					create_pills(user, count, blister)
				else
					return FALSE
	return TRUE

/obj/machinery/chem_master/proc/product_name(mob/user, product, suggestion)
	var/obj/item/container = beaker
	var/mixture = reagents.get_reagents()
	var/label = sanitizeSafe(tgui_input_text(user, "Name:", "Name your [product]!", suggestion, MAX_NAME_LEN, encode = FALSE), MAX_NAME_LEN)
	if(!label || QDELETED(src) || inoperable() || !beaker || beaker != container || reagents.get_reagents() != mixture || tgui_status(user, tgui_state(user)) != STATUS_INTERACTIVE)
		return null
	return label

/obj/machinery/chem_master/proc/create_pills(mob/user, count, blister)
	var/dose = min(reagents.total_volume / count, blister ? blister_dosage : pill_dosage)
	var/label = product_name(user, "pill", "[reagents.get_master_reagent_name()] ([dose]u)")
	if(!label)
		return
	var/obj/item/storage/pill_bottle/blister/pack
	if(blister)
		switch(count)
			if(6)
				pack = new(loc)
			if(4)
				pack = new /obj/item/storage/pill_bottle/blister/four(loc)
			if(2)
				pack = new /obj/item/storage/pill_bottle/blister/two(loc)
	for(var/i = 1 to count)
		var/obj/item/reagent_containers/pill/P = new(loc)
		P.SetName("[label] pill")
		P.icon_state = "pill[pillsprite]"
		if(text2num(pillsprite) <= 5)
			P.color = reagents.get_color()
		reagents.trans_to_obj(P, dose)
		if(pack)
			P.forceMove(pack)
		else if(loaded_pill_bottle && length(loaded_pill_bottle.contents) < loaded_pill_bottle.max_storage_space)
			P.forceMove(loaded_pill_bottle)
	pack?.update_icon()

/obj/machinery/chem_master/proc/dissolve_pill_from_bottle_into_buffer()
	if (!loaded_pill_bottle)
		return
	if (reagents.get_free_space() <= 0)
		return
	var/obj/item/reagent_containers/pill/pill = loaded_pill_bottle.remove_random_pill()
	if (!pill)
		return
	pill.reagents.trans_to(src, pill.reagents.total_volume)
	qdel(pill)

/obj/machinery/chem_master/proc/dissolve_pill_from_bottle_into_buffer_until_full()
	if (!loaded_pill_bottle)
		return
	if (reagents.get_free_space() <= 0)
		return
	var/list/pills = filter_list(loaded_pill_bottle.contents, /obj/item/reagent_containers/pill)
	for (var/obj/item/reagent_containers/pill/pill as anything in shuffle(pills, TRUE))
		if (reagents.get_free_space() <= 0)
			break
		pill.reagents.trans_to(src, pill.reagents.total_volume)
		qdel(pill)


/obj/machinery/chem_master/proc/fetch_contaminants(mob/user, datum/reagents/reagents, datum/reagent/main_reagent)
	. = list()
	for(var/datum/reagent/reagent in reagents.reagent_list)
		if(reagent == main_reagent)
			continue
		if(prob(user.skill_fail_chance(core_skill, 100)))
			. += reagent

/obj/machinery/chem_master/proc/get_chem_info(datum/reagent/reagent, heading = "Chemical Analysis", detailed_blood = 1)
	if(!beaker || !reagent)
		return
	. = list()
	. += "<TITLE>[name]</TITLE>"
	. += "<h2>[heading] - [reagent.name]</h2>"
	if(detailed_blood && istype(reagent, /datum/reagent/blood))
		var/datum/reagent/blood/B = reagent
		. += "<br><b>Species of Origin:</b> [B.data["species"]]<br><b>Blood Type:</b> [B.data["blood_type"]]<br><b>DNA Hash:</b> [B.data["blood_DNA"]]"
	else
		. += "<br>[reagent.description]"
	. = JOINTEXT(.)

/obj/machinery/chem_master/proc/create_bottle(mob/user)
	var/bottle_name = reagents.total_volume ? reagents.get_master_reagent_name() : "glass"
	var/name = product_name(user, "bottle", bottle_name)
	if (!name)
		return
	var/obj/item/reagent_containers/glass/bottle/P = new/obj/item/reagent_containers/glass/bottle(loc)
	P.SetName("[name] bottle")
	P.icon_state = bottlesprite
	reagents.trans_to_obj(P, bottle_dosage)
	P.update_icon()

/obj/machinery/chem_master/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/chem_master/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ChemMaster", name)
		ui.open()

/obj/machinery/chem_master/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"container" = beaker ? mixture_data(beaker.reagents) : null,
		"buffer" = mixture_data(reagents),
		"sloppy" = sloppy,
		"toBeaker" = to_beaker,
		"pillCount" = loaded_pill_bottle ? length(loaded_pill_bottle.contents) : null,
		"pillCapacity" = loaded_pill_bottle?.max_storage_space,
		"pillSprite" = text2num(pillsprite),
		"bottleSprite" = bottlesprite,
		"pillDosage" = pill_dosage,
		"bottleDosage" = bottle_dosage,
		"blisterDosage" = blister_dosage,
		"slots" = blister_type
	)
	data["analysis"] = QDELETED(analyzed_reagent) ? null : get_chem_info(analyzed_reagent)
	return data

/obj/machinery/chem_master/proc/mixture_data(datum/reagents/mix)
	var/list/chemicals = list()
	for(var/datum/reagent/R in mix.reagent_list)
		chemicals += list(list("name" = R.name, "volume" = R.volume, "color" = R.color, "id" = "\ref[R]"))
	return list("volume" = mix.total_volume, "capacity" = mix.maximum_volume, "chemicals" = chemicals)

/obj/machinery/chem_master/tgui_static_data(mob/user)
	if(production_options == CHEMMASTER_OPTIONS_CONDIMENTS)
		return list("condiments" = TRUE)
	var/list/pills = list()
	var/list/bottles = list()
	for(var/i = 1 to MAX_PILL_SPRITE)
		pills += list(list("id" = i, "image" = icon2base64(icon('icons/obj/pills.dmi', "pill[i]"))))
	for(var/sprite in BOTTLE_SPRITES)
		bottles += list(list("id" = sprite, "image" = icon2base64(icon('icons/obj/chemical_storage.dmi', sprite))))
	return list("pills" = pills, "bottles" = bottles, "maxCount" = max_pill_count, "maxPill" = initial(pill_dosage), "maxBottle" = initial(bottle_dosage), "maxBlister" = initial(blister_dosage))

/obj/machinery/chem_master/condimaster
	name = "\improper CondiMaster 3000"
	desc = "A machine pre-supplied with plastic condiment containers to bottle up reagents for use with foods."
	core_skill = SKILL_COOKING
	production_options = CHEMMASTER_OPTIONS_CONDIMENTS

/obj/machinery/chem_master/condimaster/get_chem_info(datum/reagent/reagent)
	return ..(reagent, "Condiment Info", 0)

/obj/machinery/chem_master/condimaster/create_bottle(mob/user)
	var/obj/item/reagent_containers/food/condiment/P = new/obj/item/reagent_containers/food/condiment(loc)
	reagents.trans_to_obj(P, 50)

#undef CHEMMASTER_OPTIONS_BASE
#undef CHEMMASTER_OPTIONS_CONDIMENTS
