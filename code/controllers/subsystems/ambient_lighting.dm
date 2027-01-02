#define MAX_AMBIENT_GROUP_INDEX MAX_FLAG_INDEX


SUBSYSTEM_DEF(ambient_lighting)
	name = "Ambient Lighting"
	wait = 1
	priority = SS_PRIORITY_LIGHTING
	init_order = SS_INIT_AMBIENT_LIGHT
	runlevels = RUNLEVEL_LOBBY | RUNLEVELS_GAME

	/// Bitfield of free ambience group indices / channels
	var/static/free_group_flags = FLAGS_ON

	/// Sparse list of ambient group instances
	var/static/list/datum/ambient_group/groups = new (MAX_AMBIENT_GROUP_INDEX)

	/// The number of ambient groups currently provisioned
	var/static/group_count = 0

	/// The index of the space ambient group, if one exists
	var/static/space_group_index = 0

	/// Fifo queue of turfs that require an ambient lighting update
	var/static/list/turf/queue = list()

	// [SIERRA-ADD] - Deferred per-z ambient group flushes gated on active client observation.
	/// Ambient groups with at least one z-level whose applied color lags target_c*.
	var/static/list/datum/ambient_group/dirty_groups = list()

	/// Currently active incremental Stage 2 corner flush state.
	var/static/datum/ambient_group/flush_group
	var/static/flush_z = 0
	var/static/list/flush_corners
	var/static/list/flush_added_turfs
	var/static/flush_index = 1
	var/static/flush_dr = 0
	var/static/flush_dg = 0
	var/static/flush_db = 0
	// [/SIERRA-ADD]


/datum/controller/subsystem/ambient_lighting/UpdateStat(time)
	if (PreventUpdateStat(time))
		return ..()
	..({"\
		Queue: [length(queue)] | \
		Pending: [length(dirty_groups)][flush_group ? " (flushing z[flush_z])" : ""] | \
		Groups: [group_count]/[MAX_AMBIENT_GROUP_INDEX] | \
		Space: [config.starlight ? (space_group_index < 0 ? "ERROR" : "OK") : "OFF"]\
	"})


/datum/controller/subsystem/ambient_lighting/Recover()
	queue = list()
	// [SIERRA-ADD]
	dirty_groups = list()
	clear_flush_state()
	// [/SIERRA-ADD]
	for (var/turf/turf)
		CLEAR_FLAGS(turf.turf_flags, TURF_AMBIENT_LIGHT_UPDATE_QUEUED)
		turf.ambient_active = FALSE


/datum/controller/subsystem/ambient_lighting/fire(resumed, no_mc_tick)
	var/queue_length = length(queue)
	if (queue_length) // [SIERRA-EDIT] - Do not early-return before checking deferred group flushes.
		var/datum/ambient_group/space_group
		if (config.starlight)
			if (!space_group_index)
				space_group_index = create_group(SSskybox.background_color, config.starlight)
			else if (space_group_index > 0)
				space_group = groups[space_group_index]
		for (var/queue_index in 1 to queue_length)
			var/turf/turf = queue[queue_index]
			if (QDELETED(turf) || !GET_FLAGS(turf.turf_flags, TURF_AMBIENT_LIGHT_UPDATE_QUEUED))
				continue
			FLIP_FLAGS(turf.turf_flags, TURF_AMBIENT_LIGHT_UPDATE_QUEUED)
			if (turf.is_outside())
				var/needs_ambience = TURF_IS_DYNAMICALLY_LIT_UNSAFE(turf)
				if (!needs_ambience)
					for (var/turf/neighbour as anything in RANGE_TURFS(turf, 1))
						if (TURF_IS_DYNAMICALLY_LIT_UNSAFE(neighbour))
							needs_ambience = TRUE
							break
				if (needs_ambience)
					var/obj/overmap/visitable/sector/exoplanet/exoplanet = map_sectors["[turf.z]"]
					if (!istype(exoplanet))
						space_group?.add_turf(turf)
					else if (exoplanet.ambient_group_index)
						groups[exoplanet.ambient_group_index]?.add_turf(turf)
			else if (turf.ambient_group_flags)
				for (var/group_index in 1 to MAX_AMBIENT_GROUP_INDEX)
					groups[group_index]?.remove_turf(turf)
					if (!turf.ambient_group_flags)
						break
			if (no_mc_tick)
				if (queue_index % 100)
					continue
				CHECK_TICK
			else if (MC_TICK_CHECK)
				queue.Cut(1, queue_index + 1)
				return
		LIST_RESIZE(queue, 0)

	// [SIERRA-ADD] - Flush pending group color changes only for observed z-levels.
	if (flush_group)
		if (continue_flush(no_mc_tick))
			return
	if (!length(dirty_groups))
		return
	var/list/observed_z = collect_observed_z()
	if (!length(observed_z))
		return
	for (var/datum/ambient_group/group as anything in dirty_groups.Copy())
		if (QDELETED(group) || !length(group.pending_z))
			dirty_groups -= group
			continue
		for (var/z in group.pending_z.Copy())
			if (!observed_z["[z]"])
				continue
			if (!start_flush(group, z, no_mc_tick))
				continue
			if (continue_flush(no_mc_tick))
				return
	// [/SIERRA-ADD]


// [SIERRA-ADD]
/datum/controller/subsystem/ambient_lighting/proc/clear_flush_state()
	flush_group = null
	flush_z = 0
	flush_corners = null
	flush_added_turfs = null
	flush_index = 1
	flush_dr = 0
	flush_dg = 0
	flush_db = 0


/datum/controller/subsystem/ambient_lighting/proc/collect_observed_z()
	var/list/observed = list()
	for (var/client/C as anything in GLOB.clients)
		var/turf/eye_turf = get_turf(C.eye)
		if (!eye_turf)
			continue
		var/ez = eye_turf.z
		if (observed["[ez]"])
			continue
		for (var/cz in GetConnectedZlevels(ez))
			observed["[cz]"] = TRUE
	return observed


/datum/controller/subsystem/ambient_lighting/proc/start_flush(datum/ambient_group/group, z, no_mc_tick)
	group.pending_z -= z
	if (!length(group.pending_z))
		dirty_groups -= group
	if (z > length(group.member_turfs_by_z))
		return FALSE
	var/list/z_turfs = group.member_turfs_by_z[z]
	if (!length(z_turfs))
		group.sync_applied_z(z, group.target_cr, group.target_cg, group.target_cb)
		return FALSE
	var/app_cr = group.applied_cr_by_z[z]
	var/app_cg = group.applied_cg_by_z[z]
	var/app_cb = group.applied_cb_by_z[z]
	var/dr = group.target_cr - app_cr
	var/dg = group.target_cg - app_cg
	var/db = group.target_cb - app_cb
	if (!dr && !dg && !db)
		return FALSE

	// Stage 1: atomically advance turf.ambient_light_old_* and ambient_active,
	// collecting live unique corners and neighbor weights (1..4) for Stage 2.
	// Building weights here avoids stale/orphaned corner refs when turfs change or initialize late.
	var/new_non_zero = (group.target_cr || group.target_cg || group.target_cb)
	var/snap_eps = LIGHTING_ROUND_VALUE * 0.5
	var/list/z_corners = list()
	for (var/turf/turf as anything in z_turfs)
		var/nr = turf.ambient_light_old_r + dr
		var/ng = turf.ambient_light_old_g + dg
		var/nb = turf.ambient_light_old_b + db
		// Snap float32 cancellation residue below half a lighting quantum back to exact zero.
		if (abs(nr) < snap_eps)
			nr = 0
		if (abs(ng) < snap_eps)
			ng = 0
		if (abs(nb) < snap_eps)
			nb = 0
		turf.ambient_light_old_r = nr
		turf.ambient_light_old_g = ng
		turf.ambient_light_old_b = nb
		if (new_non_zero || nr || ng || nb)
			if (!turf.ambient_active)
				turf.ambient_active = TRUE
				SSlighting.total_ambient_turfs += 1
		else if (turf.ambient_active)
			turf.ambient_active = FALSE
			SSlighting.total_ambient_turfs -= 1
		if (turf.corners)
			for (var/datum/lighting_corner/corner in turf.corners)
				z_corners[corner] = (z_corners[corner] || 0) + 1
	group.sync_applied_z(z, group.target_cr, group.target_cg, group.target_cb)

	// Stage 2: incrementally update each unique corner once with its exact neighbor weight (1..4).
	if (!length(z_corners))
		return FALSE
	flush_group = group
	flush_z = z
	flush_corners = z_corners
	flush_added_turfs = null
	flush_index = 1
	flush_dr = dr
	flush_dg = dg
	flush_db = db
	return TRUE


/datum/controller/subsystem/ambient_lighting/proc/continue_flush(no_mc_tick)
	if (QDELETED(flush_group) || !flush_corners)
		clear_flush_state()
		return FALSE
	var/total = length(flush_corners)
	var/dr = flush_dr
	var/dg = flush_dg
	var/db = flush_db
	while (flush_index <= total)
		var/datum/lighting_corner/corner = flush_corners[flush_index]
		var/weight = flush_corners[corner]
		flush_index++
		if (weight > 0 && !QDELETED(corner))
			flush_corners[corner] = 0
			corner.update_ambient_lumcount(dr * weight, dg * weight, db * weight)
		if (!(flush_index & 63))
			if (no_mc_tick)
				CHECK_TICK
			else if (MC_TICK_CHECK)
				return TRUE
	clear_flush_state()
	return FALSE
// [/SIERRA-ADD]


/// Set up an ambient group, returning its index or -1 if the pool is exhausted
/datum/controller/subsystem/ambient_lighting/proc/create_group(color, multiplier)
	if (free_group_flags)
		for (var/group_index in 1 to MAX_AMBIENT_GROUP_INDEX)
			if (!HAS_BIT(free_group_flags, group_index))
				continue
			CLEAR_BIT(free_group_flags, group_index)
			groups[group_index] = new /datum/ambient_group (color, multiplier, group_index)
			return group_index
	return -1


/// Removes turf from all ambient groups it is part of, if any
/datum/controller/subsystem/ambient_lighting/proc/clean_turf(turf/turf)
	if (!turf.ambient_group_flags)
		return
	for (var/datum/ambient_group/group as anything in groups)
		if (!group)
			continue
		if (GET_FLAGS(turf.ambient_group_flags, group.group_flag))
			group.remove_turf(turf)
		if (!turf.ambient_group_flags)
			return


/datum/ambient_group
	/// The index of this group in SSambient_lighting.groups
	var/group_index

	/// The flag at position group_index; for turf.ambient_group_flags
	var/group_flag

	/** A sparse list(list(turf, ...),...). Inner list positions match world z levels and contain turfs
	of that z that are members of this group */
	var/list/member_turfs_by_z = list()

	// [SIERRA-ADD] - Per-z applied per-corner rounded quantum (exact match to turf.ambient_light_old_* contribution).
	var/list/applied_cr_by_z = list()
	var/list/applied_cg_by_z = list()
	var/list/applied_cb_by_z = list()

	/// Z-levels whose applied_c* differs from target_c*.
	var/list/pending_z = list()

	/// Target per-corner rounded quantum (LIGHTING_ROUND_VALUE).
	var/target_cr = 0
	var/target_cg = 0
	var/target_cb = 0
	// [/SIERRA-ADD]

	/// Red channel illumination applied by this group (4 * target_cr). Do not modify directly - use group.set_color()
	var/apparent_r = 0

	/// Green channel illumination applied by this group (4 * target_cg). Do not modify directly - use group.set_color()
	var/apparent_g = 0

	/// Blue channel illumination applied by this group (4 * target_cb). Do not modify directly - use group.set_color()
	var/apparent_b = 0


/datum/ambient_group/Destroy()
	SSambient_lighting.groups[group_index] = null
	SSambient_lighting.free_group_flags |= group_flag
	--SSambient_lighting.group_count
	// [SIERRA-ADD]
	SSambient_lighting.dirty_groups -= src
	if (SSambient_lighting.flush_group == src)
		SSambient_lighting.clear_flush_state()
	// [/SIERRA-ADD]
	for (var/list/z_turfs in member_turfs_by_z)
		for (var/turf/turf as anything in z_turfs)
			CLEAR_FLAGS(turf.ambient_group_flags, group_flag)
	LAZYCLEARLIST(member_turfs_by_z)
	// [SIERRA-ADD]
	LAZYCLEARLIST(applied_cr_by_z)
	LAZYCLEARLIST(applied_cg_by_z)
	LAZYCLEARLIST(applied_cb_by_z)
	LAZYCLEARLIST(pending_z)
	// [/SIERRA-ADD]
	return ..()


/datum/ambient_group/New(color, multiplier, index)
	group_index = index
	group_flag = RFLAG(index)
	++SSambient_lighting.group_count
	set_color(color, multiplier)


// [SIERRA-EDIT] - Quantized per-corner target (fixes missing abs() and rounding drift), O(z) coalescing, deferred flush.
/datum/ambient_group/proc/set_color(color, multiplier)
	if (!color)
		return
	multiplier = max(multiplier, 0)
	var/list/new_parts = rgb2num(color)
	var/new_cr = round(((new_parts[1] / 255) * multiplier) / 4, LIGHTING_ROUND_VALUE)
	var/new_cg = round(((new_parts[2] / 255) * multiplier) / 4, LIGHTING_ROUND_VALUE)
	var/new_cb = round(((new_parts[3] / 255) * multiplier) / 4, LIGHTING_ROUND_VALUE)
	if (new_cr == target_cr && new_cg == target_cg && new_cb == target_cb)
		return
	target_cr = new_cr
	target_cg = new_cg
	target_cb = new_cb
	apparent_r = new_cr * 4
	apparent_g = new_cg * 4
	apparent_b = new_cb * 4
	for (var/z in 1 to length(member_turfs_by_z))
		if (!length(member_turfs_by_z[z]))
			continue
		if (applied_cr_by_z[z] != target_cr || applied_cg_by_z[z] != target_cg || applied_cb_by_z[z] != target_cb)
			pending_z |= z
		else
			pending_z -= z
	if (length(pending_z))
		SSambient_lighting.dirty_groups |= src
	else
		SSambient_lighting.dirty_groups -= src


/datum/ambient_group/proc/sync_applied_z(z, cr, cg, cb)
	if (z > length(applied_cr_by_z))
		LIST_RESIZE(applied_cr_by_z, z)
		LIST_RESIZE(applied_cg_by_z, z)
		LIST_RESIZE(applied_cb_by_z, z)
	applied_cr_by_z[z] = cr
	applied_cg_by_z[z] = cg
	applied_cb_by_z[z] = cb


/// Adds group ambient light amounts to turf (legacy helper kept synchronous)
/datum/ambient_group/proc/set_ambient_light(turf/turf)
	if (QDELETED(src) || QDELETED(turf))
		return
	turf.add_ambient_light_raw(apparent_r, apparent_g, apparent_b)


/// Removes group ambient light amounts from turf (legacy helper kept synchronous)
/datum/ambient_group/proc/remove_ambient_light(turf/turf)
	if (QDELETED(src) || QDELETED(turf))
		return
	turf.add_ambient_light_raw(-apparent_r, -apparent_g, -apparent_b)


/// Adds turf to this group if not a member, updating per-z light immediately
/datum/ambient_group/proc/add_turf(turf/turf)
	if (QDELETED(src) || QDELETED(turf))
		return
	if (GET_FLAGS(turf.ambient_group_flags, group_flag))
		return //Already a member
	var/turf_z = turf.z
	if (turf_z > length(member_turfs_by_z))
		LIST_RESIZE(member_turfs_by_z, turf_z)
		LIST_RESIZE(applied_cr_by_z, turf_z)
		LIST_RESIZE(applied_cg_by_z, turf_z)
		LIST_RESIZE(applied_cb_by_z, turf_z)
	var/list/z_turfs = member_turfs_by_z[turf_z]
	if (!length(z_turfs))
		if (!z_turfs)
			z_turfs = list()
			member_turfs_by_z[turf_z] = z_turfs
		applied_cr_by_z[turf_z] = target_cr
		applied_cg_by_z[turf_z] = target_cg
		applied_cb_by_z[turf_z] = target_cb
	var/app_cr = applied_cr_by_z[turf_z]
	var/app_cg = applied_cg_by_z[turf_z]
	var/app_cb = applied_cb_by_z[turf_z]
	z_turfs |= turf
	SET_FLAGS(turf.ambient_group_flags, group_flag)

	if (!turf.corners || !turf.lighting_corners_initialised)
		turf.generate_missing_corners()
	if (SSambient_lighting.flush_group == src && SSambient_lighting.flush_z == turf_z)
		LAZYSET(SSambient_lighting.flush_added_turfs, turf, TRUE)

	turf.ambient_light_old_r += app_cr
	turf.ambient_light_old_g += app_cg
	turf.ambient_light_old_b += app_cb
	if (app_cr || app_cg || app_cb || turf.ambient_light_old_r || turf.ambient_light_old_g || turf.ambient_light_old_b)
		if (!turf.ambient_active)
			turf.ambient_active = TRUE
			SSlighting.total_ambient_turfs += 1
	if (turf.corners && (app_cr || app_cg || app_cb))
		for (var/datum/lighting_corner/corner in turf.corners)
			corner.update_ambient_lumcount(app_cr, app_cg, app_cb)


/// Removes turf from this group if a member, updating per-z light immediately
/datum/ambient_group/proc/remove_turf(turf/turf)
	if (QDELETED(src) || QDELETED(turf))
		return
	if (!GET_FLAGS(turf.ambient_group_flags, group_flag))
		return
	var/turf_z = turf.z
	if (turf_z > length(member_turfs_by_z))
		CRASH("Attempt to remove member turf with Z greater than local max -- this turf is not a member")
	var/app_cr = applied_cr_by_z[turf_z]
	var/app_cg = applied_cg_by_z[turf_z]
	var/app_cb = applied_cb_by_z[turf_z]
	var/in_flush = (SSambient_lighting.flush_group == src && SSambient_lighting.flush_z == turf_z && SSambient_lighting.flush_corners)
	var/was_added_during_flush = FALSE
	if (in_flush && LAZYACCESS(SSambient_lighting.flush_added_turfs, turf))
		LAZYREMOVE(SSambient_lighting.flush_added_turfs, turf)
		was_added_during_flush = TRUE

	var/snap_eps = LIGHTING_ROUND_VALUE * 0.5
	turf.ambient_light_old_r -= app_cr
	turf.ambient_light_old_g -= app_cg
	turf.ambient_light_old_b -= app_cb
	if (abs(turf.ambient_light_old_r) < snap_eps)
		turf.ambient_light_old_r = 0
	if (abs(turf.ambient_light_old_g) < snap_eps)
		turf.ambient_light_old_g = 0
	if (abs(turf.ambient_light_old_b) < snap_eps)
		turf.ambient_light_old_b = 0
	if (!turf.ambient_light_old_r && !turf.ambient_light_old_g && !turf.ambient_light_old_b && turf.ambient_active)
		turf.ambient_active = FALSE
		SSlighting.total_ambient_turfs -= 1

	if (turf.corners)
		var/list/flush_corners = in_flush && !was_added_during_flush ? SSambient_lighting.flush_corners : null
		for (var/datum/lighting_corner/corner in turf.corners)
			var/rem_r = app_cr
			var/rem_g = app_cg
			var/rem_b = app_cb
			if (flush_corners)
				var/pending_w = flush_corners[corner]
				if (pending_w > 0)
					flush_corners[corner] = pending_w - 1
					rem_r -= SSambient_lighting.flush_dr
					rem_g -= SSambient_lighting.flush_dg
					rem_b -= SSambient_lighting.flush_db
			if (rem_r || rem_g || rem_b)
				corner.update_ambient_lumcount(-rem_r, -rem_g, -rem_b)

	CLEAR_FLAGS(turf.ambient_group_flags, group_flag)
	var/list/z_turfs = member_turfs_by_z[turf_z]
	z_turfs -= turf
	if (!length(z_turfs))
		pending_z -= turf_z
		if (!length(pending_z))
			SSambient_lighting.dirty_groups -= src
// [/SIERRA-EDIT]


#undef MAX_AMBIENT_GROUP_INDEX