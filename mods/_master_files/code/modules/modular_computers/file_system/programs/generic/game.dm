/datum/nano_module/program/arcade_classic/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/arcade_classic/tgui_state(mob/user)
	return program ? ..() : GLOB.tgui_self_state

/datum/nano_module/program/arcade_classic/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	if(program && (!program.computer?.on || !program.computer.host_status()))
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosArcadeClassic", "Defeat [enemy_name]")
		if(!program)
			ui.set_autoupdate(FALSE)
		ui.open()

/datum/nano_module/program/arcade_classic/tgui_static_data(mob/user)
	var/list/data = list()
	data["player_max_health"] = 30
	data["player_max_mana"] = 10
	data["enemy_max_health"] = 45
	data["enemy_max_mana"] = 20
	data["PC_stationdate"] = stationdate2text()
	return data

/datum/nano_module/program/arcade_classic/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	if(!program)
		data["PC_hasheader"] = FALSE
	data["player_health"] = player_health
	data["player_mana"] = player_mana
	data["enemy_health"] = enemy_health
	data["enemy_mana"] = enemy_mana
	data["enemy_name"] = enemy_name
	data["gameover"] = !!gameover
	data["information"] = information
	return data

/datum/nano_module/program/arcade_classic/proc/play_arcade_sound(list/sound_pool)
	var/atom/sound_source = program?.holder?.loc
	if(sound_source && length(sound_pool))
		playsound(sound_source, pick(sound_pool), 50, 1)

/datum/nano_module/program/arcade_classic/enemy_play()
	if((enemy_mana < 5) && prob(60))
		var/steal = rand(2, 3)
		player_mana -= steal
		enemy_mana += steal
		information += " [enemy_name] steals [steal] of your power!"
		play_arcade_sound(list('mods/newUI/sound/-mana1.ogg', 'mods/newUI/sound/-mana2.ogg'))
	else if((enemy_health < 15) && (enemy_mana > 3) && prob(80))
		var/healamt = min(rand(3, 5), enemy_mana)
		enemy_mana -= healamt
		enemy_health += healamt
		information += " [enemy_name] heals for [healamt] health!"
		play_arcade_sound(list('mods/newUI/sound/heal1.ogg', 'mods/newUI/sound/heal2.ogg'))
	else
		var/dam = rand(3, 6)
		player_health -= dam
		information += " [enemy_name] attacks for [dam] damage!"
		play_arcade_sound(list('mods/newUI/sound/gethit1.ogg', 'mods/newUI/sound/gethit2.ogg'))

/datum/nano_module/program/arcade_classic/check_gameover()
	if((player_health <= 0) || (player_mana <= 0))
		if(enemy_health <= 0)
			information += " You have defeated [enemy_name], but you have died in the fight!"
		else
			information += " You have been defeated by [enemy_name]!"
		play_arcade_sound(list('mods/newUI/sound/p_death.ogg'))
		gameover = TRUE
		return TRUE
	if(enemy_health <= 0)
		gameover = TRUE
		information += " Congratulations! You have defeated [enemy_name]!"
		play_arcade_sound(list('mods/newUI/sound/e_death.ogg'))
		return TRUE
	return FALSE

/datum/nano_module/program/arcade_classic/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	if(..())
		return TRUE
	if(program && (!program.computer?.on || !program.computer.host_status()))
		return FALSE

	switch(action)
		if("new_game")
			new_game()
			return TRUE
		if("attack")
			if(gameover)
				return TRUE
			var/damage = rand(2, 6)
			information = "You attack for [damage] damage."
			play_arcade_sound(list('mods/newUI/sound/attack1.ogg', 'mods/newUI/sound/attack2.ogg'))
			enemy_health -= damage
			enemy_play()
			check_gameover()
			return TRUE
		if("heal")
			if(gameover)
				return TRUE
			var/healfor = rand(6, 8)
			var/cost = rand(1, 3)
			information = "You heal yourself for [healfor] damage, using [cost] energy in the process."
			play_arcade_sound(list('mods/newUI/sound/heal1.ogg', 'mods/newUI/sound/heal2.ogg'))
			player_health += healfor
			player_mana -= cost
			enemy_play()
			check_gameover()
			return TRUE
		if("regain_mana")
			if(gameover)
				return TRUE
			var/regen = rand(4, 7)
			information = "You rest for a while, regaining [regen] energy."
			play_arcade_sound(list('mods/newUI/sound/-mana2.ogg', 'mods/newUI/sound/-mana1.ogg'))
			player_mana += regen
			enemy_play()
			check_gameover()
			return TRUE

	return FALSE
