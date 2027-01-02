SUBSYSTEM_DEF(radiation)
	name = "Radiation"
	wait = 2 SECONDS
	priority = SS_PRIORITY_RADIATION
	flags = SS_NO_INIT

	var/list/sources = list()			// all radiation source datums
	var/list/sources_assoc = list()		// Sources indexed by turf for de-duplication.
	var/list/resistance_cache = list()	// Cache of turf's radiation resistance.

	var/list/sources_by_z // [SIERRA-ADD] Rebuilt on demand after source changes.

	var/list/current_sources   = list()
	var/list/current_res_cache = list()
	var/list/listeners         = list()

/datum/controller/subsystem/radiation/fire(resumed = FALSE)
	if (!resumed)
		current_sources = sources.Copy()
		current_res_cache = resistance_cache.Copy()
		listeners = GLOB.alive_mobs.Copy()

	while(length(current_sources))
		var/datum/radiation_source/S = current_sources[length(current_sources)]
		LIST_DEC(current_sources)

		if(QDELETED(S))
			remove_source(S) // [SIERRA-EDIT]
		else if(S.decay)
			S.update_rad_power(S.rad_power - config.radiation_decay_rate)
		if (MC_TICK_CHECK)
			return

	while(length(current_res_cache))
		var/turf/T = current_res_cache[length(current_res_cache)]
		LIST_DEC(current_res_cache)

		if(QDELETED(T))
			resistance_cache -= T
		else if((length(T.contents) + 1) != resistance_cache[T])
			resistance_cache -= T // If its stale REMOVE it! It will get added if its needed.
		if (MC_TICK_CHECK)
			return

	if(!length(sources))
		listeners.Cut()

	while(length(listeners))
		var/atom/A = listeners[length(listeners)]
		LIST_DEC(listeners)

		if(!QDELETED(A))
			var/atom/location = A.loc
			var/rads = 0
			if(istype(location))
				rads = location.get_rads()
			if(rads)
				A.rad_act(rads)
		if (MC_TICK_CHECK)
			return


/datum/controller/subsystem/radiation/UpdateStat(time)
	if (PreventUpdateStat(time))
		return ..()
	..("Sources: [length(sources)] Cache: [length(resistance_cache)]")


// [SIERRA-ADD] Keep the original source order within each Z-level.
/datum/controller/subsystem/radiation/proc/rebuild_source_levels()
	sources_by_z = list()
	for(var/datum/radiation_source/source as anything in sources)
		var/turf/origin = source.source_turf
		if(!origin)
			continue
		var/level_key = "[origin.z]"
		var/list/level_sources = sources_by_z[level_key]
		if(!level_sources)
			level_sources = list()
			sources_by_z[level_key] = level_sources
		level_sources += source

/datum/controller/subsystem/radiation/proc/remove_source(datum/radiation_source/source)
	sources -= source
	sources_by_z = null
// [/SIERRA-ADD]

// Ray trace from active radiation sources on this Z-level to T and return the strongest effect.
/datum/controller/subsystem/radiation/proc/get_rads_at_turf(turf/T)
	. = 0
	if(!istype(T))
		return

	if(!sources_by_z) // [SIERRA-ADD]
		rebuild_source_levels() // [SIERRA-ADD]
	for(var/datum/radiation_source/source as anything in sources_by_z["[T.z]"]) // [SIERRA-EDIT]
		if(source.rad_power < .)
			continue // Already being affected by a stronger source
		if(source.respect_maint)
			var/area/A = T.loc
			if(A.area_flags & AREA_FLAG_RAD_SHIELDED)
				continue // In shielded area

		var/dist = get_dist(source.source_turf, T)
		if(dist > source.range)
			continue // Too far to possibly affect
		if(source.flat)
			. = max(., source.rad_power)
			continue // No need to ray trace for flat  field

		// Okay, now ray trace to find resistence!
		var/turf/origin = source.source_turf
		var/working = source.rad_power
		while(origin != T)
			origin = get_step_towards(origin, T) //Raytracing
			if(!resistance_cache[origin]) //Only get the resistance if we don't already know it.
				origin.calc_rad_resistance()
			if(origin.cached_rad_resistance)
				working = round((working / (origin.cached_rad_resistance * config.radiation_resistance_multiplier)), 0.1)
			if((working <= .) || (working <= RADIATION_THRESHOLD_CUTOFF))
				break // Already affected by a stronger source (or its zero...)
		. = max((working / (dist ** 2)), .) //Butchered version of the inverse square law. Works for this purpose
		if(. <= RADIATION_THRESHOLD_CUTOFF)
			. = 0

// Add a radiation source instance to the repository.  It will override any existing source on the same turf.
/datum/controller/subsystem/radiation/proc/add_source(datum/radiation_source/S)
	if(!isturf(S.source_turf))
		return
	var/datum/radiation_source/existing = sources_assoc[S.source_turf]
	if(existing)
		qdel(existing)
	sources += S
	sources_assoc[S.source_turf] = S
	sources_by_z = null // [SIERRA-ADD]

// Creates a temporary radiation source that will decay
/datum/controller/subsystem/radiation/proc/radiate(source, power) //Sends out a radiation pulse, taking walls into account
	if(!(source && power)) //Sanity checking
		return
	var/datum/radiation_source/S = new()
	S.source_turf = get_turf(source)
	S.update_rad_power(power)
	add_source(S)

// Sets the radiation in a range to a constant value.
/datum/controller/subsystem/radiation/proc/flat_radiate(source, power, range, respect_maint = FALSE)
	if(!(source && power && range))
		return
	var/datum/radiation_source/S = new()
	S.flat = TRUE
	S.range = range
	S.respect_maint = respect_maint
	S.source_turf = get_turf(source)
	S.update_rad_power(power)
	add_source(S)

// Irradiates a full Z-level. Hacky way of doing it, but not too expensive.
/datum/controller/subsystem/radiation/proc/z_radiate(atom/source, power, respect_maint = FALSE)
	if(!(power && source))
		return
	var/turf/epicentre = locate(round(world.maxx / 2), round(world.maxy / 2), source.z)
	flat_radiate(epicentre, power, world.maxx, respect_maint)
