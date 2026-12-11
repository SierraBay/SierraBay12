#define PIXEL_SHIFT_SPEED 60 // Pixels per second while holding a direction.

/datum/component/pixel_shift
	dupe_mode = COMPONENT_DUPE_UNIQUE
	/// Whether the mob is pixel shifted or not
	var/is_shifted = FALSE
	/// If we are in the shifting setting.
	var/shifting = TRUE
	/// Takes the four cardinal direction defines. Any atoms moving into this atom's tile will be allowed to from the added directions.
	var/passthroughable = NONE
	var/maximum_pixel_shift = 12
	var/passable_shift_threshold = 8
	var/last_shift_direction = NONE
	var/last_shift_time
	var/shift_credit = 0

/datum/component/pixel_shift/Initialize(...)
	. = ..()
	if(!isliving(parent))
		return COMPONENT_INCOMPATIBLE

/datum/component/pixel_shift/RegisterWithParent()
	RegisterSignal(parent, COMSIG_KB_MOB_PIXEL_SHIFT_DOWN, PROC_REF(pixel_shift_down))
	RegisterSignal(parent, COMSIG_KB_MOB_PIXEL_SHIFT_UP, PROC_REF(pixel_shift_up))
	RegisterSignals(parent, list(COMSIG_MOVABLE_MOVED, COMSIG_MOB_UPDATE_LYING_BUCKLED_VERBSTATUS), PROC_REF(unpixel_shift))
	RegisterSignal(parent, COMSIG_MOB_CLIENT_PRE_LIVING_MOVE, PROC_REF(pre_move_check))
	RegisterSignal(parent, COMSIG_MOB_CAN_PASS, PROC_REF(check_passable))

/datum/component/pixel_shift/UnregisterFromParent()
	UnregisterSignal(parent, COMSIG_KB_MOB_PIXEL_SHIFT_DOWN)
	UnregisterSignal(parent, COMSIG_KB_MOB_PIXEL_SHIFT_UP)
	UnregisterSignal(parent, COMSIG_MOB_UPDATE_LYING_BUCKLED_VERBSTATUS)
	UnregisterSignal(parent, COMSIG_MOVABLE_MOVED)
	UnregisterSignal(parent, COMSIG_MOB_CLIENT_PRE_LIVING_MOVE)
	UnregisterSignal(parent, COMSIG_MOB_CAN_PASS)

/datum/component/pixel_shift/proc/pre_move_check(mob/source, new_loc, direct)
	SIGNAL_HANDLER
	if(shifting)
		pixel_shift(source, direct)
		return COMSIG_MOB_CLIENT_BLOCK_PRE_LIVING_MOVE

/datum/component/pixel_shift/proc/check_passable(mob/source, atom/movable/mover, border_dir)
	SIGNAL_HANDLER
	// Make sure to not allow projectiles of any kind past where they normally wouldn't.
	if(!istype(mover, /obj/item/projectile) && !mover.throwing && passthroughable & get_dir(parent, mover))
		return COMPONENT_MOB_PASSABLE

/datum/component/pixel_shift/proc/pixel_shift_down()
	SIGNAL_HANDLER
	shifting = TRUE
	return COMSIG_KB_ACTIVATED

/datum/component/pixel_shift/proc/pixel_shift_up()
	SIGNAL_HANDLER
	shifting = FALSE
	last_shift_direction = NONE

/datum/component/pixel_shift/proc/unpixel_shift()
	SIGNAL_HANDLER
	passthroughable = NONE
	if(is_shifted)
		var/mob/living/owner = parent
		owner.pixel_x = owner.default_pixel_x
		owner.pixel_y = owner.default_pixel_y
	qdel(src)

/datum/component/pixel_shift/proc/pixel_shift(mob/living/owner, direct)
	if(owner.incapacitated(INCAPACITATION_ALL) || length(owner.pulledby) || length(owner.grabbed_by))
		last_shift_direction = NONE
		return
	if(!(direct in GLOB.cardinal))
		last_shift_direction = NONE
		update_passability(owner)
		return

	var/pixels = shift_step(direct)
	if(!pixels)
		return
	var/old_x = owner.pixel_x
	var/old_y = owner.pixel_y
	// The original inclusive checks allowed one step past maximum_pixel_shift.
	var/limit = maximum_pixel_shift + 1
	switch(direct)
		if(NORTH)
			owner.pixel_y += clamp(owner.default_pixel_y + limit - owner.pixel_y, 0, pixels)
		if(EAST)
			owner.pixel_x += clamp(owner.default_pixel_x + limit - owner.pixel_x, 0, pixels)
		if(SOUTH)
			owner.pixel_y -= clamp(owner.pixel_y - owner.default_pixel_y + limit, 0, pixels)
		if(WEST)
			owner.pixel_x -= clamp(owner.pixel_x - owner.default_pixel_x + limit, 0, pixels)

	is_shifted ||= owner.pixel_x != old_x || owner.pixel_y != old_y
	update_passability(owner)

/datum/component/pixel_shift/proc/shift_step(direct)
	var/now = world.time
	var/elapsed = now - last_shift_time
	if(direct == last_shift_direction && !elapsed)
		return 0
	last_shift_time = now
	// Start each hold with a single pixel so taps can still position precisely.
	if(direct != last_shift_direction || elapsed > world.tick_lag * 1.5)
		last_shift_direction = direct
		shift_credit = 0
		return 1
	shift_credit += PIXEL_SHIFT_SPEED
	var/pixels = floor(shift_credit / world.fps)
	shift_credit -= pixels * world.fps
	return pixels

/datum/component/pixel_shift/proc/update_passability(mob/living/owner)
	passthroughable = NONE
	// Yes, I know this sets it to true for everything if more than one is matched.
	// Movement doesn't check diagonals, and instead just checks EAST or WEST, depending on where you are for those.
	if(owner.pixel_y > passable_shift_threshold)
		passthroughable |= EAST | SOUTH | WEST
	else if(owner.pixel_y < -passable_shift_threshold)
		passthroughable |= NORTH | EAST | WEST
	if(owner.pixel_x > passable_shift_threshold)
		passthroughable |= NORTH | SOUTH | WEST
	else if(owner.pixel_x < -passable_shift_threshold)
		passthroughable |= NORTH | EAST | SOUTH

#undef PIXEL_SHIFT_SPEED
