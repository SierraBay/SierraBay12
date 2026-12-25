/obj/machinery/power/port_gen/pacman/attack_ai(mob/user)
	tgui_interact(user)

/obj/machinery/power/port_gen/pacman/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/power/port_gen/pacman/interface_interact(mob/user)
	tgui_interact(user)
	return TRUE

/obj/machinery/power/port_gen/pacman/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/power/port_gen/pacman/use_tool(obj/item/O, mob/user, list/click_params)
	. = ..()
	SStgui.update_uis(src)

/obj/machinery/power/port_gen/pacman/tgui_status(mob/user, datum/tgui_state/state)
	if(!anchored)
		return STATUS_CLOSE
	return ..()

/obj/machinery/power/port_gen/pacman/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PacmanGenerator", capitalize(name))
		ui.open()

/obj/machinery/power/port_gen/pacman/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/is_ai = istype(user, /mob/living/silicon/ai) || (istype(user, /mob/living/silicon/robot) && !Adjacent(user))
	var/effective_max = emagged ? round(max_power_output * 2.5) : max_power_output
	return list(
		"active" = !!active,
		"is_ai" = !!is_ai,
		"has_fuel" = !!HasFuel(),
		"broken" = !!IsBroken(),
		"output_set" = power_output,
		"output_max" = effective_max,
		"output_safe" = max_safe_output,
		"output_watts" = power_output * power_gen,
		"temperature_current" = round(operating_temperature, 0.1),
		"temperature_max" = max_temperature,
		"temperature_overheat" = overheating ? round((overheating / max_overheat) * 100, 0.1) : 0,
		"fuel_stored" = round((sheets * 1000) + (sheet_left * 1000)),
		"fuel_capacity" = round(max_sheets * 1000, 0.1),
		"fuel_usage" = active ? round((power_output / time_per_sheet) * 1000) : 0,
		"fuel_type" = sheet_name,
		"uses_coolant" = !!reagents,
		"coolant_stored" = reagents ? round(reagents.total_volume, 0.1) : 0,
		"coolant_capacity" = reagents ? reagents.maximum_volume : 0,
	)

/obj/machinery/power/port_gen/pacman/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return TRUE

	var/mob/user = ui.user
	switch(action)
		if("enable")
			if(!active && HasFuel() && !IsBroken())
				active = TRUE
				update_icon()
				log_and_message_admins("has turned on [src.name] at [loc].", user)
			return TRUE

		if("disable")
			if(active)
				active = FALSE
				update_icon()
				log_and_message_admins("has turned off [src.name] at [loc].", user)
			return TRUE

		if("eject")
			if(!active)
				DropFuel()
			return TRUE

		if("lower_power")
			if(power_output > 1)
				power_output--
			return TRUE

		if("higher_power")
			var/effective_max = emagged ? round(max_power_output * 2.5) : max_power_output
			if(power_output < effective_max)
				power_output++
			return TRUE

	return FALSE
