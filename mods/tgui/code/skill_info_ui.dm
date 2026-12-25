/// Singleton-per-player TGUI window displaying full skill details and level controls.
GLOBAL_TYPED_NEW(tgui_skill_info_state, /datum/tgui_state/skill_info)

/datum/tgui_state/skill_info/can_use_topic(datum/src_object, mob/user)
	var/datum/tgui_skill_info/info = src_object
	if(!istype(info) || !istype(info.prefs))
		return STATUS_CLOSE
	return GLOB.tgui_character_setup_state.can_use_topic(info.prefs, user)

/datum/tgui_skill_info
	var/datum/preferences/prefs
	var/datum/job/job
	var/singleton/hierarchy/skill/skill

/datum/tgui_skill_info/New(datum/preferences/owner_prefs)
	..()
	prefs = owner_prefs

/datum/tgui_skill_info/Destroy()
	prefs = null
	job = null
	skill = null
	return ..()

/datum/tgui_skill_info/tgui_state(mob/user)
	return GLOB.tgui_skill_info_state

/datum/tgui_skill_info/tgui_host(mob/user)
	return src

/datum/tgui_skill_info/proc/open_for(mob/user, datum/job/target_job, singleton/hierarchy/skill/target_skill, datum/tgui/parent_ui)
	if(!istype(user) || !user.client || !istype(prefs) || !istype(target_job) || !istype(target_skill))
		return FALSE
	job = target_job
	skill = target_skill
	var/datum/tgui/ui = SStgui.try_update_ui(user, src, null, force_open = TRUE)
	if(ui)
		ui.title = target_skill.name
		if(ui.window?.id)
			winset(user, ui.window.id, "focus=true")
		return TRUE
	ui = new(user, src, "SkillInfo", target_skill.name, parent_ui)
	ui.set_autoupdate(FALSE)
	ui.open()
	return TRUE

/datum/tgui_skill_info/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(!istype(prefs) || !istype(job) || !istype(skill))
		return list()
	var/list/row_data = prefs.tgui_build_skill_row(job, skill, !!istype(skill.parent, /singleton/hierarchy/skill))
	var/points_rem = prefs.points_by_job[job] || 0
	row_data["jobTitle"] = job.title
	row_data["pointsRemaining"] = points_rem
	return row_data

/datum/tgui_skill_info/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!istype(prefs) || !istype(job) || !istype(skill))
		return FALSE
	switch(action)
		if("set_skill")
			var/val = round(text2num(params["value"]))
			if(!isnum(val))
				return FALSE
			var/datum/category_item/player_setup_item/occupation/occ_item = prefs.tgui_get_setup_item(/datum/category_item/player_setup_item/occupation)
			if(!occ_item)
				return FALSE
			occ_item.update_skill_value(job, skill, val)
			SStgui.update_uis(prefs)
			return TRUE
		if("close")
			ui?.close()
			return TRUE
	return FALSE
