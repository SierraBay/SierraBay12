/mob/observer/ghost/view_manfiest()
	set name = "Show Crew Manifest"
	set category = "Ghost"

	var/datum/nano_module/manifest/ui  = new /datum/nano_module/manifest(src)
	ui.ooc = TRUE
	ui.ui_interact(src)

/mob/living/ghost()
	if(!client)
		return
	if(stat == DEAD || client.holder || admin_paralyzed)
		return ..()

	var/ghost_delay_after_connect = 30 MINUTES
	var/time_remaining = client.connection_time + ghost_delay_after_connect - world.time
	if(time_remaining <= 0)
		return ..()

	var/wait_time = time_to_readable(Ceilm(time_remaining, 1 SECOND))
	to_chat(src, SPAN_WARNING("You must wait [wait_time] before you can ghost."))
