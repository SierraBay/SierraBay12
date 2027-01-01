#define PLANET_SURVEY_GRANT 750
#define PLANET_SURVEY_FLORA_TARGET 2

/obj/overmap/visitable/sector/exoplanet
	var/datum/planet_survey/planet_survey

/obj/overmap/visitable/sector/exoplanet/proc/get_or_create_survey()
	if(!planet_survey)
		planet_survey = new
	return planet_survey

/datum/planet_survey
	var/atmosphere
	var/surface
	var/gravity
	var/grant_paid = FALSE
	/// Published flora reports indexed by native species and terrain type.
	var/list/flora_reports

/datum/planet_survey/proc/is_complete()
	return atmosphere && surface && isnum(gravity)

/datum/computer_file/program/planet_survey
	filename = "planetsurvey"
	filedesc = "Planetary Survey"
	extended_desc = "Tracks field readings, xenoflora reports, survey objectives, and expedition department grants."
	category = PROG_MONITOR
	required_access = access_explorer
	usage_flags = PROGRAM_CONSOLE | PROGRAM_LAPTOP | PROGRAM_TABLET | PROGRAM_PDA
	program_menu_icon = "search"
	size = 4

/datum/computer_file/program/planet_survey/can_run(mob/living/user, loud = FALSE, access_to_check)
	if(access_to_check)
		return ..()
	return ..(user, FALSE) || ..(user, loud, access_xenobiology)

/datum/computer_file/program/planet_survey/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	if(..())
		tgui_interact(user)

/datum/computer_file/program/planet_survey/tgui_host(mob/user)
	return nano_host()

/datum/computer_file/program/planet_survey/tgui_status(mob/user, datum/tgui_state/state)
	if(!computer || !user?.client || program_state != PROGRAM_STATE_ACTIVE)
		return STATUS_CLOSE
	return computer.CanUseTopic(user)

/datum/computer_file/program/planet_survey/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PlanetarySurvey", filedesc)
		ui.open()

/datum/computer_file/program/planet_survey/tgui_close(mob/user)
	if(program_state == PROGRAM_STATE_ACTIVE)
		computer?.window_closed(src, user)

/datum/computer_file/program/planet_survey/on_shutdown(forced)
	. = ..()
	SStgui.close_uis(src)

/datum/computer_file/program/planet_survey/tgui_data(mob/user)
	var/list/data = list(
		"grant" = PLANET_SURVEY_GRANT,
		"connected" = computer?.get_ntnet_status(),
		"authorized" = can_run(user),
		"can_manage_survey" = can_run(user, access_to_check = access_explorer),
		"can_shutdown" = computer?.active_program == src
	)
	var/list/planets = list()
	if(data["connected"] && data["authorized"])
		for(var/obj/overmap/visitable/sector/exoplanet/planet in GLOB.known_overmap_sectors)
			var/datum/planet_survey/survey = planet.planet_survey
			var/list/flora_reports = list()
			for(var/id in survey?.flora_reports)
				flora_reports += list(survey.flora_reports[id])
			planets += list(list(
				"name" = planet.name,
				"coordinates" = "[planet.x], [planet.y]",
				"ref" = TGUI_REF(planet),
				"atmosphere" = survey?.atmosphere,
				"surface" = survey?.surface,
				"gravity" = survey?.gravity,
				"complete" = survey?.is_complete(),
				"grant_paid" = survey?.grant_paid,
				"flora_target" = (length(planet.small_flora_types) || length(planet.big_flora_types)) ? PLANET_SURVEY_FLORA_TARGET : 0,
				"flora_reports" = flora_reports
			))
	data["planets"] = planets
	return data

/datum/computer_file/program/planet_survey/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE
	if(!computer || program_state != PROGRAM_STATE_ACTIVE)
		return FALSE
	var/mob/user = ui.user
	if(action == "minimize")
		computer.minimize_program(src, user)
		SStgui.close_uis(src)
		return FALSE
	if(action == "exit")
		computer.kill_program_remote(src, user = user)
		return FALSE
	if(action == "shutdown")
		if(computer.active_program == src)
			computer.system_shutdown()
		return FALSE
	if(!can_run(user, TRUE, access_explorer) || !computer.get_ntnet_status())
		return TRUE

	if(action == "upload")
		var/count = 0
		for(var/obj/machinery/planet_survey/sensor in range(1, user))
			if(isturf(sensor.loc) && CanPhysicallyInteractWith(user, sensor))
				count += sensor.upload_readings()
		if(count)
			to_chat(user, SPAN_NOTICE("Uploaded [count] new reading\s to the survey log."))
		else
			to_chat(user, SPAN_NOTICE("No new readings are available from nearby operational stations."))
		return TRUE

	if(action == "claim")
		var/planet_ref = params?["ref"]
		if(!istext(planet_ref))
			return FALSE
		var/obj/overmap/visitable/sector/exoplanet/planet = locate(planet_ref)
		if(!istype(planet) || !(planet in GLOB.known_overmap_sectors))
			return FALSE
		var/datum/planet_survey/survey = planet.planet_survey
		if(!survey?.is_complete() || survey.grant_paid)
			return TRUE

		var/datum/money_account/account = department_accounts["Exploration"]
		if(account?.deposit(PLANET_SURVEY_GRANT, "Survey grant for [planet.name]", filedesc))
			survey.grant_paid = TRUE
			to_chat(user, SPAN_NOTICE("The expedition department received [PLANET_SURVEY_GRANT] thalers."))
		else
			to_chat(user, SPAN_WARNING("The expedition department account is unavailable. Try claiming the grant later."))
		return TRUE

	return FALSE

#undef PLANET_SURVEY_GRANT
#undef PLANET_SURVEY_FLORA_TARGET
