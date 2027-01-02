/datum/pipeline
	var/datum/gas_mixture/air

	var/list/obj/machinery/atmospherics/pipe/members = list()
	var/list/obj/machinery/atmospherics/pipe/edges = list() //Used for building networks

	var/datum/pipe_network/network
	// Leaking nodes
	var/list/leaks = list()

	var/maximum_pressure = 0
	var/list/obj/machinery/atmospherics/pipe/simple/heat_exchanging/idle_heat_pipes // [SIERRA-ADD]

/datum/pipeline/New()
	START_PROCESSING(SSprocessing, src)

/datum/pipeline/Destroy()
	wake_idle_heat_pipes() // [SIERRA-ADD] - Requeue sleepers before invalidating their parent.
	STOP_PROCESSING(SSprocessing, src)
	QDEL_NULL(network)

	if(air && air.volume)
		temporarily_store_air()
		QDEL_NULL(air)
	for(var/obj/machinery/atmospherics/pipe/P in members)
		P.parent = null
	leaks?.Cut()
	members?.Cut()
	edges?.Cut()
	. = ..()

// [SIERRA-ADD]
/datum/pipeline/proc/wake_idle_heat_pipes()
	for (var/i = length(idle_heat_pipes) to 1 step -1)
		var/obj/machinery/atmospherics/pipe/simple/heat_exchanging/pipe = idle_heat_pipes[i]
		pipe.wake_heat_processing()
// [/SIERRA-ADD]

/datum/pipeline/Process()//This use to be called called from the pipe networks
	//Check to see if pressure is within acceptable limits
	var/pressure = air.return_pressure()
	if(pressure > maximum_pressure)
		for(var/obj/machinery/atmospherics/pipe/member in members)
			if(!member.check_pressure(pressure))
				members.Remove(member)
				break //Only delete 1 pipe per process

/datum/pipeline/proc/temporarily_store_air()
	//Update individual gas_mixtures by volume ratio

	for(var/obj/machinery/atmospherics/pipe/member in members)
		member.air_temporary = new
		member.air_temporary.copy_from(air)
		member.air_temporary.volume = member.volume
		member.air_temporary.multiply(member.volume / air.volume)

/datum/pipeline/proc/build_pipeline(obj/machinery/atmospherics/pipe/base)
	var/list/possible_expansions = list(base)
	members = list(base)
	edges = list()

	var/volume = base.volume
	base.parent = src
	maximum_pressure = base.maximum_pressure

	if(base.air_temporary)
		air = base.air_temporary
		base.air_temporary = null
	else
		air = new

	if(base.leaking)
		leaks |= base

	while(length(possible_expansions)>0)
		for(var/obj/machinery/atmospherics/pipe/borderline in possible_expansions)

			var/list/result = borderline.pipeline_expansion()
			var/edge_check = length(result)

			if(length(result)>0)
				for(var/obj/machinery/atmospherics/pipe/item in result)
					if(item.in_stasis)
						continue
					if(!members.Find(item))
						members += item
						possible_expansions += item

						volume += item.volume
						item.parent = src

						maximum_pressure = min(maximum_pressure, item.maximum_pressure)

						if(item.air_temporary)
							air.merge(item.air_temporary)

						if(item.leaking)
							leaks |= item

					edge_check--

			if(edge_check>0)
				edges += borderline

			possible_expansions -= borderline

	air.volume = volume

/datum/pipeline/proc/network_expand(datum/pipe_network/new_network, obj/machinery/atmospherics/pipe/reference)

	if(new_network.line_members.Find(src))
		return 0

	new_network.line_members += src

	network = new_network
	network.leaks |= leaks

	for(var/obj/machinery/atmospherics/pipe/edge in edges)
		for(var/obj/machinery/atmospherics/result in edge.pipeline_expansion())
			if(!istype(result,/obj/machinery/atmospherics/pipe) && (result!=reference))
				result.network_expand(new_network, edge)


	return 1

/datum/pipeline/proc/return_network(obj/machinery/atmospherics/reference)
	if(!network)
		network = new /datum/pipe_network()
		network.build_network(src, null)
			//technically passing these parameters should not be allowed
			//however pipe_network.build_network(..) and pipeline.network_extend(...)
			//		were setup to properly handle this case

	return network

/datum/pipeline/proc/mingle_with_turf(turf/simulated/target, mingle_volume)
	if(!air || !air.volume || !mingle_volume || !target)
		return

	// [SIERRA-EDIT] - Skip allocation, zone churn, and network dirtying when already equalized.
	var/is_zoned = istype(target) && target.zone && !target.zone.invalid
	var/datum/gas_mixture/turf_air
	if(is_zoned)
		if(gas_mixtures_equalized(air, target.zone.air, CELL_VOLUME))
			return
	else
		turf_air = target.return_air()
		if(!turf_air)
			return
		if(turf_air.group_multiplier == 1 && gas_mixtures_equalized(air, turf_air, turf_air.volume))
			return

	var/datum/gas_mixture/air_sample = air.remove_ratio(mingle_volume/air.volume)
	if(!air_sample)
		return
	air_sample.volume = mingle_volume

	var/changed = FALSE
	if(is_zoned)
		//Have to consider preservation of group statuses
		var/datum/gas_mixture/turf_copy = new(CELL_VOLUME, target.zone.air.temperature, 1)

		turf_copy.copy_from(target.zone.air)
		turf_copy.group_multiplier = 1
		turf_copy.volume = CELL_VOLUME

		changed = equalize_gases(list(air_sample, turf_copy))
		air.merge(air_sample)

		if(changed)
			for(var/g in (turf_copy.gas | target.zone.air.gas))
				var/delta = (turf_copy.gas[g] || 0) - (target.zone.air.gas[g] || 0)
				if(delta != 0)
					target.zone.air.adjust_gas_temp(g, delta, turf_copy.temperature, update = 0)

			target.zone.air.update_values()
			SSair.mark_zone_update(target.zone)

	else
		changed = equalize_gases(list(air_sample, turf_air))
		air.merge(air_sample)
		//turf_air already modified by equalize_gases()

	if(changed && network)
		network.update = 1
	// [/SIERRA-EDIT]

/datum/pipeline/proc/temperature_interact(turf/target, share_volume, thermal_conductivity)
	var/total_heat_capacity = air.heat_capacity()
	var/partial_heat_capacity = total_heat_capacity*(share_volume/air.volume)

	if(istype(target, /turf/simulated))
		var/turf/simulated/modeled_location = target

		if(modeled_location.blocks_air)

			if((modeled_location.heat_capacity>0) && (partial_heat_capacity>0))
				var/delta_temperature = air.temperature - modeled_location.temperature

				var/heat = thermal_conductivity*delta_temperature* \
					(partial_heat_capacity*modeled_location.heat_capacity/(partial_heat_capacity+modeled_location.heat_capacity))

				air.temperature -= heat/total_heat_capacity
				modeled_location.temperature += heat/modeled_location.heat_capacity

		else if (SHOULD_PARTICIPATE_IN_ZONES(target))
			var/delta_temperature = 0
			var/sharer_heat_capacity = 0

			if(modeled_location.zone)
				delta_temperature = (air.temperature - modeled_location.zone.air.temperature)
				sharer_heat_capacity = modeled_location.zone.air.heat_capacity()
			else
				delta_temperature = (air.temperature - modeled_location.air.temperature)
				sharer_heat_capacity = modeled_location.air.heat_capacity()

			var/self_temperature_delta = 0
			var/sharer_temperature_delta = 0

			if((sharer_heat_capacity>0) && (partial_heat_capacity>0))
				var/heat = thermal_conductivity*delta_temperature* \
					(partial_heat_capacity*sharer_heat_capacity/(partial_heat_capacity+sharer_heat_capacity))

				self_temperature_delta = -heat/total_heat_capacity
				sharer_temperature_delta = heat/sharer_heat_capacity
			else
				return 1

			air.temperature += self_temperature_delta

			if(modeled_location.zone)
				modeled_location.zone.air.temperature += sharer_temperature_delta
				SSair.mark_zone_update(modeled_location.zone)
			else
				modeled_location.air.temperature += sharer_temperature_delta


	else
		if((target.heat_capacity>0) && (partial_heat_capacity>0))
			var/delta_temperature = air.temperature - target.temperature

			var/heat = thermal_conductivity*delta_temperature* \
				(partial_heat_capacity*target.heat_capacity/(partial_heat_capacity+target.heat_capacity))

			air.temperature -= heat/total_heat_capacity
	if(network)
		network.update = 1

// Gain heat from sunlight on the exposed area, then lose heat to space.
#define THERMAL_RADIATION(temperature, surface, exposed_ratio, conductivity) \
	(AVERAGE_SOLAR_RADIATION * ((exposed_ratio) * (surface)) * (conductivity) \
	- (surface) * STEFAN_BOLTZMANN_CONSTANT * (conductivity) * ((temperature) - COSMIC_RADIATION_TEMPERATURE) ** 4)

//surface must be the surface area in m^2
/datum/pipeline/proc/radiate_heat_to_space(surface, thermal_conductivity)
	var/datum/gas_mixture/mixture = air
	var/gas_density = mixture.total_moles/mixture.volume
	thermal_conductivity *= min(gas_density / ( RADIATOR_OPTIMUM_PRESSURE/(R_IDEAL_GAS_EQUATION*GAS_CRITICAL_TEMPERATURE) ), 1) //mult by density ratio

	var/heat_gain = THERMAL_RADIATION(mixture.temperature, surface, RADIATOR_EXPOSED_SURFACE_AREA_RATIO, thermal_conductivity)

	mixture.add_thermal_energy(heat_gain)
	if(network)
		network.update = 1

//Returns the amount of heat gained while in space due to thermal radiation (usually a negative value)
//surface - the surface area in m^2
//exposed_surface_ratio - the proportion of the surface that is exposed to sunlight
//thermal_conductivity - a multipler on the heat transfer rate. See OPEN_HEAT_TRANSFER_COEFFICIENT and friends
/proc/get_thermal_radiation(surface_temperature, surface, exposed_surface_ratio, thermal_conductivity)
	return THERMAL_RADIATION(surface_temperature, surface, exposed_surface_ratio, thermal_conductivity)

#undef THERMAL_RADIATION
