/// Интервалы общие для оружия в обеих руках стрелка.
/mob
	var/ce_next_gunfire_message = 0
	var/ce_next_grip_warning = 0

/mob/proc/ce_announce_gunfire()
	if(world.time < ce_next_gunfire_message)
		return FALSE
	ce_next_gunfire_message = world.time + 1 SECOND
	return TRUE

/obj/item/gun/proc/ce_warn_grip(mob/user)
	if(one_hand_penalty < 4 || world.time < user.ce_next_grip_warning)
		return
	var/two_hands = is_held_twohanded(user)
	if(two_hands && user.can_wield_item(src))
		return

	user.ce_next_grip_warning = world.time + 5 SECONDS
	if(one_hand_penalty <= 6)
		to_chat(user, SPAN_WARNING("Your aim wavers slightly."))
	else if(one_hand_penalty <= 8)
		if(two_hands)
			to_chat(user, SPAN_WARNING("You have trouble holding \the [src] steady."))
		else
			to_chat(user, SPAN_WARNING("You have trouble keeping \the [src] on target with just one hand."))
	else if(two_hands)
		to_chat(user, SPAN_WARNING("You struggle to hold \the [src] steady!"))
	else
		to_chat(user, SPAN_WARNING("You struggle to keep \the [src] on target with just one hand!"))
