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

	var/time_remaining = get_round_observer_delay_remaining()
	if(!time_remaining)
		return ..()

	var/wait_time = time_to_readable(Ceilm(time_remaining, 1 SECOND))
	var/message = GLOB.round_start_time ? "You can ghost in [wait_time]." : "You can ghost [wait_time] after the round starts."
	to_chat(src, SPAN_WARNING(message))
