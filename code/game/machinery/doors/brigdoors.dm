#define CHARS_PER_LINE 5
#define FONT_SIZE "5pt"
#define FONT_COLOR "#09f"
#define FONT_STYLE "Arial Black"

//This file was auto-corrected by findeclaration.exe on 25.5.2012 20:42:31

///////////////////////////////////////////////////////////////////////////////////////////////
// Brig Door control displays.
//  Description: This is a controls the timer for the brig doors, displays the timer on itself and
//               has a popup window when used, allowing to set the timer.
//  Code Notes: Combination of old brigdoor.dm code from rev4407 and the status_display.dm code
//  Date: 01/September/2010
//  Programmer: Veryinky
/////////////////////////////////////////////////////////////////////////////////////////////////
/obj/machinery/door_timer
	name = "door timer"
	icon = 'icons/obj/machines/status_display.dmi'
	icon_state = "frame"
	desc = "A remote control for a door."
	req_access = list(access_brig)
	anchored = TRUE    		// can't pick it up
	density = FALSE       		// can walk through it.
	var/id = null     		// id of door it controls.
	var/releasetime = 0		// when world.timeofday reaches it - release the prisoner
	var/timing = 1    		// boolean, true/1 timer is on, false/0 means it's not timing
	var/picture_state		// icon_state of alert picture, if not displaying text/numbers
	var/list/obj/machinery/targets = list()
	var/timetoset = 0		// Used to set releasetime upon starting the timer

	maptext_height = 26
	maptext_width = 32

/obj/machinery/door_timer/Initialize()
	..()
	return INITIALIZE_HINT_LATELOAD

/obj/machinery/door_timer/LateInitialize(mapload)
	for(var/obj/machinery/door/window/brigdoor/M as anything in SSmachines.get_machinery_of_type(/obj/machinery/door/window/brigdoor))
		if (M.id == src.id)
			targets += M

	for(var/obj/machinery/flasher/F as anything in SSmachines.get_machinery_of_type(/obj/machinery/door/window/brigdoor))
		if(F.id_tag == src.id)
			targets += F

	for(var/obj/structure/closet/secure_closet/brig/C in world)
		if(C.id == src.id)
			targets += C

	if(length(targets)==0)
		set_broken(TRUE)
	queue_icon_update()

//Main door timer loop, if it's timing and time is >0 reduce time by 1.
// if it's less than 0, open door, reset timer
// update the door_timer window and the icon
/obj/machinery/door_timer/Process()
	if(inoperable())	return
	if(src.timing)

		// poorly done midnight rollover
		// (no seriously there's gotta be a better way to do this)
		var/timeleft = timeleft()
		if(timeleft > 1e5)
			src.releasetime = 0


		if(world.timeofday > src.releasetime)
			src.timer_end(TRUE) // open doors, reset timer, clear status screen, broadcast to sec HUDs
			src.timing = 0

		src.update_icon()

	else
		timer_end()

	return


// open/closedoor checks if door_timer has power, if so it checks if the
// linked door is open/closed (by density) then opens it/closes it.

// Closes and locks doors, power check
/obj/machinery/door_timer/proc/timer_start()
	if(inoperable())	return 0

	// Set releasetime
	releasetime = world.timeofday + timetoset


	//set timing
	timing = 1

	for(var/obj/machinery/door/window/brigdoor/door in targets)
		if(door.density)	continue
		spawn(0)
			door.close()

	for(var/obj/structure/closet/secure_closet/brig/C in targets)
		if(C.broken)	continue
		if(C.opened && !C.close())	continue
		C.locked = TRUE
		C.queue_icon_update()
	return 1


// Opens and unlocks doors, power check
/obj/machinery/door_timer/proc/timer_end(broadcast_to_huds = 0)
	if(inoperable())	return 0

	// Reset releasetime
	releasetime = 0

	//reset timing
	timing = 0

	if (broadcast_to_huds)
		broadcast_security_hud_message("The timer for [id] has expired.", src)

	for(var/obj/machinery/door/window/brigdoor/door in targets)
		if(!door.density)	continue
		spawn(0)
			door.autoclose_manually_opened = TRUE
			door.open()

	for(var/obj/structure/closet/secure_closet/brig/C in targets)
		if(C.broken)	continue
		if(C.opened)	continue
		C.locked = 0
		C.queue_icon_update()

	return 1


// Check for releasetime timeleft
/obj/machinery/door_timer/proc/timeleft()
	. = round((releasetime - world.timeofday)/10)
	if(. < 0)
		. = 0

// Set timetoset
/obj/machinery/door_timer/proc/timeset(seconds)
	timetoset = seconds * 10

	if(timetoset <= 0)
		timetoset = 0

	return

/obj/machinery/door_timer/interface_interact(mob/user)
	ui_interact(user)
	return TRUE

/obj/machinery/door_timer/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1)
	tgui_interact(user)

/obj/machinery/door_timer/CanUseTopic(user, state)
	if(!allowed(user))
		return STATUS_UPDATE
	return ..()

/obj/machinery/door_timer/OnTopic(mob/user, list/href_list, state)
	if (href_list["toggle"])
		if(timing)
			timer_end()
		else
			timer_start()
			if(timetoset > 18000)
				log_and_message_admins("has started a brig timer over 30 minutes in length!")
		. =  TOPIC_REFRESH

	if (href_list["flash"])
		for(var/obj/machinery/flasher/F in targets)
			F.flash()
		. =  TOPIC_REFRESH

	if (href_list["adjust"])
		timetoset += text2num(href_list["adjust"])
		timetoset = clamp(timetoset, 0, 36000)
		. = TOPIC_REFRESH

	update_icon()


//icon update function
// if MACHINE_STAT_NOPOWER, display blank
// if MACHINE_STAT_BROKEN, display blue screen of death icon AI uses
// if timing=true, run update display function
/obj/machinery/door_timer/on_update_icon()
	if(!is_powered())
		icon_state = "frame"
		return
	if(MACHINE_IS_BROKEN(src))
		set_picture("ai_bsod")
		return
	if(src.timing)
		var/disp1 = id
		var/timeleft = timeleft()
		var/disp2 = "[pad_left(num2text((timeleft / 60) % 60), 2, "0")]~[pad_left(num2text(timeleft % 60), 2, "0")]"
		if(length(disp2) > CHARS_PER_LINE)
			disp2 = "Error"
		update_display(disp1, disp2)
	else
		if(maptext)
			maptext = ""
		update_display("Set","Time") // would be nice to have some default printed text
	return


// Adds an icon in case the screen is broken/off, stolen from status_display.dm
/obj/machinery/door_timer/proc/set_picture(state)
	picture_state = state
	ClearOverlays()
	AddOverlays(image('icons/obj/machines/status_display.dmi', icon_state=picture_state))


//Checks to see if there's 1 line or 2, adds text-icons-numbers/letters over display
// Stolen from status_display
/obj/machinery/door_timer/proc/update_display(line1, line2)
	var/new_text = {"<div style="font-size:[FONT_SIZE];color:[FONT_COLOR];font:'[FONT_STYLE]';text-align:center;" valign="top">[line1]<br>[line2]</div>"}
	if(maptext != new_text)
		maptext = new_text


//Actual string input to icon display for loop, with 5 pixel x offsets for each letter.
//Stolen from status_display
/obj/machinery/door_timer/proc/texticon(tn, px = 0, py = 0)
	var/image/I = image('icons/obj/machines/status_display.dmi', "blank")
	var/len = length(tn)

	for(var/d = 1 to len)
		var/char = copytext(tn, len-d+1, len-d+2)
		if(char == " ")
			continue
		var/image/ID = image('icons/obj/machines/status_display.dmi', icon_state=char)
		ID.pixel_x = -(d-1)*5 + px
		ID.pixel_y = py
		I.AddOverlays(ID)
	return I


/obj/machinery/door_timer/cell_1
	name = "Cell 1"
	id = "Cell 1"

/obj/machinery/door_timer/cell_2
	name = "Cell 2"
	id = "Cell 2"

/obj/machinery/door_timer/cell_3
	name = "Cell 3"
	id = "Cell 3"

/obj/machinery/door_timer/cell_4
	name = "Cell 4"
	id = "Cell 4"

/obj/machinery/door_timer/cell_5
	name = "Cell 5"
	id = "Cell 5"

/obj/machinery/door_timer/cell_6
	name = "Cell 6"
	id = "Cell 6"

#undef FONT_SIZE
#undef FONT_COLOR
#undef FONT_STYLE
#undef CHARS_PER_LINE

/obj/machinery/door_timer/tgui_state(mob/user)
	return GLOB.tgui_default_state

/obj/machinery/door_timer/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "BrigTimer", name)
		ui.open()

/obj/machinery/door_timer/proc/tgui_build_flashes()
	var/list/flashes = list()
	for(var/obj/machinery/flasher/flash in targets)
		var/is_ready = !(flash.last_flash && (flash.last_flash + 150) > world.time)
		flashes += list(list(
			"ref" = "\ref[flash]",
			"name" = flash.name,
			"ready" = is_ready,
		))
	return flashes

/obj/machinery/door_timer/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/timeval = timing ? timeleft() : round(timetoset / 10)
	var/has_case_dossier = FALSE
	var/linked_offender = null
	var/linked_minutes = null
	var/active_sentences = 0
#ifdef MODPACK_CASE_DOSSIER
	has_case_dossier = TRUE
	if(linked_punishment && !QDELETED(linked_punishment))
		linked_offender = html_decode(linked_punishment.fields["offender_name"])
		linked_minutes = text2num(linked_punishment.fields["brig_minutes"])
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(!QDELETED(P) && P.is_active_brig_sentence())
			active_sentences++
#endif
	return list(
		"id" = id,
		"timing" = !!timing,
		"minutes" = floor(timeval / 60),
		"seconds" = timeval % 60,
		"time_left" = timeval,
		"has_access" = !!allowed(user),
		"inoperable" = !!inoperable(),
		"flashes" = tgui_build_flashes(),
		"has_case_dossier" = has_case_dossier,
		"linked_offender" = linked_offender,
		"linked_minutes" = linked_minutes,
		"active_sentences" = active_sentences,
	)

#ifdef MODPACK_CASE_DOSSIER
/obj/machinery/door_timer/proc/tgui_load_punishment(mob/user)
	if(timing)
		return FALSE
	var/list/options = list()
	var/list/lookup = list()
	var/list/used_labels = list()
	for(var/datum/computer_file/data/punishment/P as anything in GLOB.all_punishments)
		if(QDELETED(P) || !P.is_active_brig_sentence())
			continue
		var/offender = html_decode(P.fields["offender_name"])
		var/auth = html_decode(P.fields["authorized_by"])
		var/label = "[offender] - [P.fields["brig_minutes"]] min ([auth])"
		label = avoid_assoc_duplicate_keys(label, used_labels)
		options += label
		lookup[label] = P

	if(!LAZYLEN(options))
		to_chat(user, SPAN_WARNING("No active brig sentences found in SecMate."))
		return FALSE

	var/choice = tgui_input_list(user, "Select a sentence to load into [id].", "SecMate", options)
	if(!choice || timing || !allowed(user))
		return FALSE

	var/datum/computer_file/data/punishment/P = lookup[choice]
	if(!istype(P) || QDELETED(P) || !(P in GLOB.all_punishments) || !P.is_active_brig_sentence())
		return FALSE
	linked_punishment = P
	timeset(text2num(P.fields["brig_minutes"]) * 60)
	to_chat(user, SPAN_NOTICE("Loaded [P.fields["brig_minutes"]] minute sentence for [html_decode(P.fields["offender_name"])]."))
	return TRUE
#endif

/obj/machinery/door_timer/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui.user
	if(!allowed(user))
		return FALSE
	switch(action)
		if("toggle")
			if(timing)
				timer_end()
			else
				if(timer_start() && timetoset > 18000)
					log_and_message_admins("has started a brig timer over 30 minutes in length!", user, loc)
		if("flash")
			var/target_ref = params["ref"]
			if(istext(target_ref) && length(target_ref))
				var/obj/machinery/flasher/F = locate(target_ref)
				if(!istype(F) || !(F in targets))
					return FALSE
				F.flash()
			else
				for(var/obj/machinery/flasher/F in targets)
					F.flash()
		if("adjust")
			if(timing)
				return FALSE
			var/raw = istext(params["adjust"]) ? text2num(params["adjust"]) : params["adjust"]
			if(!isnum(raw) || !(raw in list(-600, -100, 100, 600)))
				return FALSE
			timetoset = clamp(timetoset + raw, 0, 36000)
		if("set_time")
			if(timing)
				return FALSE
			var/raw_sec = istext(params["seconds"]) ? text2num(params["seconds"]) : params["seconds"]
			if(!isnum(raw_sec))
				return FALSE
			timeset(clamp(round(raw_sec), 0, 3600))
		if("preset")
			if(timing)
				return FALSE
			switch(params["preset"])
				if("short")
					timeset(180)
				if("medium")
					timeset(300)
				if("long")
					timeset(600)
				else
					return FALSE
#ifdef MODPACK_CASE_DOSSIER
		if("load_punishment")
			if(!tgui_load_punishment(user))
				return FALSE
		if("clear_punishment")
			if(timing || !linked_punishment)
				return FALSE
			linked_punishment = null
#endif
		else
			return FALSE
	update_icon()
	add_fingerprint(user)
	return TRUE
