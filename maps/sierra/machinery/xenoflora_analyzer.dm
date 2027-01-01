/obj/machinery/xenoflora_analyzer
	name = "xenoflora analyzer"
	desc = "A laboratory station that analyzes tagged field samples and publishes the results to Planetary Survey."
	icon = 'icons/obj/machines/forensics/microscope.dmi'
	icon_state = "microscope"
	anchored = TRUE
	density = TRUE
	init_flags = 0
	idle_power_usage = 20
	active_power_usage = 150
	interact_offline = TRUE
	req_access = list(access_xenobiology)
	var/analyzing = FALSE

/obj/machinery/xenoflora_analyzer/Destroy()
	var/obj/item/planetary_flora_vial/vial = locate() in src
	vial?.dropInto(loc)
	return ..()

/obj/machinery/xenoflora_analyzer/use_tool(obj/item/tool, mob/living/user, list/click_params)
	var/obj/item/planetary_flora_vial/vial = tool
	if(!istype(vial))
		return ..()
	if(!CanPhysicallyInteract(user))
		return TRUE
	if(!vial.sample)
		to_chat(user, SPAN_WARNING("The vial is empty."))
		return TRUE
	if(locate(/obj/item/planetary_flora_vial) in src)
		to_chat(user, SPAN_WARNING("A vial is already loaded."))
		return TRUE
	if(user.unEquip(vial, src))
		to_chat(user, SPAN_NOTICE("You load the sealed sample into the analyzer."))
		tgui_interact(user)
	return TRUE

/obj/machinery/xenoflora_analyzer/physical_attack_hand(mob/user)
	if(..())
		return TRUE
	tgui_interact(user)
	return TRUE

/obj/machinery/xenoflora_analyzer/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/xenoflora_analyzer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "XenofloraAnalyzer", name)
		ui.open()

/obj/machinery/xenoflora_analyzer/tgui_data(mob/user)
	var/obj/item/planetary_flora_vial/vial = locate() in src
	var/datum/planetary_flora_sample/sample = vial?.sample
	return list(
		"operational" = !inoperable(),
		"authorized" = allowed(user),
		"connected" = has_ntnet_connection(),
		"analyzing" = analyzing,
		"sample" = sample?.get_site_data(),
		"planet" = sample?.planet?.name,
		"known_planet" = sample?.planet && (sample.planet in GLOB.known_overmap_sectors),
		"recorded" = sample?.is_recorded(),
		"report" = sample?.analyzed ? sample.get_report() : null
	)

/obj/machinery/xenoflora_analyzer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE
	var/mob/user = ui.user
	var/obj/item/planetary_flora_vial/vial = locate() in src
	var/datum/planetary_flora_sample/sample = vial?.sample
	if(!vial || analyzing || !CanPhysicallyInteract(user))
		return FALSE
	if(action == "eject")
		if(sample?.is_recorded())
			vial.clear_sample()
		vial.dropInto(loc)
		user.put_in_hands(vial)
		return TRUE
	if(!sample || inoperable() || !allowed(user))
		return FALSE
	switch(action)
		if("analyze")
			if(!sample.analyzed && !sample.is_recorded())
				analyze_sample(user, vial, sample)
			return TRUE
		if("publish")
			if(!has_ntnet_connection() || !sample.publish())
				return FALSE
			to_chat(user, SPAN_NOTICE("The xenoflora report for [sample.planet.name] was published to Planetary Survey."))
			return TRUE
	return FALSE

/obj/machinery/xenoflora_analyzer/proc/analyze_sample(mob/user, obj/item/planetary_flora_vial/vial, datum/planetary_flora_sample/sample)
	analyzing = TRUE
	update_use_power(POWER_USE_ACTIVE)
	SStgui.update_uis(src)
	var/completed = do_after(user, 5 SECONDS, src, DO_PUBLIC_UNIQUE)
	if(QDELETED(src))
		return
	analyzing = FALSE
	update_use_power(POWER_USE_IDLE)
	if(completed && !QDELETED(vial) && vial.loc == src && vial.sample == sample && !inoperable() && CanPhysicallyInteract(user) && allowed(user))
		sample.analyzed = TRUE
		to_chat(user, SPAN_NOTICE("Analysis complete. The sample report is ready to publish."))

/obj/machinery/xenoflora_analyzer/proc/has_ntnet_connection()
	return (z in GLOB.using_map.station_levels) && ntnet_global?.check_function()
