// Contact uses torso difficulty; precision uses the selected zone's difficulty.
// Both rolls retain Bay's skill, condition and weapon accuracy modifiers.
/mob/living/carbon/human/proc/ce_resolve_melee_zone(mob/living/attacker, target_zone, accuracy_penalty)
	if(lying || a_intent == I_HELP)
		return target_zone

	var/contact_miss = clamp(base_miss_chance[BP_CHEST] + accuracy_penalty, 0, 100)
	if(prob(contact_miss))
		to_chat(attacker, SPAN_WARNING("Your swing goes wide."))
		return null
	if(target_zone == BP_CHEST)
		return BP_CHEST
	// Bay required two successful zone rolls for a clean aimed hit. Preserve that
	// probability across the new contact and precision rolls; do not buff foot hits.
	var/zone_miss = clamp(base_miss_chance[target_zone] + accuracy_penalty, 0, 100)
	var/precision_hit = (100 - zone_miss) ** 2 / (100 - contact_miss)
	if(!prob(precision_hit))
		var/hit_zone = ran_zone(target_zone, 0)
		to_chat(attacker, SPAN_WARNING("Your strike misses the [parse_zone(target_zone)] and veers toward the [parse_zone(hit_zone)]."))
		return hit_zone
	return target_zone


/// Keep a legal strike even if the new zone would normally favor a different attack.
/mob/living/carbon/human/proc/ce_redirect_unarmed_attack(mob/living/carbon/human/target, datum/unarmed_attack/attack, hit_zone, time_since_last_attack)
	if(attack.is_usable(src, target, hit_zone))
		return attack

	var/datum/unarmed_attack/replacement = get_unarmed_attack(target, hit_zone)
	if(!replacement || time_since_last_attack < replacement.delay)
		return null
	return replacement
