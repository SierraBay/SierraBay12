/obj/item/aicard
	name = "inteliCard"
	icon = 'icons/obj/tools/aicards.dmi'
	icon_state = "aicard" // aicard-full
	item_state = "electronic"
	w_class = ITEM_SIZE_SMALL
	slot_flags = SLOT_BELT
	var/flush = null
	origin_tech = list(TECH_DATA = 4, TECH_MATERIAL = 4)

	var/mob/living/silicon/ai/carded_ai

// [SIERRA-ADD] - Spatial Grid
/obj/item/aicard/Initialize()
	. = ..()
	become_hearing_sensitive()

/obj/item/aicard/Destroy()
	lose_hearing_sensitivity()
	return ..()
// [/SIERRA-ADD]

/obj/item/aicard/attack_self(mob/user)

	ui_interact(user)

/obj/item/aicard/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.inventory_state)
	tgui_interact(user)

/obj/item/aicard/Topic(href, href_list, state)
	if(..())
		return 1

	if(!carded_ai)
		return 1

	var/user = usr
	if (href_list["wipe"])
		var/confirm = alert("Are you sure you want to wipe this card's memory? This cannot be undone once started.", "Confirm Wipe", "Yes", "No")
		if(confirm == "Yes" && (CanUseTopic(user, state) == STATUS_INTERACTIVE))
			admin_attack_log(user, carded_ai, "Wiped using \the [src.name]", "Was wiped with \the [src.name]", "used \the [src.name] to wipe")
			flush = 1
			to_chat(carded_ai, "Your core files are being wiped!")
			while (carded_ai && !carded_ai.is_real_dead())
				carded_ai.adjustOxyLoss(2)
				carded_ai.updatehealth()
				sleep(10)
			flush = 0
	if (href_list["radio"])
		carded_ai.ai_radio.disabledAi = text2num(href_list["radio"])
		to_chat(carded_ai, SPAN_WARNING("Your Subspace Transceiver has been [carded_ai.ai_radio.disabledAi ? "disabled" : "enabled"]!"))
		to_chat(user, SPAN_NOTICE("You [carded_ai.ai_radio.disabledAi ? "disable" : "enable"] the AI's Subspace Transceiver."))
	if (href_list["wireless"])
		carded_ai.control_disabled = text2num(href_list["wireless"])
		to_chat(carded_ai, SPAN_WARNING("Your wireless interface has been [carded_ai.control_disabled ? "disabled" : "enabled"]!"))
		to_chat(user, SPAN_NOTICE("You [carded_ai.control_disabled ? "disable" : "enable"] the AI's wireless interface."))
		update_icon()
	return 1

/obj/item/aicard/on_update_icon()
	ClearOverlays()
	if(carded_ai)
		if (!carded_ai.control_disabled)
			AddOverlays(image('icons/obj/tools/aicards.dmi', "aicard-on"))
		if(carded_ai.stat)
			icon_state = "aicard-404"
		else
			icon_state = "aicard-full"
	else
		icon_state = "aicard"

/obj/item/aicard/proc/grab_ai(mob/living/silicon/ai/ai, mob/living/user)
	if(!ai.client)
		to_chat(user, "[SPAN_DANGER("ERROR:")] AI [ai.name] is offline. Unable to download.")
		return 0

	if(carded_ai)
		to_chat(user, "[SPAN_DANGER("Transfer failed:")] Existing AI found on remote terminal. Remove existing AI to install a new one.")
		return 0

	if(ai.malfunctioning && ai.uncardable)
		to_chat(user, "[SPAN_DANGER("ERROR:")] Remote transfer interface disabled.")
		return 0

	if(isturf(ai.loc))
		new /obj/structure/AIcore/deactivated(get_turf(ai))

	ai.carded = 1
	admin_attack_log(user, ai, "Carded with [src.name]", "Was carded with [src.name]", "used the [src.name] to card")
	src.SetName("[initial(name)] - [ai.name]")

	ai.forceMove(src)
	ai.destroy_eyeobj(src)
	ai.cancel_camera()
	ai.control_disabled = 1
	ai.aiRestorePowerRoutine = 0
	ai.calculate_power_usage()
	carded_ai = ai

	if(ai.client)
		to_chat(ai, "You have been downloaded to a mobile storage device. Remote access lost.")
	if(user.client)
		to_chat(user, "[SPAN_NOTICE("<b>Transfer successful:</b>")] [ai.name] ([rand(1000,9999)].exe) removed from host terminal and stored within local memory.")

	update_icon()
	return 1

/obj/item/aicard/proc/clear()
	if(carded_ai && istype(carded_ai.loc, /turf))
		carded_ai.carded = 0
	SetName(initial(name))
	carded_ai.calculate_power_usage()
	carded_ai = null
	update_icon()

/obj/item/aicard/see_emote(mob/living/M, text)
	if(carded_ai && carded_ai.client)
		var/rendered = SPAN_CLASS("message", "[text]")
		carded_ai.show_message(rendered, 2)
	..()

/obj/item/aicard/show_message(msg, type, alt, alt_type)
	if(carded_ai && carded_ai.client)
		var/rendered = SPAN_CLASS("message", "[msg]")
		carded_ai.show_message(rendered, type)
	..()

/obj/item/aicard/relaymove(mob/user, direction)
	if(user.stat || user.stunned)
		return
	var/obj/item/rig/rig = src.get_rig()
	if(istype(rig))
		rig.forced_move(direction, user)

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
