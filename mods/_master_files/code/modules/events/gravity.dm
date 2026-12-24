/datum/event/gravity
	announceWhen = 0 // Same tick as start(): the ship may leave the cloud before any delay runs out
	/// Whether this event has actually shut the generator down.
	var/generator_tripped = FALSE

/datum/event/gravity/start()
	var/obj/machinery/gravity_generator/main/GG = GLOB.station_gravity_generator
	if(!GG || !(GG.z in affecting_z))
		log_debug("The gravity generator was not found while trying to start an event.")
		return
	if(!GG.breaker)
		return

	GG.set_state(FALSE)
	generator_tripped = TRUE

/datum/event/gravity/announce()
	if(generator_tripped)
		..()

// The generator stays off until someone restarts it by hand, and it announces the full charge itself.
/datum/event/gravity/end()
	return
