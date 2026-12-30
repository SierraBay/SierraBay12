/obj/machinery/disease2/incubator
	name = "pathogenic incubator"
	icon = 'mods/virusology/icons/virology.dmi'
	icon_state = "incubator"
	var/obj/item/virusdish/dish
	var/obj/item/reagent_containers/glass/beaker = null
	var/radiation = 0
	density = TRUE
	var/on = 0
	var/power = 0

	construct_state = /singleton/machine_construction/default/panel_closed

	var/foodsupply = 0
	var/toxins = 0

/obj/machinery/disease2/incubator/use_tool(obj/item/O, mob/living/user, list/click_params)
	. = ..()
	if(istype(O, /obj/item/reagent_containers/glass) || istype(O, /obj/item/reagent_containers/syringe))

		if(beaker)
			to_chat(user, "\The [src] is already loaded.")
			return
		if(!user.unEquip(O, src))
			return
		beaker = O

		user.visible_message("[user] adds \a [O] to \the [src]!", "You add \a [O] to \the [src]!")
		SSnano.update_uis(src)
		SStgui.update_uis(src)

		src.attack_hand(user)
		return

	if(istype(O, /obj/item/virusdish))

		if(dish)
			to_chat(user, "The dish tray is already full!")
			return
		if(!user.unEquip(O, src))
			return
		dish = O

		user.visible_message("[user] adds \a [O] to \the [src]!", "You add \a [O] to \the [src]!")
		SSnano.update_uis(src)
		SStgui.update_uis(src)

		src.attack_hand(user)

/obj/machinery/disease2/incubator/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/disease2/incubator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/disease2/incubator/Process()
	..()
	if(dish && on && dish.virus2)
		use_power_oneoff(50,EQUIP)
		if(!powered(EQUIP))
			on = 0
			icon_state = "incubator"

		var/threshold_mod = 0

		if(foodsupply > 0)
			if(dish.growth + 3 >= 100 && dish.growth < 100)
				ping("\The [src] pings, \"Sufficient viral growth density achieved.\"")

			foodsupply -= 1
			dish.growth += 3
			SStgui.update_uis(src)

		if(radiation > 0)
			threshold_mod++
			if(radiation > 50 & prob(5))
				dish.virus2.majormutate()
				if(dish.info)
					dish.info = "OUTDATED : [dish.info]"
					dish.basic_info = "OUTDATED: [dish.basic_info]"
					dish.analysed = 0
				ping("\The [src] pings, \"Mutant viral strain detected.\"")
			else if(prob(5))
				dish.virus2.minormutate()
			radiation -= 1
			SStgui.update_uis(src)
		if(toxins && prob(5))
			dish.virus2.infectionchance -= 1
			SStgui.update_uis(src)
		if(toxins > 70)
			dish.growth = 0
			dish.virus2 = null
			SStgui.update_uis(src)
		infect_nearby(dish.virus2, 20 * 2**threshold_mod)
	else if(!dish)
		on = 0
		icon_state = "incubator"
		SStgui.update_uis(src)

	if(beaker)
		if (foodsupply < 100 && beaker.reagents.has_reagent(/datum/reagent/nutriment/virus_food))
			var/food_needed = min(10, 100 - foodsupply) / 2
			var/food_taken = min(food_needed, beaker.reagents.get_reagent_amount(/datum/reagent/nutriment/virus_food))

			beaker.reagents.remove_reagent(/datum/reagent/nutriment/virus_food, food_taken)
			foodsupply = min(100, foodsupply+(food_taken * 2))
			SStgui.update_uis(src)

		if ((locate(/datum/reagent/toxin) in beaker.reagents.reagent_list) && toxins < 100)
			for(var/datum/reagent/toxin/T in beaker.reagents.reagent_list)
				toxins += max(T.strength,1)
				beaker.reagents.remove_reagent(T.type,1)
				if(toxins > 100)
					toxins = 100
					break
			SStgui.update_uis(src)

/obj/machinery/disease2/incubator/OnTopic(mob/user, href_list)
	operator_skill = user.get_skill_value(core_skill)
	if (href_list["close"])
		SSnano.close_user_uis(user, src, "main")
		return TOPIC_HANDLED

	if (href_list["ejectchem"])
		if(beaker)
			beaker.dropInto(loc)
			beaker = null
		return TOPIC_REFRESH

	if (href_list["power"])
		if (dish)
			on = !on
			icon_state = on ? "incubator_on" : "incubator"
		return TOPIC_REFRESH

	if (href_list["ejectdish"])
		if(dish)
			dish.dropInto(loc)
			dish = null
		return TOPIC_REFRESH

	if (href_list["rad"])
		radiation = min(100, radiation + 10)
		return TOPIC_REFRESH

	if (href_list["flush"])
		radiation = 0
		toxins = 0
		foodsupply = 0
		return TOPIC_REFRESH

	if(href_list["virus"])
		if (!dish)
			return TOPIC_HANDLED

		var/datum/reagent/blood/B = locate(/datum/reagent/blood) in beaker.reagents.reagent_list
		if (!B)
			return TOPIC_HANDLED

		if (!B.data["virus2"])
			B.data["virus2"] = list()

		var/list/virus = list("[dish.virus2.uniqueID]" = dish.virus2.getcopy())
		B.data["virus2"] += virus

		ping("\The [src] pings, \"Injection complete.\"")
		return TOPIC_REFRESH

/obj/machinery/disease2/incubator/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/disease2/incubator/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PathogenicIncubator", "Pathogenic Incubator")
		ui.open()

/obj/machinery/disease2/incubator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/has_virus = !!(dish && dish.virus2)
	var/list/data = list(
		"chemicals_inserted" = !!beaker,
		"beaker_name" = beaker ? beaker.name : null,
		"dish_inserted" = !!dish,
		"food_supply" = foodsupply,
		"radiation" = radiation,
		"toxins" = min(toxins, 100),
		"on" = !!on,
		"system_in_use" = !!(foodsupply > 0 || radiation > 0 || toxins > 0),
		"chemical_volume" = (beaker && beaker.reagents) ? beaker.reagents.total_volume : 0,
		"max_chemical_volume" = beaker ? max(beaker.volume, 1) : 1,
		"has_virus" = has_virus,
		"growth" = dish ? min(dish.growth, 100) : 0,
		"infection_rate" = (has_virus && dish.analysed) ? dish.virus2.infectionchance * 10 : null,
		"analysed" = !!(dish && dish.analysed),
		"has_blood" = FALSE,
		"can_breed_virus" = FALSE,
		"blood_already_infected" = FALSE,
	)

	if(beaker && beaker.reagents)
		var/datum/reagent/blood/B = locate(/datum/reagent/blood) in beaker.reagents.reagent_list
		if(B)
			data["has_blood"] = TRUE
			data["can_breed_virus"] = has_virus
			if(!islist(B.data))
				B.data = list()
			if(!islist(B.data["virus2"]))
				B.data["virus2"] = list()
			var/list/virus = B.data["virus2"]
			data["blood_already_infected"] = !!length(virus)

	return data

/obj/machinery/disease2/incubator/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	operator_skill = ui.user.get_skill_value(core_skill)

	switch(action)
		if("ejectchem")
			if(!beaker)
				return FALSE
			beaker.dropInto(loc)
			beaker = null
			return TRUE

		if("power")
			if(!on && !dish)
				return FALSE
			on = !on
			icon_state = on ? "incubator_on" : "incubator"
			return TRUE

		if("ejectdish")
			if(!dish)
				return FALSE
			dish.dropInto(loc)
			dish = null
			on = 0
			icon_state = "incubator"
			return TRUE

		if("rad")
			radiation = min(100, radiation + 10)
			return TRUE

		if("flush")
			if(!(foodsupply > 0 || radiation > 0 || toxins > 0))
				return FALSE
			radiation = 0
			toxins = 0
			foodsupply = 0
			return TRUE

		if("virus")
			if(!dish || !dish.virus2 || !beaker || !beaker.reagents)
				return FALSE
			var/datum/reagent/blood/B = locate(/datum/reagent/blood) in beaker.reagents.reagent_list
			if(!B)
				return FALSE
			if(!islist(B.data))
				B.data = list()
			if(!islist(B.data["virus2"]))
				B.data["virus2"] = list()
			var/list/virus = list("[dish.virus2.uniqueID]" = dish.virus2.getcopy())
			B.data["virus2"] += virus
			ping("\The [src] pings, \"Injection complete.\"")
			return TRUE

	return FALSE
