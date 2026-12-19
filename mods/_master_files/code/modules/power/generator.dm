/obj/machinery/power/generator/attack_ai(mob/user)
	interface_interact(user)

/obj/machinery/power/generator/attack_ghost(mob/user)
	tgui_interact(user)

/obj/machinery/power/generator/interface_interact(mob/user)
	if(!circ1 || !circ2)
		reconnect()
	tgui_interact(user)
	return TRUE

/obj/machinery/power/generator/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/power/generator/tgui_status(mob/user, datum/tgui_state/state)
	if(!anchored)
		return STATUS_CLOSE
	return ..()

/obj/machinery/power/generator/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "ThermoelectricGenerator", "Thermoelectric Generator")
		ui.open()

/obj/machinery/power/generator/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/vertical = (dir == NORTH || dir == SOUTH)
	var/list/data = list(
		"totalOutput" = round(effective_gen / 1000, 0.1),
		"maxTotalOutput" = round(max_power / 1000, 0.1),
		"thermalOutput" = round(last_thermal_gen / 1000, 0.1),
		"circConnected" = !!(circ1 && circ2),
	)

	if(circ1)
		data["primary"] = list(
			"dir" = vertical ? "top" : "left",
			"output" = round(last_circ1_gen / 1000, 0.1),
			"flowCapacity" = round(circ1.volume_capacity_used * 100, 0.1),
			"inletPressure" = round(circ1.air1 ? circ1.air1.return_pressure() : 0, 0.1),
			"inletTemperature" = round(circ1.air1 ? circ1.air1.temperature : 0, 0.1),
			"outletPressure" = round(circ1.air2 ? circ1.air2.return_pressure() : 0, 0.1),
			"outletTemperature" = round(circ1.air2 ? circ1.air2.temperature : 0, 0.1),
		)

	if(circ2)
		data["secondary"] = list(
			"dir" = vertical ? "bottom" : "right",
			"output" = round(last_circ2_gen / 1000, 0.1),
			"flowCapacity" = round(circ2.volume_capacity_used * 100, 0.1),
			"inletPressure" = round(circ2.air1 ? circ2.air1.return_pressure() : 0, 0.1),
			"inletTemperature" = round(circ2.air1 ? circ2.air1.temperature : 0, 0.1),
			"outletPressure" = round(circ2.air2 ? circ2.air2.return_pressure() : 0, 0.1),
			"outletTemperature" = round(circ2.air2 ? circ2.air2.temperature : 0, 0.1),
		)

	return data
