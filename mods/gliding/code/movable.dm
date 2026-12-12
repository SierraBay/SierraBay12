GLOBAL_VAR_AS(glide_size_multiplier, 1.0)

/atom/movable/proc/set_glide_size(target = 8)
	if(glide_size != target)
		glide_size = target

/obj/set_glide_size(target = 8)
	. = ..()
	buckled_mob?.set_glide_size(target)

/proc/step_glide(atom/movable/am, dir, glide_size_override)
	am.set_glide_size(glide_size_override)
	return step(am, dir)

/atom/movable/proc/MoveDiagonally(first_dir, second_dir)
	moving_diagonally = FIRST_DIAG_STEP
	// A forceMove() in a movement callback interrupts the sequence.
	if(!step(src, first_dir))
		if(!moving_diagonally || !step(src, second_dir))
			moving_diagonally = NONE
			return
		var/initial_dir = first_dir
		first_dir = second_dir
		second_dir = initial_dir
	if(!moving_diagonally)
		return

	moving_diagonally = SECOND_DIAG_STEP
	var/completed = step(src, second_dir)
	if(moving_diagonally == SECOND_DIAG_STEP)
		if(!completed)
			set_dir(first_dir)
		else if(!inertia_moving)
			space_drift(first_dir | second_dir)
	moving_diagonally = NONE
