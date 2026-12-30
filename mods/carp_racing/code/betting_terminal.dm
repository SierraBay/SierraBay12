// ===========================
//   CARP RACE BETTING — COMPUTER PROGRAM
// ===========================

/**
 * Computer program for carp race betting.
 *
 * Available on NTNet — players can download it to any PDA, laptop, or console.
 * For a fixed kiosk on the map, place /obj/machinery/computer/modular/preset/carp_race_betting.
 *
 * Auth is read automatically from the player's worn ID card each time the UI opens.
 */

// ---- Program file ----

/datum/computer_file/program/carp_race_betting
	filename           = "carprace"
	filedesc           = "Carp Racing"
	extended_desc      = "Parimutuel system for carp race betting. Place bets and watch the race via cameras!"
	program_icon_state = "generic"
	program_key_state  = "generic_key"
	program_menu_icon  = "money"
	size               = 4
	requires_ntnet     = FALSE
	available_on_ntnet = TRUE
	nanomodule_path    = /datum/nano_module/program/carp_race_betting
	usage_flags        = PROGRAM_ALL
	category           = PROG_MISC

// ---- NanoModule ----

/datum/nano_module/program/carp_race_betting
	name = "Carp Racing"
	/// Authenticated bank account for the current UI session
	var/datum/money_account/authenticated_account = null
	/// HTML result message from the last bet action
	var/last_bet_result = ""

/// Returns the active race datum, or null if unavailable.
/datum/nano_module/program/carp_race_betting/proc/get_race()
	if(carp_race_controller && !QDELETED(carp_race_controller))
		return carp_race_controller.race
	return null

/// Reads the player's worn ID card and updates authenticated_account.
/// Returns: "ok" | "no_card" | "no_account" | "bad_account"
/datum/nano_module/program/carp_race_betting/proc/try_auth(mob/living/carbon/human/user)
	var/obj/item/card/id/I = user.GetIdCard()
	if(!istype(I))
		authenticated_account = null
		return "no_card"
	if(!I.associated_account_number)
		authenticated_account = null
		return "no_account"
	authenticated_account = get_account(I.associated_account_number)
	if(!authenticated_account)
		return "bad_account"
	return "ok"

// ---- UI ----

/datum/nano_module/program/carp_race_betting/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)
// ---- Topic handler ----

/datum/nano_module/program/carp_race_betting/Topic(href, href_list)
	if(..())
		return TRUE
	if(!ishuman(usr))
		return
	try_auth(usr)
	last_bet_result = ""

	if(href_list["action"] == "place_bet")
		var/datum/carp_race/race = get_race()
		if(!authenticated_account)
			last_bet_result = "<span class='bad'>Error: account not authenticated.</span>"
		else if(!race)
			last_bet_result = "<span class='bad'>Races unavailable.</span>"
		else
			var/carp_num   = text2num(href_list["carp_num"])
			var/bet_amount = text2num(href_list["bet_amount"])
			if(!carp_num || !bet_amount)
				last_bet_result = "<span class='bad'>Invalid bet parameters.</span>"
			else
				var/err = race.place_bet(authenticated_account, carp_num, bet_amount)
				if(!err)
					var/cname = get_carp_color_name(carp_num)
					last_bet_result = "<span class='good'>✅ Bet accepted: [bet_amount]T on Carp #[carp_num] ([cname])</span>"
				else
					last_bet_result = "<span class='bad'>❌ [err]</span>"
		SSnano.update_uis(src)

// ---- Preset console for map placement ----

/**
 * Pre-configured modular console with the carp race betting program pre-installed.
 * Place this on the map as a fixed betting kiosk near the race track.
 */
/obj/machinery/computer/modular/preset/carp_race_betting
	default_software = list(/datum/computer_file/program/carp_race_betting)
	autorun_program  = /datum/computer_file/program/carp_race_betting

/datum/nano_module/program/carp_race_betting
	/// Per-player feedback map: player_key -> list("text" = ..., "tone" = ..., "state" = ...)
	var/list/last_bet_results = list()

/datum/nano_module/program/carp_race_betting/proc/get_player_key(mob/user)
	if(!user)
		return null
	if(user.ckey)
		return user.ckey
	return "\ref[user]"

/datum/nano_module/program/carp_race_betting/proc/set_bet_feedback(mob/user, text, tone, race_state)
	var/key = get_player_key(user)
	if(!key)
		return
	if(!islist(last_bet_results))
		last_bet_results = list()
	last_bet_results[key] = list(
		"text" = text,
		"tone" = tone,
		"state" = race_state,
	)

/datum/nano_module/program/carp_race_betting/proc/get_bet_feedback(mob/user, race_state)
	var/key = get_player_key(user)
	if(!key || !islist(last_bet_results))
		return null
	var/list/entry = last_bet_results[key]
	if(!islist(entry))
		return null
	if(entry["state"] != race_state)
		last_bet_results -= key
		return null
	return list(
		"text" = entry["text"],
		"tone" = entry["tone"],
	)

/// Resolves the bank account from the given user's ID card without mutating shared module state.
/datum/nano_module/program/carp_race_betting/proc/resolve_account(mob/living/carbon/human/user)
	if(!ishuman(user))
		return list("status" = "no_card", "account" = null)
	var/obj/item/card/id/I = user.GetIdCard()
	if(!istype(I))
		return list("status" = "no_card", "account" = null)
	if(!I.associated_account_number)
		return list("status" = "no_account", "account" = null)
	var/datum/money_account/acc = get_account(I.associated_account_number)
	if(!istype(acc))
		return list("status" = "bad_account", "account" = null)
	return list("status" = "ok", "account" = acc)

/datum/nano_module/program/carp_race_betting/tgui_interact(mob/user, datum/tgui/ui)
	if(!ishuman(user))
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosCarpRacing", name)
		ui.set_autoupdate(TRUE)
		ui.open()

/datum/nano_module/program/carp_race_betting/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	var/datum/carp_race/race = get_race()

	if(!race)
		data["race_available"] = FALSE
		data["last_bet_result"] = get_bet_feedback(user, -1)
		return data

	var/list/auth = resolve_account(user)
	var/auth_status = auth["status"]
	var/datum/money_account/acc = auth["account"]

	var/status_text = "Unknown"
	var/status_class = "average"
	var/seconds_left = 0
	var/winner_num = null
	var/winner_name = null
	var/winner_color = null

	switch(race.state)
		if(RACE_STATE_IDLE)
			status_text = "Preparing next race..."
			status_class = "average"
		if(RACE_STATE_BETTING)
			seconds_left = round(max(0, race.phase_end_time - world.time) / (1 SECOND))
			status_text = "BETTING OPEN — [seconds_left]s left"
			status_class = "good"
		if(RACE_STATE_COUNTDOWN)
			seconds_left = round(max(0, race.phase_end_time - world.time) / (1 SECOND))
			status_text = "START IN [seconds_left]s — bets closed"
			status_class = "average"
		if(RACE_STATE_RACING)
			status_text = "RACE IN PROGRESS — watch via cameras"
			status_class = "bad"
		if(RACE_STATE_FINISHED)
			if(race.winner)
				winner_num = race.winner.race_number
				winner_name = get_carp_color_name(winner_num)
				winner_color = get_carp_html_color(winner_num)
				status_text = "WINNER: Carp #[winner_num] ([winner_name])"
				status_class = "good"
			else
				status_text = "Race finished."
				status_class = "average"

	var/my_carp = acc ? race.get_bet_by_account(acc.account_number) : 0
	var/my_amount = acc ? race.get_bet_amount_by_account(acc.account_number) : 0

	var/display_pool = 0
	for(var/i in 1 to RACE_CARP_COUNT)
		display_pool += race.get_total_bets_on(i)

	var/list/racers = list()
	for(var/i in 1 to RACE_CARP_COUNT)
		var/cbet = race.get_total_bets_on(i)
		var/pct = display_pool > 0 ? round(cbet / display_pool * 100) : 0
		var/done = FALSE
		for(var/mob/living/simple_animal/hostile/carp/racing/C in race.racers)
			if(C.race_number == i && C.finished)
				done = TRUE
				break
		racers += list(list(
			"num" = i,
			"color_name" = get_carp_color_name(i),
			"html_color" = get_carp_html_color(i),
			"bet_total" = cbet,
			"pct" = pct,
			"done" = done,
			"is_my_bet" = (my_carp == i),
		))

	var/list/place_strs = list("1st", "2nd", "3rd", "4th", "5th", "6th")
	var/list/finish_data = list()
	for(var/i in 1 to LAZYLEN(race.finish_order))
		var/mob/living/simple_animal/hostile/carp/racing/FC = race.finish_order[i]
		if(QDELETED(FC))
			continue
		var/fnum = FC.race_number
		finish_data += list(list(
			"place" = (i >= 1 && i <= length(place_strs)) ? place_strs[i] : "[i]th",
			"num" = fnum,
			"color_name" = get_carp_color_name(fnum),
			"html_color" = get_carp_html_color(fnum),
		))

	data["race_available"] = TRUE
	data["race_state"] = race.state
	data["status_text"] = status_text
	data["status_class"] = status_class
	data["seconds_left"] = seconds_left
	data["winner_num"] = winner_num
	data["winner_name"] = winner_name
	data["winner_color"] = winner_color
	data["betting_open"] = (race.state == RACE_STATE_BETTING)
	data["bets_closed"] = (race.state == RACE_STATE_COUNTDOWN || race.state == RACE_STATE_RACING)
	data["bet_amounts"] = list(50, 100, 250, 500, 1000)
	data["total_pool"] = display_pool
	data["racers"] = racers
	data["finish_order"] = finish_data
	data["min_bet"] = RACE_MIN_BET
	data["max_bet"] = RACE_MAX_BET
	data["last_bet_result"] = get_bet_feedback(user, race.state)

	if(acc)
		data["has_account"] = TRUE
		data["auth_message"] = ""
		data["account_name"] = acc.owner_name
		data["account_balance"] = acc.money
		data["my_carp"] = my_carp
		data["my_carp_name"] = my_carp > 0 ? get_carp_color_name(my_carp) : ""
		data["my_carp_color"] = my_carp > 0 ? get_carp_html_color(my_carp) : ""
		data["my_amount"] = my_amount
	else
		data["has_account"] = FALSE
		data["account_name"] = ""
		data["account_balance"] = 0
		data["my_carp"] = 0
		data["my_carp_name"] = ""
		data["my_carp_color"] = ""
		data["my_amount"] = 0
		switch(auth_status)
			if("no_card")
				data["auth_message"] = "No ID card detected. Insert your ID card into your PDA slot or hold it in your hand."
			if("no_account")
				data["auth_message"] = "No bank account linked to this ID. Visit an ATM."
			if("bad_account")
				data["auth_message"] = "Account not found in NanoBank system."
			else
				data["auth_message"] = "Authentication failed."

	return data

/datum/nano_module/program/carp_race_betting/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	var/mob/user = ui.user
	if(!ishuman(user))
		return FALSE

	switch(action)
		if("dismiss_result")
			var/key = get_player_key(user)
			if(key && islist(last_bet_results))
				last_bet_results -= key
			return TRUE

		if("place_bet")
			var/datum/carp_race/race = get_race()
			var/current_state = race ? race.state : -1
			var/list/auth = resolve_account(user)
			var/datum/money_account/acc = auth["account"]
			if(!acc)
				set_bet_feedback(user, "Error: account not authenticated.", "bad", current_state)
				return TRUE
			if(!race)
				set_bet_feedback(user, "Races unavailable.", "bad", current_state)
				return TRUE

			var/carp_num = isnum(params["carp_num"]) ? params["carp_num"] : text2num(params["carp_num"])
			var/bet_amount = isnum(params["bet_amount"]) ? params["bet_amount"] : text2num(params["bet_amount"])
			var/list/allowed_amounts = list(50, 100, 250, 500, 1000)

			if(!isnum(carp_num) || round(carp_num) != carp_num || carp_num < 1 || carp_num > RACE_CARP_COUNT)
				set_bet_feedback(user, "Invalid carp selection.", "bad", current_state)
				return TRUE
			if(!isnum(bet_amount) || !(bet_amount in allowed_amounts) || bet_amount < RACE_MIN_BET || bet_amount > RACE_MAX_BET)
				set_bet_feedback(user, "Invalid bet amount.", "bad", current_state)
				return TRUE

			var/err = race.place_bet(acc, carp_num, bet_amount)
			if(!err)
				var/cname = get_carp_color_name(carp_num)
				set_bet_feedback(user, "Bet accepted: [bet_amount]T on Carp #[carp_num] ([cname]).", "good", current_state)
			else
				set_bet_feedback(user, "[err]", "bad", current_state)
			SStgui.update_uis(src)
			return TRUE

	return FALSE
