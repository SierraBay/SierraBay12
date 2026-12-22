#define PLANET_SURVEY_GRANT 750

/obj/overmap/visitable/sector/exoplanet
	var/datum/planet_survey/planet_survey

/datum/planet_survey
	var/atmosphere
	var/surface
	var/gravity
	var/grant_paid = FALSE

/datum/planet_survey/proc/is_complete()
	return atmosphere && surface && isnum(gravity)

/datum/computer_file/program/planet_survey
	filename = "planetsurvey"
	filedesc = "Planetary Survey"
	extended_desc = "Tracks field readings, survey objectives, and expedition department grants."
	category = PROG_MONITOR
	required_access = access_explorer
	usage_flags = PROGRAM_CONSOLE | PROGRAM_LAPTOP | PROGRAM_TABLET | PROGRAM_PDA
	program_menu_icon = "search"
	size = 4
	nanomodule_path = /datum/nano_module/program/planet_survey

/datum/nano_module/program/planet_survey
	name = "Planetary Survey"

/datum/nano_module/program/planet_survey/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	var/list/data = program.get_header_data()
	data["grant"] = PLANET_SURVEY_GRANT
	data["connected"] = program.computer.get_ntnet_status()
	data["authorized"] = program.can_run(user)
	var/list/planets = list()
	if(data["connected"] && data["authorized"])
		for(var/obj/overmap/visitable/sector/exoplanet/planet in GLOB.known_overmap_sectors)
			var/datum/planet_survey/survey = planet.planet_survey
			planets += list(list(
				"name" = planet.name,
				"coordinates" = "[planet.x], [planet.y]",
				"ref" = "\ref[planet]",
				"atmosphere" = survey?.atmosphere,
				"surface" = survey?.surface,
				"gravity" = survey?.gravity,
				"complete" = survey?.is_complete(),
				"grant_paid" = survey?.grant_paid
			))
	data["planets"] = planets

	ui = SSnano.try_update_ui(user, src, ui_key, ui, data, force_open)
	if(!ui)
		ui = new(user, src, ui_key, "planet_survey.tmpl", name, 550, 530)
		ui.set_initial_data(data)
		ui.set_auto_update(1)
		ui.open()

/datum/nano_module/program/planet_survey/Topic(href, href_list)
	if(..())
		return TOPIC_HANDLED
	if(program.program_state != PROGRAM_STATE_ACTIVE || !can_still_topic() || !program.can_run(usr, TRUE))
		return TOPIC_NOACTION
	if(!program.computer.get_ntnet_status())
		return TOPIC_REFRESH

	if(href_list["survey_upload"])
		var/count = 0
		for(var/obj/machinery/planet_survey/sensor in range(1, usr))
			if(isturf(sensor.loc) && CanPhysicallyInteractWith(usr, sensor))
				count += sensor.upload_readings()
		if(count)
			to_chat(usr, SPAN_NOTICE("Uploaded [count] new reading\s to the survey log."))
		else
			to_chat(usr, SPAN_NOTICE("No new readings are available from nearby operational stations."))
		return TOPIC_REFRESH

	if(href_list["survey_claim"])
		var/obj/overmap/visitable/sector/exoplanet/planet = locate(href_list["survey_claim"])
		if(!istype(planet) || !(planet in GLOB.known_overmap_sectors))
			return TOPIC_NOACTION
		var/datum/planet_survey/survey = planet.planet_survey
		if(!survey?.is_complete() || survey.grant_paid)
			return TOPIC_REFRESH

		var/datum/money_account/account = department_accounts["Exploration"]
		if(account?.deposit(PLANET_SURVEY_GRANT, "Survey grant for [planet.name]", name))
			survey.grant_paid = TRUE
			to_chat(usr, SPAN_NOTICE("The expedition department received [PLANET_SURVEY_GRANT] thalers."))
		else
			to_chat(usr, SPAN_WARNING("The expedition department account is unavailable. Try claiming the grant later."))
		return TOPIC_REFRESH

	return TOPIC_NOACTION

#undef PLANET_SURVEY_GRANT
