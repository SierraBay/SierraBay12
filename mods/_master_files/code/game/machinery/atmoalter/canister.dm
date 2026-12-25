/obj/machinery/portable_atmospherics/canister/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/portable_atmospherics/canister/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/portable_atmospherics/canister/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/portable_atmospherics/canister/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/portable_atmospherics/canister/use_tool(obj/item/W, mob/living/user, list/click_params)
	. = ..()
	SStgui.update_uis(src)

/obj/machinery/portable_atmospherics/canister/tgui_status(mob/user, datum/tgui_state/state)
	if(destroyed)
		return STATUS_CLOSE
	return ..()

/obj/machinery/portable_atmospherics/canister/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "Canister", name)
		ui.open()

/obj/machinery/portable_atmospherics/canister/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list(
		"name" = name,
		"canLabel" = !!can_label,
		"portConnected" = !!connected_port,
		"tankPressure" = round(air_contents ? air_contents.return_pressure() : 0),
		"pressureLimit" = round(CANISTER_PRESSURE_HIGH),
		"releasePressure" = round(release_pressure || 0),
		"defaultReleasePressure" = round(ONE_ATMOSPHERE),
		"minReleasePressure" = round(ONE_ATMOSPHERE / 10),
		"maxReleasePressure" = round(10 * ONE_ATMOSPHERE),
		"valveOpen" = !!valve_open,
		"holdingTank" = holding ? list(
			"name" = holding.name,
			"tankPressure" = round(holding.air_contents ? holding.air_contents.return_pressure() : 0),
		) : null,
		"holdingTankLeakPressure" = TANK_LEAK_PRESSURE,
		"holdingTankFragPressure" = TANK_RUPTURE_PRESSURE,
	)
	return data

/obj/machinery/portable_atmospherics/canister/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	var/mob/user = ui.user
	switch(action)
		if("valve")
			if(!valve_open && !holding)
				log_open()
			valve_open = !valve_open
			return TRUE

		if("eject")
			if(!holding)
				return FALSE
			if(valve_open)
				valve_open = FALSE
			if(istype(holding, /obj/item/tank))
				holding.manipulated_by = user.real_name
			holding.dropInto(loc)
			holding = null
			update_icon()
			return TRUE

		if("pressure")
			var/min_p = round(ONE_ATMOSPHERE / 10)
			var/max_p = round(10 * ONE_ATMOSPHERE)
			if(!isnull(params["pressure"]))
				var/target_p = istext(params["pressure"]) ? text2num(params["pressure"]) : params["pressure"]
				if(!isnum(target_p))
					return FALSE
				release_pressure = clamp(round(target_p), min_p, max_p)
				return TRUE
			if(!isnull(params["adj"]))
				var/diff = istext(params["adj"]) ? text2num(params["adj"]) : params["adj"]
				if(!isnum(diff))
					return FALSE
				release_pressure = clamp(round(release_pressure + diff), min_p, max_p)
				return TRUE
			return FALSE

		if("relabel")
			if(!can_label)
				return FALSE
			var/list/colors = list(
				"\[N2O\]" = "redws",
				"\[N2\]" = "red",
				"\[O2\]" = "blue",
				"\[Phoron\]" = "orange",
				"\[CO2\]" = "black",
				"\[H2\]" = "purple",
				"\[Air\]" = "grey",
				"\[CAUTION\]" = "yellow",
			)
			var/label = tgui_input_list(user, "Choose canister label", "Gas Canister", colors)
			if(!label || !(label in colors) || QDELETED(src) || tgui_status(user, state) != STATUS_INTERACTIVE || !can_label)
				return TRUE
			canister_color = colors[label]
			icon_state = colors[label]
			SetName("\improper Canister: [label]")
			update_icon()
			return TRUE

	return FALSE
