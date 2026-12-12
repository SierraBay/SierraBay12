/obj/overmap/visitable/sector/exoplanet/bulging
	name = "bulging exoplanet"
	desc = "An exoplanet with cliffs."
	color = "#4b2e2e"
	planetary_area = /area/exoplanet/bulging
	features_budget = 6
	has_trees = FALSE

	map_generators = list(/datum/random_map/noise/terrain/stoney)

/area/exoplanet/bulging
	name = "\improper Planetary surface"
	ambience = list('sound/effects/wind/wind_2_1.ogg','sound/effects/wind/wind_2_2.ogg','sound/effects/wind/wind_3_1.ogg','sound/effects/wind/wind_4_1.ogg','sound/effects/wind/wind_4_2.ogg','sound/effects/wind/wind_5_1.ogg')
	base_turf = /turf/simulated/terrain/stone


/datum/random_map/noise/terrain/stoney
	terrain_turf = /turf/simulated/terrain/stone

/turf/simulated/terrain/stone
	name = "stone floor"
	icon = 'mods/terrain/icons/stone_turfs.dmi'
