
/obj/machinery/atmospherics/pipe/simple/heat_exchanging
	icon = 'icons/atmos/heat.dmi'
	icon_state = "intact"
	pipe_icon = "hepipe"
	color = "#404040"
	level = ATOM_LEVEL_OVER_TILE
	connect_types = CONNECT_TYPE_HE
	var/initialize_directions_he
	var/surface = 2	//surface area in m^2
	var/icon_temperature = T20C //stop small changes in temperature causing an icon refresh
	var/datum/pipeline/idle_heat_pipeline // [SIERRA-ADD]
	build_icon_state = "he"

	minimum_temperature_difference = 20
	thermal_conductivity = OPEN_HEAT_TRANSFER_COEFFICIENT

	maximum_pressure = 360*ONE_ATMOSPHERE
	fatigue_pressure = 300*ONE_ATMOSPHERE
	alert_pressure = 360*ONE_ATMOSPHERE

	can_buckle = TRUE
	buckle_stance = BUCKLE_FORCE_PRONE

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/Initialize()
	. = ..()
	color = "#404040" //we don't make use of the fancy overlay system for colours, use this to set the default.

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/set_dir(new_dir)
	..()
	initialize_directions_he = initialize_directions	// The auto-detection from /pipe is good enough for a simple HE pipe

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/atmos_init()
	..()
	var/node1_dir
	var/node2_dir

	for(var/direction in GLOB.cardinal)
		if(direction&initialize_directions_he)
			if (!node1_dir)
				node1_dir = direction
			else if (!node2_dir)
				node2_dir = direction

	for(var/obj/machinery/atmospherics/pipe/simple/heat_exchanging/target in get_step(src,node1_dir))
		if(target.initialize_directions_he & get_dir(target,src))
			node1 = target
			break
	for(var/obj/machinery/atmospherics/pipe/simple/heat_exchanging/target in get_step(src,node2_dir))
		if(target.initialize_directions_he & get_dir(target,src))
			node2 = target
			break
	if(!node1 && !node2)
		qdel(src)
		return

	update_icon()

// [SIERRA-ADD] - Park empty space radiators on their shared pipeline.
/obj/machinery/atmospherics/pipe/simple/heat_exchanging/proc/park_heat_processing()
	idle_heat_pipeline = parent
	if (!length(parent.idle_heat_pipes))
		LAZYADD(SSmachines.idle_heat_pipelines, parent)
	LAZYADD(parent.idle_heat_pipes, src)
	RegisterSignal(src, COMSIG_MOVABLE_MOVED, PROC_REF(wake_heat_processing))

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/proc/clear_idle_heat_processing()
	if (!idle_heat_pipeline)
		return
	LAZYREMOVE(idle_heat_pipeline.idle_heat_pipes, src)
	if (!length(idle_heat_pipeline.idle_heat_pipes))
		LAZYREMOVE(SSmachines.idle_heat_pipelines, idle_heat_pipeline)
	UnregisterSignal(src, COMSIG_MOVABLE_MOVED)
	idle_heat_pipeline = null

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/proc/wake_heat_processing()
	SIGNAL_HANDLER
	clear_idle_heat_processing()
	if (!QDELETED(src))
		START_PROCESSING_MACHINE(src, MACHINERY_PROCESS_SELF)

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/post_buckle_mob(mob/living/target)
	. = ..()
	if (idle_heat_pipeline && buckled_mob)
		wake_heat_processing()

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/set_leaking(new_leaking)
	if (idle_heat_pipeline && new_leaking)
		wake_heat_processing()
	return ..()

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/Destroy()
	clear_idle_heat_processing()
	return ..()
// [/SIERRA-ADD]

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/Process()
	var/datum/pipeline/pipeline = parent
	if(!pipeline)
		..()
	else
		var/datum/gas_mixture/pipe_air = pipeline.air
		// [SIERRA-EDIT] - Skip space blackbody radiation for empty pipes.
		var/turf/simulated/location = loc
		if(istype(location, /turf/space))
			if(pipe_air.total_moles > 0)
				pipeline.radiate_heat_to_space(surface, 1)
			else if (!buckled_mob && !leaking && icon_temperature <= 500 && pipe_air.temperature <= 500)
				park_heat_processing()
				return PROCESS_KILL
		else if(istype(location))
			var/environment_temperature = 0
			if(location.blocks_air)
				environment_temperature = location.temperature
			else
				var/datum/gas_mixture/environment = location.return_air()
				environment_temperature = environment.temperature
			if(abs(environment_temperature-pipe_air.temperature) > minimum_temperature_difference)
				pipeline.temperature_interact(location, volume, thermal_conductivity)
		// [/SIERRA-EDIT]

		if(buckled_mob)
			var/hc = pipe_air.heat_capacity()
			var/avg_temp = (pipe_air.temperature * hc + buckled_mob.bodytemperature * 3500) / (hc + 3500)
			if(parent.network && pipe_air.temperature != avg_temp) // [SIERRA-ADD]
				parent.network.update = 1
			pipe_air.temperature = avg_temp
			buckled_mob.bodytemperature = avg_temp

			var/heat_limit = 1000

			var/mob/living/carbon/human/H = buckled_mob
			if(istype(H) && H.species)
				heat_limit = H.species.heat_level_3

			if(pipe_air.temperature > heat_limit + 1)
				buckled_mob.apply_damage(4 * log(pipe_air.temperature - heat_limit), DAMAGE_BURN, BP_CHEST, used_weapon = "Excessive Heat")

		//fancy radiation glowing
		if(pipe_air.temperature && (icon_temperature > 500 || pipe_air.temperature > 500)) //start glowing at 500K
			if(abs(pipe_air.temperature - icon_temperature) > 10)
				icon_temperature = pipe_air.temperature

				var/h_r = heat2color_r(icon_temperature)
				var/h_g = heat2color_g(icon_temperature)
				var/h_b = heat2color_b(icon_temperature)

				if(icon_temperature < 2000) //scale up overlay until 2000K
					var/scale = (icon_temperature - 500) / 1500
					h_r = 64 + (h_r - 64)*scale
					h_g = 64 + (h_g - 64)*scale
					h_b = 64 + (h_b - 64)*scale

				animate(src, color = rgb(h_r, h_g, h_b), time = 20, easing = SINE_EASING)




/obj/machinery/atmospherics/pipe/simple/heat_exchanging/junction
	icon = 'icons/atmos/junction.dmi'
	icon_state = "intact"
	pipe_icon = "hejunction"
	connect_types = CONNECT_TYPE_REGULAR|CONNECT_TYPE_HE|CONNECT_TYPE_FUEL
	build_icon_state = "junction"

// Doubling up on initialize_directions is necessary to allow HE pipes to connect
/obj/machinery/atmospherics/pipe/simple/heat_exchanging/junction/set_dir(new_dir)
	..()
	initialize_directions_he = dir

/obj/machinery/atmospherics/pipe/simple/heat_exchanging/junction/atmos_init()
	..()
	// Only check back side for normal pipes
	for(var/obj/machinery/atmospherics/target in get_step(src,GLOB.flip_dir[src.dir]))
		if(target.initialize_directions & get_dir(target,src))
			// Snowflake check; keeps back from connecting to HE pipes
			if(!istype(target,/obj/machinery/atmospherics/pipe/simple/heat_exchanging))
				node1 = target
				break
	// Only check front side for HE pipes
	for(var/obj/machinery/atmospherics/pipe/simple/heat_exchanging/target in get_step(src,initialize_directions_he))
		if(target.initialize_directions_he & get_dir(target,src))
			node2 = target
			break

	if(!node1 && !node2)
		qdel(src)
		return

	update_icon()
