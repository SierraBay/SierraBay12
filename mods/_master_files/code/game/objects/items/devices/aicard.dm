/obj/item/aicard/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.inventory_state)
	tgui_interact(user)

/obj/item/aicard/tgui_state(mob/user)
	return GLOB.tgui_inventory_state

/obj/item/aicard/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "AiCard", capitalize(name))
		ui.open()

/obj/item/aicard/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = list("has_ai" = !!carded_ai)
	if(!carded_ai)
		return data

	var/list/laws = list()
	for(var/datum/ai_law/AL as anything in carded_ai.laws.all_laws())
		laws += list(list(
			"index" = AL.get_index(),
			"law" = html_decode(AL.law),
		))

	data["name"] = strip_improper(carded_ai.name)
	data["hardware_integrity"] = clamp(round(carded_ai.hardware_integrity()), 0, 100)
	data["backup_capacitor"] = clamp(round(carded_ai.backup_capacitor()), 0, 100)
	data["radio"] = !carded_ai.ai_radio.disabledAi
	data["wireless"] = !carded_ai.control_disabled
	data["operational"] = !carded_ai.is_dead()
	data["flushing"] = !!flush
	data["laws"] = laws
	return data

/obj/item/aicard/proc/tgui_wipe_tick()
	if(QDELETED(src))
		return
	if(!flush || !carded_ai || QDELETED(carded_ai) || carded_ai.is_real_dead())
		flush = 0
		return
	carded_ai.adjustOxyLoss(2)
	carded_ai.updatehealth()
	addtimer(new Callback(src, PROC_REF(tgui_wipe_tick)), 10)

/obj/item/aicard/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	if(!carded_ai || QDELETED(carded_ai) || carded_ai.is_dead())
		return FALSE
	var/mob/user = ui.user
	switch(action)
		if("wipe")
			if(flush)
				return FALSE
			admin_attack_log(user, carded_ai, "Wiped using \the [src.name]", "Was wiped with \the [src.name]", "used \the [src.name] to wipe")
			flush = 1
			to_chat(carded_ai, SPAN_DANGER("Your core files are being wiped!"))
			addtimer(new Callback(src, PROC_REF(tgui_wipe_tick)), 10)
			return TRUE
		if("radio")
			var/raw = istext(params["enable"]) ? text2num(params["enable"]) : params["enable"]
			if(!isnum(raw) || (raw != 0 && raw != 1))
				return FALSE
			carded_ai.ai_radio.disabledAi = !raw
			to_chat(carded_ai, SPAN_WARNING("Your Subspace Transceiver has been [raw ? "enabled" : "disabled"]!"))
			to_chat(user, SPAN_NOTICE("You [raw ? "enable" : "disable"] the AI's Subspace Transceiver."))
			return TRUE
		if("wireless")
			var/raw = istext(params["enable"]) ? text2num(params["enable"]) : params["enable"]
			if(!isnum(raw) || (raw != 0 && raw != 1))
				return FALSE
			carded_ai.control_disabled = !raw
			to_chat(carded_ai, SPAN_WARNING("Your wireless interface has been [raw ? "enabled" : "disabled"]!"))
			to_chat(user, SPAN_NOTICE("You [raw ? "enable" : "disable"] the AI's wireless interface."))
			update_icon()
			return TRUE
	return FALSE
