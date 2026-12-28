#define PLANET_VINE_DISTANCE 3
#define PLANET_VINE_CHILDREN 6

/obj/overmap/visitable/sector/exoplanet/update_biome() // Без этого adapt_seed() не вызывался бы ни для одного растения
	seeds |= small_flora_types
	seeds |= big_flora_types
	..()

/datum/seed/proc/is_native_to(turf/location)
	if (!location)
		return FALSE
	var/obj/overmap/visitable/sector/exoplanet/planet = map_sectors["[location.z]"]
	return istype(planet) && (src in planet.seeds)

/datum/seed/handle_environment(turf/current_turf, datum/gas_mixture/environment, light_supplied, check_only)
	. = ..()
	if (. < 100 && is_native_to(current_turf))
		return 0

/obj/machinery/portable_atmospherics/hydroponics/soil/invisible/Process()
	if (seed?.is_native_to(get_turf(src)))
		waterlevel = 100
		nutrilevel = 10
		weedlevel = 0
		pestlevel = 0
	return ..()

/obj/machinery/portable_atmospherics/hydroponics/soil/invisible/mutate(severity)
	if (seed?.is_native_to(get_turf(src)))
		if (seed.get_trait(TRAIT_IMMUTABLE) < 0)
			return
		// датум семени общий на всю планету а мутировать должен только этот куст
		seed = seed.diverge()
	..()

/obj/vine/proc/on_exoplanet()
	return istype(map_sectors["[z]"], /obj/overmap/visitable/sector/exoplanet)

/obj/vine/Initialize(mapload, datum/seed/newseed, obj/vine/newparent, start_matured = 0)
	. = ..()
	if (on_exoplanet())
		spread_distance = min(spread_distance, PLANET_VINE_DISTANCE)
		possible_children = min(possible_children, PLANET_VINE_CHILDREN)

/obj/vine/get_neighbors()
	if (parent && !parent.possible_children && on_exoplanet())
		return list()
	return ..()

#undef PLANET_VINE_DISTANCE
#undef PLANET_VINE_CHILDREN
