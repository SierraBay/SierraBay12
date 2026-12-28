var/global/list/pai_emotions = list(
		"Happy" = 1,
		"Cat" = 2,
		"Extremely Happy" = 3,
		"Face" = 4,
		"Laugh" = 5,
		"Off" = 6,
		"Sad" = 7,
		"Angry" = 8,
		"What" = 9,
		"Neutral" = 10,
		"Silly" = 11,
		"Nose" = 12,
		"Smirk" = 13,
		"Exclamation Points" = 14,
		"Question Mark" = 15
	)


var/global/list/pai_software_by_key = list()
var/global/list/default_pai_software = list()
/hook/startup/proc/populate_pai_software_list()
	var/r = 1 // I would use ., but it'd sacrifice runtime detection
	for(var/type in typesof(/datum/pai_software) - /datum/pai_software)
		var/datum/pai_software/P = new type()
		if(pai_software_by_key[P.id])
			var/datum/pai_software/O = pai_software_by_key[P.id]
			log_error(SPAN_WARNING("pAI software module [P.name] has the same key as [O.name]!"))
			r = 0
			continue
		pai_software_by_key[P.id] = P
		if(P.default)
			default_pai_software[P.id] = P
	return r


/mob/living/silicon/pai/proc/paiInterface()
// [SIERRA-EDIT] - Switch pAI main interface from NanoUI to TGUI
	tgui_interact(src)
// [/SIERRA-EDIT]

/mob/living/silicon/pai/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	if(user != src)
		if(ui) ui.set_status(STATUS_CLOSE, 0)
		return

	if(ui_key != "main")
		var/datum/pai_software/S = software[ui_key]
		if(S && !S.toggle)
			S.on_ui_interact(src, ui, force_open)
		else
			if(ui) ui.set_status(STATUS_CLOSE, 0)
		return

// [SIERRA-EDIT] - Forward main pAI interface to TGUI
	tgui_interact(user)
// [/SIERRA-EDIT]

// [SIERRA-ADD] - TGUI backend for pAI software interface
/mob/living/silicon/pai/tgui_state(mob/user)
	return GLOB.tgui_self_state

/mob/living/silicon/pai/tgui_interact(mob/user, datum/tgui/ui)
	if(user != src)
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "PaiInterface", "pAI Software Interface")
		ui.open()

/mob/living/silicon/pai/tgui_static_data(mob/user)
	var/list/emotions = list()
	for(var/ename in pai_emotions)
		emotions += list(list(
			"name" = ename,
			"id" = pai_emotions[ename],
		))
	return list(
		"emotions" = emotions,
	)

/mob/living/silicon/pai/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/bought_software = list()
	var/list/not_bought_software = list()

	for(var/key in pai_software_by_key)
		var/datum/pai_software/S = pai_software_by_key[key]
		if(key in software)
			bought_software += list(list(
				"name" = S.name,
				"id" = S.id,
				"on" = !!S.is_active(src),
			))
		else
			not_bought_software += list(list(
				"name" = S.name,
				"id" = S.id,
				"ram" = S.ram_cost,
			))

	return list(
		"bought" = bought_software,
		"not_bought" = not_bought_software,
		"available_ram" = ram,
		"current_emotion" = card ? card.current_emotion : null,
	)

/mob/living/silicon/pai/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("software")
			var/soft = params["id"]
			if(!istext(soft) || !(soft in software))
				return FALSE
			var/datum/pai_software/S = software[soft]
			if(!S)
				return FALSE
			if(S.toggle)
				S.toggle(src)
			else
				S.on_ui_interact(src, null, TRUE)
			return TRUE
		if("purchase")
			var/soft = params["id"]
			if(!istext(soft) || (soft in software))
				return FALSE
			var/datum/pai_software/S = pai_software_by_key[soft]
			if(!S || ram < S.ram_cost)
				return FALSE
			ram -= S.ram_cost
			software[S.id] = S
			S.on_purchase(src)
			return TRUE
		if("image")
			var/img = params["id"]
			if(!isnum(img))
				return FALSE
			img = round(img)
			if(img < 1 || img > length(pai_emotions) || !card)
				return FALSE
			card.setEmotion(img)
			return TRUE
// [/SIERRA-ADD]

/mob/living/silicon/pai/OnSelfTopic(href_list, topic_status)
	if (topic_status == STATUS_INTERACTIVE)
		if(href_list["software"])
			var/soft = href_list["software"]
			var/datum/pai_software/S = software[soft]
			if(S.toggle)
				S.toggle(src)
			else
				ui_interact(src, ui_key = soft)
			return TOPIC_HANDLED

		else if(href_list["stopic"])
			var/soft = href_list["stopic"]
			var/datum/pai_software/S = software[soft]
			if(S)
				return S.Topic(list2params(href_list), href_list)

		else if(href_list["purchase"])
			var/soft = href_list["purchase"]
			var/datum/pai_software/S = pai_software_by_key[soft]
			if(S && (ram >= S.ram_cost))
				ram -= S.ram_cost
				software[S.id] = S
				S.on_purchase(src)
			return TOPIC_HANDLED

		else if(href_list["image"])
			var/img = text2num(href_list["image"])
			if(1 <= img && img <= length(pai_emotions))
				card.setEmotion(img)
			return TOPIC_HANDLED

	return ..()
