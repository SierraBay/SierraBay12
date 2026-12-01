/datum/movement_handler/mob/delay
	VAR_PROTECTED/delay = 1
	/// The unmodified movement delay for the current attempt.
	VAR_PROTECTED/step_base_delay
	/// Start time for the next cooldown, including any fractional time carried from the last step.
	VAR_PROTECTED/step_anchor
	/// Explicit cooldowns clear this so completing a step cannot overwrite them.
	VAR_PROTECTED/step_pending = FALSE
	/// Only a completed step can carry its deadline to the next attempt.
	VAR_PROTECTED/carry_step_deadline = FALSE

/datum/movement_handler/mob/delay/proc/GetStepDelay(is_diagonal)
	if(!is_diagonal)
		return step_base_delay
	return max(1, floor(step_base_delay * UNIT_DIAGONAL / world.tick_lag)) * world.tick_lag

/datum/movement_handler/mob/delay/proc/PrepareStep(is_diagonal)
	if(!step_pending)
		return
	delay = GetStepDelay(is_diagonal)
	next_move = step_anchor + delay
	UpdateStepGlideSize()

/datum/movement_handler/mob/delay/proc/FinishStep(moved, is_diagonal, extra_delay)
	if(!step_pending)
		return FALSE
	step_pending = FALSE
	carry_step_deadline = moved
	delay = GetStepDelay(is_diagonal) + extra_delay
	next_move = (moved ? step_anchor : world.time) + delay
	UpdateStepGlideSize()
	return TRUE

/datum/movement_handler/mob/delay/proc/UpdateStepGlideSize()
	// Match the time to the next eligible server tick, rather than the nominal cooldown.
	var/time_to_next_step = next_move - world.time
	host.set_glide_size(DELAY2GLIDESIZE(time_to_next_step), min = 0, max = world.icon_size)

/datum/movement_handler/mob/delay/proc/UpdateGlideSize()
	host.set_glide_size(DELAY2GLIDESIZE(delay))

/datum/movement_handler/delay/proc/UpdateGlideSize()
	host.set_glide_size(DELAY2GLIDESIZE(delay))
