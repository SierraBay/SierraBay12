// This file is used as a reference for Modular Computers Development guide on the wiki. It contains a lot of excess comments, as it is intended as explanation
// for someone who may not be as experienced in coding. When making changes, please try to keep it this way.

// An actual program definition.
/datum/computer_file/program/game
	filename = "arcadec"					// File name, as shown in the file browser program.
	filedesc = "Unknown Game"				// User-Friendly name. In this case, we will generate a random name in constructor.
	program_icon_state = "game"				// Icon state of this program's screen.
	program_menu_icon = "script"
	extended_desc = "Fun for the whole family! Probably not an AAA title, but at least you can download it on the corporate network.."		// A nice description.
	size = 5								// Size in GQ. Integers only. Smaller sizes should be used for utility/low use programs (like this one), while large sizes are for important programs.
	requires_ntnet = FALSE						// This particular program does not require NTNet network conectivity...
	available_on_ntnet = TRUE					// ... but we want it to be available for download.
	nanomodule_path = /datum/nano_module/program/arcade_classic // Path of relevant nano module. The nano module is defined further in the file.
	var/picked_enemy_name
	usage_flags = PROGRAM_ALL

// Blatantly stolen and shortened version from arcade machines. Generates a random enemy name
/datum/computer_file/program/game/proc/random_enemy_name()
	var/name_part1 = pick("the Automatic ", "Farmer ", "Lord ", "Professor ", "the Cuban ", "the Evil ", "the Dread King ", "the Space ", "Lord ", "the Great ", "Duke ", "General ")
	var/name_part2 = pick("Melonoid", "Murdertron", "Sorcerer", "Ruin", "Jeff", "Ectoplasm", "Crushulon", "Uhangoid", "Vhakoid", "Peteoid", "Slime", "Lizard Man", "Unicorn")
	return "[name_part1] [name_part2]"

// When the program is first created, we generate a new enemy name and name ourselves accordingly.
/datum/computer_file/program/game/New()
	..()
	picked_enemy_name = random_enemy_name()
	filedesc = "Defeat [picked_enemy_name]"

// Important in order to ensure that copied versions will have the same enemy name.
/datum/computer_file/program/game/clone()
	var/datum/computer_file/program/game/G = ..()
	G.picked_enemy_name = picked_enemy_name
	return G

// When running the program, we also want to pass our enemy name to the nano module.
/datum/computer_file/program/game/on_startup()
	. = ..()
	if(. && NM)
		var/datum/nano_module/program/arcade_classic/NMC = NM
		NMC.enemy_name = picked_enemy_name


// Nano module the program uses.
// This can be either /datum/nano_module/ or /datum/nano_module/program. The latter is intended for nano modules that are suposed to be exclusively used with modular computers,
// and should generally not be used, as such nano modules are hard to use on other places.
/datum/nano_module/program/arcade_classic
	name = "Classic Arcade"
	available_to_ai = TRUE
	var/player_mana			// Various variables specific to the nano module. In this case, the nano module is a simple arcade game, so the variables store health and other stats.
	var/player_health
	var/enemy_mana
	var/enemy_health
	var/enemy_name = "Greytide Horde"
	var/gameover
	var/information

/datum/nano_module/program/arcade_classic/New()
	..()
	new_game()

// ui_interact handles transfer of data to NanoUI. Keep in mind that data you pass from here is actually sent to the client. In other words, don't send anything you don't want a client
// to see, and don't send unnecessarily large amounts of data (due to laginess).
/datum/nano_module/program/arcade_classic/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

// Three helper procs i've created. These are unique to this particular nano module. If you are creating your own nano module, you'll most likely create similar procs too.
/datum/nano_module/program/arcade_classic/proc/enemy_play()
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

/datum/nano_module/program/arcade_classic/proc/check_gameover()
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

/datum/nano_module/program/arcade_classic/proc/new_game()
	player_mana = 10
	player_health = 30
	enemy_mana = 20
	enemy_health = 45
	gameover = FALSE
	information = "A new game has started!"



/datum/nano_module/program/arcade_classic/Topic(href, href_list)
	if(..())		// Always begin your Topic() calls with a parent call!
		return 1
	if(href_list["new_game"])
		new_game()
		return 1	// Returning 1 (TRUE) in Topic automatically handles UI updates.
	if(gameover)	// If the game has already ended, we don't want the following three topic calls to be processed at all.
		return 1	// Instead of adding checks into each of those three, we can easily add this one check here to reduce on code copy-paste.
	if(href_list["attack"])
		var/damage = rand(2, 6)
		information = "You attack for [damage] damage."
		playsound(program.holder.loc, pick('mods/newUI/sound/attack1.ogg', 'mods/newUI/sound/attack2.ogg'), 50, 1)//[SIERRA-ADD]
		enemy_health -= damage
		enemy_play()
		check_gameover()
		return 1
	if(href_list["heal"])
		var/healfor = rand(6, 8)
		var/cost = rand(1, 3)
		information = "You heal yourself for [healfor] damage, using [cost] energy in the process."
		playsound(program.holder.loc, pick('mods/newUI/sound/heal1.ogg', 'mods/newUI/sound/heal2.ogg'), 50, 1)//[SIERRA-ADD]
		player_health += healfor
		player_mana -= cost
		enemy_play()
		check_gameover()
		return 1
	if(href_list["regain_mana"])
		var/regen = rand(4, 7)
		information = "You rest of a while, regaining [regen] energy."
		playsound(program.holder.loc, pick('mods/newUI/sound/-mana2.ogg', 'mods/newUI/sound/-mana1.ogg'), 50, 1)//[SIERRA-ADD]
		player_mana += regen
		enemy_play()
		check_gameover()
		return 1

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
