/obj/overmap/visitable/sector/exoplanet/bulging
	name = "Dwarf exoplanet"
	desc = "An exoplanet with rock surface."
	color = "#4b2e2e"
	planetary_area = /area/exoplanet/bulging
	features_budget = 6
	has_trees = FALSE
	ruin_tags_blacklist = RUIN_CHUDO_ANOMALIES|RUIN_HOT_ANOMALIES|RUIN_ELECTRA_ANOMALIES|RUIN_GRAVI_ANOMALIES
	map_generators = list(/datum/random_map/noise/exoplanet/terrain/stoney)


/area/exoplanet/bulging
	name = "\improper Planetary surface"
	ambience = list('sound/effects/wind/wind_2_1.ogg','sound/effects/wind/wind_2_2.ogg','sound/effects/wind/wind_3_1.ogg','sound/effects/wind/wind_4_1.ogg','sound/effects/wind/wind_4_2.ogg','sound/effects/wind/wind_5_1.ogg')
	base_turf = /turf/simulated/terrain/stone


/datum/random_map/noise/exoplanet/terrain/stoney
	land_type = /turf/simulated/terrain/stone

/turf/simulated/terrain/stone
	name = "stone floor"
	icon = 'mods/terrain/icons/stone_turfs.dmi'
