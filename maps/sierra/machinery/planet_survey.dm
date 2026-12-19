#define SURVEY_PROBE_GRID_SIZE 7
#define SURVEY_PROBE_CELL_COUNT (SURVEY_PROBE_GRID_SIZE * SURVEY_PROBE_GRID_SIZE)
#define SURVEY_COUNTERWEIGHT_LIMIT 6
#define SURVEY_SPECTRAL_CHANNELS 5

/obj/machinery/planet_survey
	icon = 'maps/sierra/icons/obj/planet_survey.dmi'
	anchored = FALSE
	density = TRUE
	obj_flags = OBJ_FLAG_ANCHORABLE
	use_power = POWER_USE_OFF
	interact_offline = TRUE
	uncreated_component_parts = null
	init_flags = 0
	health_max = 100
	var/deployed_icon_state
	var/scanning_icon_state
	var/reading_field
	var/reading_suffix = ""
	var/scanning = FALSE
	var/list/readings = list()
	var/turf/probe_site
	var/calibrating = FALSE

/obj/machinery/planet_survey/Initialize()
	. = ..()
	update_icon()

/obj/machinery/planet_survey/examine(mob/user, distance)
	. = ..()
	if(distance <= 1 && length(readings))
		to_chat(user, SPAN_NOTICE("The station holds [length(readings)] reading\s."))

/obj/machinery/planet_survey/on_update_icon()
	if(scanning)
		icon_state = scanning_icon_state
	else if(anchored && deployed_icon_state)
		icon_state = deployed_icon_state
	else
		icon_state = initial(icon_state)

/obj/machinery/planet_survey/can_anchor(obj/item/tool, mob/user, silent = FALSE)
	if(scanning)
		if(!silent)
			to_chat(user, SPAN_WARNING("Wait for the measurement to finish."))
		return FALSE
	return ..()

/obj/machinery/planet_survey/post_anchor_change()
	..()
	probe_site = null
	calibrating = FALSE
	SSnano.update_uis(src)

/obj/machinery/planet_survey/proc/get_survey_planet()
	if(!isturf(loc) || (get_area(src) in SSshuttle.shuttle_areas))
		return
	var/obj/overmap/visitable/sector/exoplanet/planet = map_sectors["[z]"]
	if(istype(planet))
		return planet

/obj/machinery/planet_survey/physical_attack_hand(mob/user)
	if(..())
		return TRUE
	if(MACHINE_IS_BROKEN(src))
		to_chat(user, SPAN_WARNING("The station is damaged."))
		return TRUE
	if(!anchored)
		to_chat(user, SPAN_WARNING("Secure the station with a wrench before starting a measurement."))
		return TRUE
	var/obj/overmap/visitable/sector/exoplanet/planet = get_survey_planet()
	if(!planet)
		to_chat(user, SPAN_WARNING("Place the station on an exoplanet's surface to take a reading."))
		return TRUE
	if(probe_site != loc)
		if(isnull(sample(loc, planet)))
			to_chat(user, SPAN_WARNING("The station could not take a reading at this site. [desc]"))
			return TRUE
		start_calibration()
	ui_interact(user)
	return TRUE

/obj/machinery/planet_survey/DefaultTopicState()
	return GLOB.physical_state

/obj/machinery/planet_survey/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	var/obj/overmap/visitable/sector/exoplanet/planet = get_survey_planet()
	var/ready = anchored && probe_site == loc && planet
	var/active_calibration = ready && calibrating
	var/reading = planet ? readings[planet] : null
	var/list/data = list(
		"planet" = planet?.name,
		"ready" = ready,
		"calibrating" = active_calibration,
		"scanning" = scanning,
		"reading" = isnull(reading) ? null : "[reading][reading_suffix]"
	)
	if(active_calibration)
		data["mode"] = reading_field
		data["calibrated"] = is_calibrated()
		add_calibration_data(data)

	ui = SSnano.try_update_ui(user, src, ui_key, ui, data, force_open)
	if(!ui)
		ui = new(user, src, ui_key, "planet_survey_probe.tmpl", name, 430, 510, state = GLOB.physical_state)
		ui.set_initial_data(data)
		ui.set_auto_update(TRUE)
		ui.open()

/obj/machinery/planet_survey/OnTopic(mob/user, href_list, datum/topic_state/state)
	. = ..()
	if(.)
		return
	var/action = href_list["probe_action"]
	if(!action)
		return TOPIC_NOACTION
	var/obj/overmap/visitable/sector/exoplanet/planet = get_survey_planet()
	if(!anchored || probe_site != loc || !planet || scanning || !CanPhysicallyInteract(user))
		return TOPIC_REFRESH

	switch(action)
		if("measure")
			if(calibrating && is_calibrated())
				collect_sample(user, planet)
		if("restart")
			if(!calibrating)
				start_calibration()
		else
			if(!calibrating || !adjust_calibration(action, href_list))
				return TOPIC_NOACTION
	return TOPIC_REFRESH

/obj/machinery/planet_survey/proc/start_calibration()
	probe_site = loc
	calibrating = TRUE

/obj/machinery/planet_survey/proc/is_calibrated()
	return FALSE

/obj/machinery/planet_survey/proc/add_calibration_data(list/data)
	return

/obj/machinery/planet_survey/proc/adjust_calibration(action, list/params)
	return FALSE

/obj/machinery/planet_survey/proc/collect_sample(mob/user, obj/overmap/visitable/sector/exoplanet/planet)
	var/turf/site = loc
	scanning = TRUE
	update_icon()
	SSnano.update_uis(src)
	var/completed = do_after(user, 5 SECONDS, src, DO_PUBLIC_UNIQUE)
	if(QDELETED(src))
		return
	scanning = FALSE
	update_icon()
	if(!completed || !anchored || loc != site || probe_site != site || get_survey_planet() != planet || !CanPhysicallyInteract(user))
		return

	var/result = sample(site, planet)
	if(isnull(result))
		to_chat(user, SPAN_WARNING("The station could not take a reading at this site. [desc]"))
		return

	readings[planet] = result
	calibrating = FALSE
	to_chat(user, SPAN_NOTICE("[planet.name]. [result][reading_suffix] The reading was saved to the station."))

/obj/machinery/planet_survey/proc/sample(turf/site, obj/overmap/visitable/sector/exoplanet/planet)
	return null

/obj/machinery/planet_survey/proc/upload_readings()
	if(!reading_field)
		return 0

	var/added = 0
	for(var/obj/overmap/visitable/sector/exoplanet/planet as anything in readings)
		if(QDELETED(planet) || !(planet in GLOB.known_overmap_sectors))
			continue
		var/datum/planet_survey/survey = planet.planet_survey
		if(!survey)
			survey = new
			planet.planet_survey = survey
		if(isnull(survey.vars[reading_field]))
			survey.vars[reading_field] = readings[planet]
			added++
	readings.Cut()
	return added

/obj/machinery/planet_survey/atmosphere
	name = "atmospheric analysis station"
	desc = "A standalone station that measures atmospheric pressure, temperature, and composition. Secure it outdoors and use it with an empty hand."
	icon_state = "surveying_probe"
	deployed_icon_state = "surveying_probe_ready"
	scanning_icon_state = "surveying_probe_active"
	reading_field = "atmosphere"
	var/list/spectral_order
	var/matched_peaks = 0
	var/spectrum_error = FALSE

/obj/machinery/planet_survey/atmosphere/start_calibration()
	..()
	spectral_order = shuffle(list(1, 2, 3, 4, 5))
	matched_peaks = 0
	spectrum_error = FALSE

/obj/machinery/planet_survey/atmosphere/is_calibrated()
	return matched_peaks == SURVEY_SPECTRAL_CHANNELS

/obj/machinery/planet_survey/atmosphere/add_calibration_data(list/data)
	var/list/peaks = list()
	for(var/channel = 1 to SURVEY_SPECTRAL_CHANNELS)
		var/rank = spectral_order.Find(channel)
		peaks += list(list(
			"channel" = channel,
			"strength" = 100 - 17 * (rank - 1),
			"matched" = rank <= matched_peaks
		))
	data["peaks"] = peaks
	data["matched_peaks"] = matched_peaks
	data["spectrum_error"] = spectrum_error

/obj/machinery/planet_survey/atmosphere/adjust_calibration(action, list/params)
	if(action != "read_peak" || is_calibrated())
		return FALSE
	var/channel = text2num(params["channel"])
	if(isnull(channel) || channel < 1 || channel > SURVEY_SPECTRAL_CHANNELS || channel != round(channel))
		return FALSE
	var/rank = spectral_order.Find(channel)
	if(rank <= matched_peaks)
		return FALSE

	spectrum_error = rank != matched_peaks + 1
	matched_peaks = spectrum_error ? 0 : matched_peaks + 1
	return TRUE

/obj/machinery/planet_survey/atmosphere/sample(turf/site, obj/overmap/visitable/sector/exoplanet/planet)
	var/datum/gas_mixture/air = planet.exterior_atmosphere
	if(!site.is_outside() || !air)
		return

	var/moles = 0
	for(var/gas in air.gas)
		moles += max(air.gas[gas], 0)
	var/pressure = air.volume ? moles * R_IDEAL_GAS_EQUATION * air.temperature / air.volume : 0
	var/list/composition = list()
	if(moles > 0)
		for(var/gas in air.gas)
			var/percentage = round(100 * air.gas[gas] / moles, 0.01)
			if(percentage > 0)
				composition += "[gas_data.name[gas]] [percentage]%"

	var/gas_summary = length(composition) ? jointext(composition, ", ") : "Vacuum"
	return "[gas_summary]. Pressure [round(pressure, 0.01)] kPa, temperature [round(air.temperature, 0.1)] K."

/obj/machinery/planet_survey/surface
	name = "field spectrometer"
	desc = "A standalone station for analyzing soil and ore. Secure it on natural terrain or next to a rock outcrop and use it with an empty hand."
	icon_state = "ground_probe"
	deployed_icon_state = "ground_probe_deployed"
	scanning_icon_state = "ground_probe_active"
	reading_field = "surface"
	var/probe_position
	var/probe_target
	var/list/probe_signals

/obj/machinery/planet_survey/surface/start_calibration()
	..()
	probe_position = (SURVEY_PROBE_CELL_COUNT + 1) / 2
	probe_target = rand(1, SURVEY_PROBE_CELL_COUNT - 1)
	if(probe_target >= probe_position)
		probe_target++
	probe_signals = new /list(SURVEY_PROBE_CELL_COUNT)
	probe_signals[probe_position] = get_probe_signal(probe_position)

/obj/machinery/planet_survey/surface/is_calibrated()
	return probe_position == probe_target

/obj/machinery/planet_survey/surface/add_calibration_data(list/data)
	var/list/rows = list()
	for(var/start = 1 to SURVEY_PROBE_CELL_COUNT step SURVEY_PROBE_GRID_SIZE)
		rows += list(probe_signals.Copy(start, start + SURVEY_PROBE_GRID_SIZE))
	data["rows"] = rows
	data["grid_size"] = SURVEY_PROBE_GRID_SIZE
	data["position"] = probe_position
	data["signal"] = probe_signals[probe_position]

/obj/machinery/planet_survey/surface/adjust_calibration(action, list/params)
	if(action != "aim")
		return FALSE
	var/cell = text2num(params["cell"])
	if(isnull(cell) || cell < 1 || cell > SURVEY_PROBE_CELL_COUNT || cell != round(cell))
		return FALSE
	probe_position = cell
	probe_signals[cell] = get_probe_signal(cell)
	return TRUE

/obj/machinery/planet_survey/surface/proc/get_probe_signal(cell)
	var/offset = cell - 1
	var/target_offset = probe_target - 1
	var/column_distance = abs((offset % SURVEY_PROBE_GRID_SIZE) - (target_offset % SURVEY_PROBE_GRID_SIZE))
	var/row_distance = abs(floor(offset / SURVEY_PROBE_GRID_SIZE) - floor(target_offset / SURVEY_PROBE_GRID_SIZE))
	return 100 - (column_distance + row_distance) * 8

/obj/machinery/planet_survey/surface/sample(turf/site, obj/overmap/visitable/sector/exoplanet/planet)
	var/bedrock_found = FALSE
	for(var/direction in GLOB.cardinal)
		var/turf/simulated/mineral/rock = get_step(site, direction)
		if(!istype(rock))
			continue
		if(rock.mineral)
			return "[rock.mineral.ore_name || rock.mineral.name] inclusions detected."
		bedrock_found = TRUE
	if(bedrock_found)
		return "Bedrock with no visible ore inclusions."
	if(!site.is_outside() || istype(site, /turf/simulated/floor/exoplanet/concrete))
		return

	if(istype(site, /turf/simulated/floor/exoplanet/volcanic))
		return "Solidified volcanic rock."
	if(istype(site, /turf/simulated/floor/exoplanet/lava))
		return "Molten volcanic rock."
	if(istype(site, /turf/simulated/floor/exoplanet/chlorine_sand))
		return "Sand with a high chlorine content."
	if(istype(site, /turf/simulated/floor/exoplanet/water/shallow/chlorine_liquid))
		return "Liquid chlorine, silt, and plant matter."
	if(istype(site, /turf/simulated/floor/exoplanet/titan_water) || istype(site, /turf/simulated/floor/exoplanet/water))
		return "Surface water sample."
	if(istype(site, /turf/simulated/floor/exoplanet/ice) || istype(site, /turf/simulated/floor/exoplanet/snow))
		return "Water ice."
	if(istype(site, /turf/simulated/floor/exoplanet/grass))
		return "Soil, mineral particles, and plant matter."
	if(istype(site, /turf/simulated/floor/exoplanet/desert))
		return "Sand and mineral fragments."
	if(istype(site, /turf/simulated/floor/exoplanet/clouds))
		return "Aerosol from the cloud layer. No solid rock in the sample."
	if(istype(site, /turf/simulated/floor/exoplanet) || istype(site, /turf/simulated/floor/asteroid))
		return "Loose regolith. No ore inclusions detected."

/obj/machinery/planet_survey/gravity
	name = "field gravimeter"
	desc = "A standalone station that measures surface gravity. Secure it outdoors and use it with an empty hand."
	icon_state = "magnet_probe"
	deployed_icon_state = "magnet_probe_deployed"
	scanning_icon_state = "magnet_probe_active"
	reading_field = "gravity"
	reading_suffix = " g."
	var/list/counterweights
	var/required_load
	var/counterweight_bias

/obj/machinery/planet_survey/gravity/start_calibration()
	..()
	counterweights = list(3, 3)
	var/ideal_left = rand(1, SURVEY_COUNTERWEIGHT_LIMIT - 1)
	var/ideal_right = rand(1, SURVEY_COUNTERWEIGHT_LIMIT - 1)
	if(ideal_left == 3 && ideal_right == 3)
		ideal_right = 4
	required_load = ideal_left + ideal_right
	counterweight_bias = ideal_left - ideal_right

/obj/machinery/planet_survey/gravity/is_calibrated()
	return counterweights[1] + counterweights[2] == required_load && get_tilt() == 0

/obj/machinery/planet_survey/gravity/add_calibration_data(list/data)
	data["counterweights"] = counterweights.Copy()
	data["weight_limit"] = SURVEY_COUNTERWEIGHT_LIMIT
	data["load"] = counterweights[1] + counterweights[2]
	data["required_load"] = required_load
	data["tilt"] = get_tilt()

/obj/machinery/planet_survey/gravity/adjust_calibration(action, list/params)
	if(action != "set_weight")
		return FALSE
	var/side = text2num(params["side"])
	var/change = text2num(params["change"])
	if((side != 1 && side != 2) || (change != -1 && change != 1))
		return FALSE
	counterweights[side] = clamp(counterweights[side] + change, 0, SURVEY_COUNTERWEIGHT_LIMIT)
	return TRUE

/obj/machinery/planet_survey/gravity/proc/get_tilt()
	return counterweights[1] - counterweights[2] - counterweight_bias

/obj/machinery/planet_survey/gravity/sample(turf/site, obj/overmap/visitable/sector/exoplanet/planet)
	if(site.is_outside())
		return planet.surface_gravity

#undef SURVEY_PROBE_CELL_COUNT
#undef SURVEY_PROBE_GRID_SIZE
#undef SURVEY_COUNTERWEIGHT_LIMIT
#undef SURVEY_SPECTRAL_CHANNELS
