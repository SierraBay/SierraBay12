/mob/observer/ghost/view_manfiest()
	set name = "Show Crew Manifest"
	set category = "Ghost"

	var/datum/nano_module/manifest/ui  = new /datum/nano_module/manifest(src)
	ui.ooc = TRUE
	ui.ui_interact(src)

/proc/get_round_observer_delay_remaining()
	var/observer_join_delay = 30 MINUTES
	return max(0, observer_join_delay - round_duration_in_ticks)

/mob/living/ghost()
	if(!client)
		return
	if(stat == DEAD || client.holder || admin_paralyzed)
		return ..()

	var/required_playtime = 30 MINUTES
	var/time_remaining = required_playtime - get_round_living_playtime()
	if(time_remaining <= 0)
		return ..()

	var/wait_time = time_to_readable(Ceilm(time_remaining, 1 SECOND))
	to_chat(src, SPAN_WARNING("You must spend another [wait_time] as a living character before you can ghost."))
