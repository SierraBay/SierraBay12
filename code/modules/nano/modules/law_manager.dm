/datum/nano_module/law_manager
	name = "Law manager"
	var/ion_law	= "IonLaw"
	var/zeroth_law = "ZerothLaw"
	var/inherent_law = "InherentLaw"
	var/supplied_law = "SuppliedLaw"
	var/supplied_law_position = MIN_SUPPLIED_LAW_NUMBER

	var/current_view = 0

	var/static/list/datum/ai_laws/admin_laws
	var/static/list/datum/ai_laws/player_laws
	var/mob/living/silicon/owner = null
// [SIERRA-ADD] - Store TGUI state for law manager
	var/datum/tgui_state/tgui_access_state
// [/SIERRA-ADD]

/datum/nano_module/law_manager/New(mob/living/silicon/S)
	..()
	owner = S

	if(!admin_laws)
		admin_laws = new()
		player_laws = new()

		init_subtypes(/datum/ai_laws, admin_laws)
		admin_laws = dd_sortedObjectList(admin_laws)

		for(var/datum/ai_laws/laws in admin_laws)
			if(laws.selectable)
				player_laws += laws

/datum/nano_module/law_manager/Topic(href, href_list)
	if(..())
		return 1

	if(href_list["set_view"])
		current_view = text2num(href_list["set_view"])
		return 1

	if(href_list["law_channel"])
		if(href_list["law_channel"] in owner.law_channels())
			owner.lawchannel = href_list["law_channel"]
		return 1

	if(href_list["state_law"])
		var/datum/ai_law/AL = locate(href_list["ref"]) in owner.laws.all_laws()
		if(AL)
			var/state_law = text2num(href_list["state_law"])
			owner.laws.set_state_law(AL, state_law)
		return 1

	if(href_list["add_zeroth_law"])
		if(zeroth_law && isadmin(usr) && !owner.laws.zeroth_law)
			owner.set_zeroth_law(zeroth_law)
		return 1

	if(href_list["add_ion_law"])
		if(ion_law && is_malf(usr))
			owner.add_ion_law(ion_law)
		return 1

	if(href_list["add_inherent_law"])
		if(inherent_law && is_malf(usr))
			owner.add_inherent_law(inherent_law)
		return 1

	if(href_list["add_supplied_law"])
		if(supplied_law && supplied_law_position >= 1 && MIN_SUPPLIED_LAW_NUMBER <= MAX_SUPPLIED_LAW_NUMBER && is_malf(usr))
			owner.add_supplied_law(supplied_law_position, supplied_law)
		return 1

	if(href_list["change_zeroth_law"])
		var/new_law = sanitize(input("Enter new law Zero. Leaving the field blank will cancel the edit.", "Edit Law", zeroth_law))
		if(new_law && new_law != zeroth_law && can_still_topic())
			zeroth_law = new_law
		return 1

	if(href_list["change_ion_law"])
		var/new_law = sanitize(input("Enter new ion law. Leaving the field blank will cancel the edit.", "Edit Law", ion_law))
		if(new_law && new_law != ion_law && can_still_topic())
			ion_law = new_law
		return 1

	if(href_list["change_inherent_law"])
		var/new_law = sanitize(input("Enter new inherent law. Leaving the field blank will cancel the edit.", "Edit Law", inherent_law))
		if(new_law && new_law != inherent_law && can_still_topic())
			inherent_law = new_law
		return 1

	if(href_list["change_supplied_law"])
		var/new_law = sanitize(input("Enter new supplied law. Leaving the field blank will cancel the edit.", "Edit Law", supplied_law))
		if(new_law && new_law != supplied_law && can_still_topic())
			supplied_law = new_law
		return 1

	if(href_list["change_supplied_law_position"])
		var/new_position = input(usr, "Enter new supplied law position between 1 and [MAX_SUPPLIED_LAW_NUMBER], inclusive. Inherent laws at the same index as a supplied law will not be stated.", "Law Position", supplied_law_position) as num|null
		if(isnum(new_position) && can_still_topic())
			supplied_law_position = clamp(new_position, 1, MAX_SUPPLIED_LAW_NUMBER)
		return 1

	if(href_list["edit_law"])
		if(is_malf(usr))
			var/datum/ai_law/AL = locate(href_list["edit_law"]) in owner.laws.all_laws()
			if(AL)
				var/new_law = sanitize(input(usr, "Enter new law. Leaving the field blank will cancel the edit.", "Edit Law", AL.law))
				if(new_law && new_law != AL.law && is_malf(usr) && can_still_topic())
					log_and_message_admins("has changed a law of [owner] from '[AL.law]' to '[new_law]'")
					AL.law = new_law
			return 1

	if(href_list["delete_law"])
		if(is_malf(usr))
			var/datum/ai_law/AL = locate(href_list["delete_law"]) in owner.laws.all_laws()
			if(AL && is_malf(usr))
				owner.delete_law(AL)
		return 1

	if(href_list["state_laws"])
		owner.statelaws(owner.laws)
		return 1

	if(href_list["state_law_set"])
		var/datum/ai_laws/ALs = locate(href_list["state_law_set"]) in (isadmin(usr) ? admin_laws : player_laws)
		if(ALs)
			owner.statelaws(ALs)
		return 1

	if(href_list["transfer_laws"])
		if(is_malf(usr))
			var/datum/ai_laws/ALs = locate(href_list["transfer_laws"]) in (isadmin(usr) ? admin_laws : player_laws)
			if(ALs)
				log_and_message_admins("has transfered the [ALs.name] laws to [owner].")
				ALs.sync(owner, 0)
				current_view = 0
		return 1

	if(href_list["notify_laws"])
		to_chat(owner, SPAN_DANGER("Law Notice"))
		owner.laws.show_laws(owner)
		if(isAI(owner))
			var/mob/living/silicon/ai/AI = owner
			for(var/mob/living/silicon/robot/R in AI.connected_robots)
				to_chat(R, SPAN_DANGER("Law Notice"))
				R.laws.show_laws(R)
		if(usr != owner)
			to_chat(usr, SPAN_NOTICE("Laws displayed."))
		return 1

	return 0

// [SIERRA-EDIT] - Replace NanoUI backend with TGUI backend
/datum/nano_module/law_manager/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	if(state == GLOB.conscious_state)
		tgui_access_state = GLOB.tgui_conscious_state
	else if(state == GLOB.admin_state)
		tgui_access_state = GLOB.tgui_admin_state
	else if(state == GLOB.self_state)
		tgui_access_state = GLOB.tgui_self_state
	else
		tgui_access_state = GLOB.tgui_default_state
	tgui_interact(user)

/datum/nano_module/law_manager/tgui_host(mob/user)
	return owner ? owner : (host ? host : src)

/datum/nano_module/law_manager/tgui_state(mob/user)
	return tgui_access_state ? tgui_access_state : GLOB.tgui_conscious_state

/datum/nano_module/law_manager/tgui_status(mob/user, datum/tgui_state/state)
	if(QDELETED(owner) || !user?.client)
		return STATUS_CLOSE
	return ..()

/datum/nano_module/law_manager/tgui_interact(mob/user, datum/tgui/ui)
	if(QDELETED(owner))
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "LawManager", html_decode(sanitize("[src] - [owner]")))
		ui.open()

/datum/nano_module/law_manager/tgui_static_data(mob/user)
	var/is_adm = isadmin(user)
	return list(
		"law_sets" = package_multiple_laws(is_adm ? admin_laws : player_laws),
	)

/datum/nano_module/law_manager/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list()
	owner.lawsync()

	data["ion_law_nr"] = ionnum()
	data["ion_law"] = html_decode(ion_law)
	data["zeroth_law"] = html_decode(zeroth_law)
	data["inherent_law"] = html_decode(inherent_law)
	data["supplied_law"] = html_decode(supplied_law)
	data["supplied_law_position"] = supplied_law_position

	package_laws(data, "zeroth_laws", list(owner.laws.zeroth_law))
	package_laws(data, "ion_laws", owner.laws.ion_laws)
	package_laws(data, "inherent_laws", owner.laws.inherent_laws)
	package_laws(data, "supplied_laws", owner.laws.supplied_laws)

	var/slaved = owner.is_slaved()
	data["isAI"] = isAI(owner)
	data["isMalf"] = is_malf(user)
	data["isSlaved"] = slaved ? html_decode(slaved) : null
	data["isAdmin"] = isadmin(user)
	data["view"] = current_view

	var/list/channels = list()
	for(var/ch_name in owner.law_channels())
		channels += list(list("channel" = ch_name))
	data["channel"] = owner.lawchannel
	data["channels"] = channels
	return data

/datum/nano_module/law_manager/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(QDELETED(owner))
		return FALSE

	var/mob/user = ui.user
	switch(action)
		if("set_view")
			var/target_view = params["view"]
			if(!isnum(target_view) || !(target_view in list(0, 1)))
				return FALSE
			current_view = target_view
			return TRUE
		if("law_channel")
			var/ch = params["channel"]
			if(!istext(ch) || !(ch in owner.law_channels()))
				return FALSE
			owner.lawchannel = ch
			return TRUE
		if("state_law")
			var/ref = params["ref"]
			var/state_val = params["state"]
			if(!istext(ref) || !isnum(state_val))
				return FALSE
			var/datum/ai_law/AL = locate(ref) in owner.laws.all_laws()
			if(!AL)
				return FALSE
			owner.laws.set_state_law(AL, state_val ? 1 : 0)
			return TRUE
		if("add_zeroth_law")
			if(zeroth_law && isadmin(user) && !owner.laws.zeroth_law)
				owner.set_zeroth_law(zeroth_law)
				return TRUE
			return FALSE
		if("add_ion_law")
			if(ion_law && is_malf(user))
				owner.add_ion_law(ion_law)
				return TRUE
			return FALSE
		if("add_inherent_law")
			if(inherent_law && is_malf(user))
				owner.add_inherent_law(inherent_law)
				return TRUE
			return FALSE
		if("add_supplied_law")
			if(supplied_law && supplied_law_position >= 1 && MIN_SUPPLIED_LAW_NUMBER <= MAX_SUPPLIED_LAW_NUMBER && is_malf(user))
				owner.add_supplied_law(supplied_law_position, supplied_law)
				return TRUE
			return FALSE
		if("change_zeroth_law")
			if(!isadmin(user))
				return FALSE
			var/new_law = tgui_input_text(user, "Enter new law Zero. Leaving the field blank will cancel the edit.", "Edit Law", html_decode(zeroth_law), encode = FALSE)
			if(new_law && tgui_status(user, state) == STATUS_INTERACTIVE)
				zeroth_law = sanitize(new_law)
				return TRUE
			return FALSE
		if("change_ion_law")
			if(!is_malf(user))
				return FALSE
			var/new_law = tgui_input_text(user, "Enter new ion law. Leaving the field blank will cancel the edit.", "Edit Law", html_decode(ion_law), encode = FALSE)
			if(new_law && tgui_status(user, state) == STATUS_INTERACTIVE)
				ion_law = sanitize(new_law)
				return TRUE
			return FALSE
		if("change_inherent_law")
			if(!is_malf(user))
				return FALSE
			var/new_law = tgui_input_text(user, "Enter new inherent law. Leaving the field blank will cancel the edit.", "Edit Law", html_decode(inherent_law), encode = FALSE)
			if(new_law && tgui_status(user, state) == STATUS_INTERACTIVE)
				inherent_law = sanitize(new_law)
				return TRUE
			return FALSE
		if("change_supplied_law")
			if(!is_malf(user))
				return FALSE
			var/new_law = tgui_input_text(user, "Enter new supplied law. Leaving the field blank will cancel the edit.", "Edit Law", html_decode(supplied_law), encode = FALSE)
			if(new_law && tgui_status(user, state) == STATUS_INTERACTIVE)
				supplied_law = sanitize(new_law)
				return TRUE
			return FALSE
		if("change_supplied_law_position")
			if(!is_malf(user))
				return FALSE
			var/new_position = tgui_input_number(user, "Enter new supplied law position between 1 and [MAX_SUPPLIED_LAW_NUMBER], inclusive. Inherent laws at the same index as a supplied law will not be stated.", "Law Position", supplied_law_position, MAX_SUPPLIED_LAW_NUMBER, 1)
			if(isnum(new_position) && tgui_status(user, state) == STATUS_INTERACTIVE)
				supplied_law_position = clamp(round(new_position), 1, MAX_SUPPLIED_LAW_NUMBER)
				return TRUE
			return FALSE
		if("edit_law")
			if(!is_malf(user))
				return FALSE
			var/ref = params["ref"]
			if(!istext(ref))
				return FALSE
			var/datum/ai_law/AL = locate(ref) in owner.laws.all_laws()
			if(!AL)
				return FALSE
			if(AL == owner.laws.zeroth_law && !isadmin(user))
				return FALSE
			var/new_law = tgui_input_text(user, "Enter new law. Leaving the field blank will cancel the edit.", "Edit Law", html_decode(AL.law), encode = FALSE)
			if(new_law && is_malf(user) && tgui_status(user, state) == STATUS_INTERACTIVE)
				var/clean_law = sanitize(new_law)
				if(clean_law && clean_law != AL.law)
					log_and_message_admins("has changed a law of [owner] from '[AL.law]' to '[clean_law]'")
					AL.law = clean_law
					return TRUE
			return FALSE
		if("delete_law")
			if(!is_malf(user))
				return FALSE
			var/ref = params["ref"]
			if(!istext(ref))
				return FALSE
			var/datum/ai_law/AL = locate(ref) in owner.laws.all_laws()
			if(!AL)
				return FALSE
			if(AL == owner.laws.zeroth_law && !isadmin(user))
				return FALSE
			owner.delete_law(AL)
			return TRUE
		if("state_laws")
			owner.statelaws(owner.laws)
			return TRUE
		if("state_law_set")
			var/ref = params["ref"]
			if(!istext(ref))
				return FALSE
			var/datum/ai_laws/ALs = locate(ref) in (isadmin(user) ? admin_laws : player_laws)
			if(!ALs)
				return FALSE
			owner.statelaws(ALs)
			return TRUE
		if("transfer_laws")
			if(!is_malf(user))
				return FALSE
			var/ref = params["ref"]
			if(!istext(ref))
				return FALSE
			var/datum/ai_laws/ALs = locate(ref) in (isadmin(user) ? admin_laws : player_laws)
			if(!ALs)
				return FALSE
			log_and_message_admins("has transfered the [ALs.name] laws to [owner].")
			ALs.sync(owner, 0)
			current_view = 0
			return TRUE
		if("notify_laws")
			to_chat(owner, SPAN_DANGER("Law Notice"))
			owner.laws.show_laws(owner)
			if(isAI(owner))
				var/mob/living/silicon/ai/AI = owner
				for(var/mob/living/silicon/robot/R in AI.connected_robots)
					to_chat(R, SPAN_DANGER("Law Notice"))
					R.laws.show_laws(R)
			if(user != owner)
				to_chat(user, SPAN_NOTICE("Laws displayed."))
			return TRUE
	return FALSE
// [/SIERRA-EDIT]

/datum/nano_module/law_manager/proc/package_laws(list/data, field, list/datum/ai_law/laws)
	var/packaged_laws[0]
	for(var/datum/ai_law/AL in laws)
// [SIERRA-EDIT] - Guard null law entries and decode HTML entities for TGUI
		if(!AL)
			continue
		packaged_laws[LIST_PRE_INC(packaged_laws)] = list("law" = html_decode(AL.law), "index" = AL.get_index(), "state" = owner.laws.get_state_law(AL), "ref" = "\ref[AL]")
// [/SIERRA-EDIT]
	data[field] = packaged_laws
	data["has_[field]"] = length(packaged_laws)

/datum/nano_module/law_manager/proc/package_multiple_laws(list/datum/ai_laws/laws)
	var/law_sets[0]
	for(var/datum/ai_laws/ALs in laws)
		var/packaged_laws[0]
		package_laws(packaged_laws, "zeroth_laws", list(ALs.zeroth_law, ALs.zeroth_law_borg))
		package_laws(packaged_laws, "ion_laws", ALs.ion_laws)
		package_laws(packaged_laws, "inherent_laws", ALs.inherent_laws)
		package_laws(packaged_laws, "supplied_laws", ALs.supplied_laws)
		law_sets[LIST_PRE_INC(law_sets)] = list("name" = ALs.name, "header" = ALs.law_header, "ref" = "\ref[ALs]","laws" = packaged_laws)

	return law_sets

/datum/nano_module/law_manager/proc/is_malf(mob/user)
	return (isadmin(user) && !owner.is_slaved()) || owner.is_malf_or_traitor()

/mob/living/silicon/proc/is_slaved()
	return 0

/mob/living/silicon/robot/is_slaved()
	return lawupdate && connected_ai ? sanitize(connected_ai.name) : null

/datum/nano_module/law_manager/proc/sync_laws(mob/living/silicon/ai/AI)
	if(!AI)
		return
	for(var/mob/living/silicon/robot/R in AI.connected_robots)
		R.sync()
	log_and_message_admins("has syncronized [AI]'s laws with its borgs.")
