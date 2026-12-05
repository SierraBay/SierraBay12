/datum/movement_handler/mob/delay
	/// Start time for the next cooldown, including any fraction carried from the previous deadline.
	VAR_PROTECTED/step_anchor
	/// A forced cooldown during a step must survive completion of that step.
	VAR_PROTECTED/step_pending = FALSE

/datum/movement_handler/mob/delay/proc/ReserveStep()
	var/old_move_delay = next_move
	next_move = world.time + world.tick_lag // Move() can be called more than once per tick.
	step_pending = TRUE
	// If the move was recent, count using old_move_delay. We want fractional behavior and all.
	if(old_move_delay <= world.time && old_move_delay + world.tick_lag > world.time)
		step_anchor = old_move_delay
	else
		step_anchor = world.time

/datum/movement_handler/mob/delay/proc/BeginStep(add_delay, is_diagonal)
	var/glide_delay = add_delay
	if(is_diagonal)
		glide_delay = DIAGONAL_MOVE_DELAY(glide_delay)
	host.set_glide_size(DELAY_TO_GLIDE_SIZE(glide_delay)) // Set it now in case of pulled objects.

/datum/movement_handler/mob/delay/proc/FinishStep(add_delay, extra_delay)
	host.set_glide_size(DELAY_TO_GLIDE_SIZE(add_delay + extra_delay))
	var/step_deadline = step_anchor + add_delay
	next_move = (step_pending ? step_deadline : max(next_move, step_deadline)) + extra_delay
	step_pending = FALSE
