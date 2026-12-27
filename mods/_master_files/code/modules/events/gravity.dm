/datum/event/gravity
	announceWhen = -1 // Never on a timer: start() announces it, and only if the generator was really shut down

/datum/event/gravity/start()
	var/obj/machinery/gravity_generator/main/GG = GLOB.station_gravity_generator
	if(!GG || !(GG.z in affecting_z))
		log_debug("The gravity generator was not found while trying to start an event.")
		return
	if(!GG.breaker)
		return

	GG.set_state(FALSE)
	announce()

// The generator stays off until someone restarts it by hand, and it announces the full charge itself.
/datum/event/gravity/end()
	return
