/datum/planetary_flora_sample
	var/obj/overmap/visitable/sector/exoplanet/planet
	var/id
	var/species
	var/terrain
	var/coordinates
	var/growth_form
	var/endurance
	var/bioluminescent
	var/analyzed = FALSE

/datum/planetary_flora_sample/New(obj/overmap/visitable/sector/exoplanet/source_planet, datum/seed/seed, turf/site)
	..()
	planet = source_planet
	id = "[TGUI_REF(seed)]-[site.type]"
	species = seed.display_name
	terrain = site.name
	coordinates = "[site.x], [site.y]"
	growth_form = seed.get_trait(TRAIT_LARGE) ? "Tree" : "Ground flora"
	endurance = seed.get_trait(TRAIT_ENDURANCE)
	bioluminescent = !!seed.get_trait(TRAIT_BIOLUM)

/datum/planetary_flora_sample/proc/is_recorded()
	var/list/reports = planet?.planet_survey?.flora_reports
	return !!reports?[id]

/datum/planetary_flora_sample/proc/get_site_data()
	return list(
		"id" = id,
		"species" = species,
		"terrain" = terrain,
		"coordinates" = coordinates
	)

/datum/planetary_flora_sample/proc/get_report()
	var/list/report = get_site_data()
	report["growth_form"] = growth_form
	report["endurance"] = endurance
	report["bioluminescent"] = bioluminescent
	return report

/datum/planetary_flora_sample/proc/publish()
	if(!analyzed || QDELETED(planet) || !(planet in GLOB.known_overmap_sectors) || is_recorded())
		return FALSE
	var/datum/planet_survey/survey = planet.get_or_create_survey()
	LAZYSET(survey.flora_reports, id, get_report())
	return TRUE

/obj/item/planetary_flora_vial
	name = "xenoflora sampling vial"
	desc = "A reusable specimen vial with a survey tag. Use it on a wild plant to collect a sample for the Xenoflora Lab."
	icon = 'icons/obj/chemical_storage.dmi'
	icon_state = "vial"
	w_class = ITEM_SIZE_TINY
	matter = list(MATERIAL_GLASS = 250)
	var/datum/planetary_flora_sample/sample

/obj/item/planetary_flora_vial/Destroy()
	QDEL_NULL(sample)
	return ..()

/obj/item/planetary_flora_vial/examine(mob/user, distance)
	. = ..()
	if(sample)
		to_chat(user, SPAN_NOTICE("Sealed sample of [sample.species] from [sample.planet?.name], [sample.terrain] ([sample.coordinates])."))

/obj/item/planetary_flora_vial/afterattack(atom/target, mob/user, proximity_flag, click_parameters)
	. = ..()
	var/obj/machinery/portable_atmospherics/hydroponics/plant = target
	if(!proximity_flag || !istype(plant))
		return
	if(sample)
		to_chat(user, SPAN_WARNING("The vial already contains a sample."))
		return
	var/obj/overmap/visitable/sector/exoplanet/planet = get_collection_planet(plant)
	if(!planet)
		to_chat(user, SPAN_WARNING("Collect samples from wild native plants on an exoplanet's surface."))
		return
	var/turf/site = plant.loc
	var/datum/seed/seed = plant.seed
	if(!do_after(user, 2 SECONDS, plant, DO_PUBLIC_UNIQUE))
		return
	if(QDELETED(src) || QDELETED(plant) || sample || user.get_active_hand() != src || !CanPhysicallyInteractWith(user, plant))
		return
	if(plant.loc != site || plant.seed != seed || get_collection_planet(plant) != planet)
		return
	sample = new(planet, seed, site)
	SetName("xenoflora sample ([sample.species])")
	to_chat(user, SPAN_NOTICE("You seal a sample of [sample.species] and attach its survey tag."))

/obj/item/planetary_flora_vial/proc/get_collection_planet(obj/machinery/portable_atmospherics/hydroponics/plant)
	if(!istype(plant, /obj/machinery/portable_atmospherics/hydroponics/soil/invisible) || !plant.seed || plant.dead)
		return
	var/turf/site = plant.loc
	if(!istype(site) || !site.is_outside() || (get_area(site) in SSshuttle.shuttle_areas))
		return
	var/obj/overmap/visitable/sector/exoplanet/planet = map_sectors["[site.z]"]
	if(istype(planet) && ((plant.seed in planet.small_flora_types) || (plant.seed in planet.big_flora_types)))
		return planet

/obj/item/planetary_flora_vial/proc/clear_sample()
	QDEL_NULL(sample)
	SetName(initial(name))

/obj/item/storage/box/xenoflora_vials
	name = "box of xenoflora sampling vials"
	desc = "A set of tagged specimen vials for field expeditions."
	icon_state = "beaker"
	startswith = list(/obj/item/planetary_flora_vial = 6)
