SUBSYSTEM_DEF(glide_time_track)
	name = "Glide Time Tracking"
	wait = 10 SECONDS
	flags = SS_NO_INIT
	runlevels = RUNLEVEL_LOBBY | RUNLEVELS_DEFAULT

	var/last_tick_realtime
	var/last_tick_byond_time

/datum/controller/subsystem/glide_time_track/fire()
	var/current_realtime = uptime()
	var/current_byondtime = world.time
	if(!isnull(last_tick_realtime) && current_realtime > last_tick_realtime)
		GLOB.glide_size_multiplier = (current_byondtime - last_tick_byond_time) / (current_realtime - last_tick_realtime)
	last_tick_realtime = current_realtime
	last_tick_byond_time = current_byondtime
