/atom/movable
	appearance_flags = TILE_BOUND | PIXEL_SCALE | LONG_GLIDE

// You might be wondering why this isn't client level. If focus is null, we don't want you to move.
// Only way to do that is to tie the behavior into the focus's keyLoop().

/atom/movable/keyLoop(client/user)
	if(!user)
		return
	if(user.move_buffer_target)
		user.validate_move_buffer_target()
		if(user.move_buffer_target?.input_move_on_cooldown())
			return
	var/movement_dir = user.intended_direction | user.next_move_dir_add
	if(!movement_dir)
		user.next_move_dir_sub = NONE
		return
	if(user.next_move_dir_sub)
		movement_dir &= ~user.next_move_dir_sub
	// Sanity checks in case you hold left and right and up to make sure you only go up
	if((movement_dir & NORTH) && (movement_dir & SOUTH))
		movement_dir &= ~(NORTH|SOUTH)
	if((movement_dir & EAST) && (movement_dir & WEST))
		movement_dir &= ~(EAST|WEST)

	if(!movement_dir)
		if(world.time == user.last_movement_attempt)
			return
		if((user.next_move_dir_add || user.next_move_dir_sub) && !user.movement_locked && !isghost(user.mob))
			var/atom/movable/target = user.mob?.get_input_move_target()
			if(target?.input_move_on_cooldown())
				user.move_buffer_target = target
				return
		if(user.next_move_dir_add || user.next_move_dir_sub || user.move_buffer_target)
			user.clear_move_buffer()
		return

	if(user.dir != NORTH)
		movement_dir = turn(movement_dir, -dir2angle(user.dir)) //By doing this we ensure that our input direction is offset by the client (camera) direction

	if(user.movement_locked && !(SEND_SIGNAL(src, COMSIG_MOVABLE_KEYBIND_FACE_DIR, movement_dir) & COMSIG_IGNORE_MOVEMENT_LOCK))
		keybind_face_direction(movement_dir)
	else if(user)
		if(world.time != user.last_movement_attempt)
			user.Move(get_step(src, movement_dir), movement_dir)

/client/proc/calculate_move_dir()
	var/movement_dir = NONE
	for(var/_key in keys_held)
		movement_dir |= movement_keys[_key]
	intended_direction = movement_dir

/client/proc/clear_move_buffer()
	next_move_dir_add = NONE
	next_move_dir_sub = NONE
	move_buffer_target = null
	move_buffer_revision++

/client/proc/validate_move_buffer_target()
	if(move_buffer_target && (QDELETED(move_buffer_target) || move_buffer_target != mob?.get_input_move_target()))
		clear_move_buffer()

/// Read the input cooldown without invoking movement checks or relaying a step.
/atom/movable/proc/input_move_on_cooldown()
	var/datum/movement_handler/delay/move_delay = GetMovementHandler(/datum/movement_handler/delay)
	return move_delay?.IsCoolingDown()

/mob/proc/get_input_move_target()
	if(control_object || eyeobj)
		return control_object || eyeobj
	if(ismovable(loc))
		return loc
	if(istype(pulledby, /obj/structure/bed/chair/wheelchair))
		return pulledby
	return buckled || src

/mob/input_move_on_cooldown()
	var/datum/movement_handler/mob/delay/move_delay = GetMovementHandler(/datum/movement_handler/mob/delay)
	return move_delay ? move_delay.IsCoolingDown() : ..()


/**
* A wrapper for setDir that should only be able to fail by living mobs.
*
* Called from [/atom/movable/proc/keyLoop], this exists to be overwritten by living mobs with a check to see if we're actually alive enough to change directions
*/
/atom/movable/proc/keybind_face_direction(direction)
	return

/mob/keybind_face_direction(direction)
	facedir(direction)
