/mob/observer/ghost
	glide_size = 6

/datum/movement_handler/delay/ghost_delay
	delay = 0.35
	next_move

/datum/movement_handler/delay/New(host, delay)
	..()
	src.delay = max(0.35, delay)
