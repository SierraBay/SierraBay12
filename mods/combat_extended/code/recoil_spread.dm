// Handheld spread is resolved before launch. Bay builds the trajectory a tick later.
/obj/item/projectile
	/// Full arc in degrees. Null selects the legacy dispersion path.
	var/ce_handheld_arc

/obj/item/gun
	var/ce_spread_mult = 1
	/// Scales only the increase above the base half-angle.
	var/ce_auto_spread_mult = 1
	var/ce_handheld = FALSE
	/// Shooter weakref -> list(prior shots, last shot time). Pruned on successful auto fire.
	var/list/ce_auto_history


/obj/item/gun/proc/ce_configure_spread()
	if(!istype(src, /obj/item/gun/projectile) && !istype(src, /obj/item/gun/energy) && !istype(src, /obj/item/gun/magnetic))
		return
	var/static/list/mounted_types = list(
		/obj/item/gun/projectile/automatic/minigun/mounted,
		/obj/item/gun/projectile/automatic/assault_rifle/mounted,
		/obj/item/gun/energy/taser/carbine/mounted,
		/obj/item/gun/energy/gun/mounted, /obj/item/gun/energy/gun/secure/mounted,
		/obj/item/gun/energy/ionrifle/mounted, /obj/item/gun/energy/plasmacutter/mounted,
		/obj/item/gun/energy/taser/mounted, /obj/item/gun/energy/crossbow/ninja/mounted,
		/obj/item/gun/energy/laser/mounted, /obj/item/gun/energy/lasercannon/mounted,
		/obj/item/gun/energy/pulse_rifle/mounted
	)
	ce_handheld = !is_type_in_list(src, mounted_types)


/obj/item/gun/proc/ce_uses_handheld_spread(mob/living/user)
	if(!ce_handheld || ce_no_spread || !ce_physical_hits_active() || ce_is_mech_mounted())
		return FALSE
	if(istype(loc, /obj/item/rig_module) || istype(loc, /obj/item/rig))
		return FALSE
	return ishuman(user) || isrobot(user)


/obj/item/gun/proc/ce_get_base_spread_mult()
	if(istype(src, /obj/item/gun/projectile/heavysniper) || istype(src, /obj/item/gun/energy/sniperrifle))
		return ce_precision_spread_mult
	if(istype(src, /obj/item/gun/projectile/pistol) || istype(src, /obj/item/gun/projectile/revolver))
		return ce_compact_spread_mult
	// The MR-735 and MBR inherit a normal item size despite being rifles.
	if(bulk < GUN_BULK_LIGHT_RIFLE && w_class <= ITEM_SIZE_NORMAL)
		return ce_compact_spread_mult
	return 1


/// A burst uses its configured length, never the current round index.
/obj/item/gun/proc/ce_get_handheld_arc(mob/living/user, held_twohanded, prior_shots)
	var/skill = clamp(user.ce_get_shooter_skill(), SKILL_MIN, SKILL_MAX)
	var/base = ce_semi_half_angles[skill]
	var/ramp = 0
	if(can_autofire)
		ramp = clamp(prior_shots / max(1, ce_auto_spread_shots), 0, 1)
	else if(burst > 1)
		ramp = min(1, min(burst - 1, ce_burst_spread_steps) * ce_burst_spread_step)
	var/half_angle = Interpolate(base, ce_auto_half_angles[skill], ramp * ce_auto_spread_mult)
	half_angle *= ce_get_base_spread_mult() * ce_spread_mult
	if(one_hand_penalty >= 4 && !held_twohanded)
		half_angle *= 1 + one_hand_penalty / ce_spread_grip_divisor
	return 2 * max(0, half_angle)


/// Reconstruct only the lower bound so core keeps all positive handling bonuses.
/obj/item/gun/proc/ce_limit_rifle_penalty(obj/item/projectile/shot, mob/living/user, atom/target, round_index)
	if(bulk < GUN_BULK_LIGHT_RIFLE || bulk > GUN_BULK_HEAVY_RIFLE)
		return
	if(!istype(src, /obj/item/gun/projectile/automatic) && !istype(src, /obj/item/gun/energy/laser) && !istype(src, /obj/item/gun/energy/pulse_rifle))
		return
	var/minimum = ce_rifle_handling_floor + user.ranged_accuracy_mods()
	minimum += burst_accuracy[min(round_index, length(burst_accuracy))]
	if(round_index > 1 && !user.skill_check(SKILL_WEAPONS, SKILL_TRAINED))
		minimum -= 1
	if(aim_targets && (target in aim_targets))
		minimum += 2
	shot.hitchance_mod = max(shot.hitchance_mod, minimum * accuracy_power)


/obj/item/gun/proc/ce_get_auto_shots(mob/living/user, now = world.time)
	var/list/history = ce_auto_history?[user.weakref]
	if(!history || ce_auto_recovery_step <= 0)
		return 0
	var/elapsed = max(0, now - history[2] - ce_auto_recovery_delay)
	return max(0, history[1] - floor(elapsed / ce_auto_recovery_step))


/obj/item/gun/proc/ce_record_auto_shot(mob/living/user, now = world.time)
	var/count = min(ce_get_auto_shots(user, now) + 1, ce_auto_spread_shots)
	var/weakref/shooter = weakref(user)
	for(var/weakref/other as anything in ce_auto_history)
		var/list/history = ce_auto_history[other]
		if(now >= history[2] + ce_auto_recovery_delay + history[1] * ce_auto_recovery_step)
			ce_auto_history -= other
	LAZYSET(ce_auto_history, shooter, list(count, now))


/// Absolute time of the next change to the current gun's cone, or zero if settled.
/obj/item/gun/proc/ce_next_spread_change(mob/living/user, now = world.time)
	if(!ce_uses_handheld_spread(user))
		return user.ce_get_recoil_stacks(now) ? user.ce_get_next_recoil_shed_time(now) : 0
	if(!can_autofire)
		return 0
	var/remaining = ce_get_auto_shots(user, now)
	if(!remaining)
		return 0
	var/list/history = ce_auto_history[user.weakref]
	return history[2] + ce_auto_recovery_delay + (history[1] - remaining + 1) * ce_auto_recovery_step


// Legacy shooter recoil for mounts, other firing paths and disabled physical hits.
/mob/living
	/// Стаки отдачи на момент `ce_recoil_stacks_time`. Сколько их сейчас: `ce_get_recoil_stacks()`.
	var/ce_recoil_stacks = 0
	/// Время, с которого идёт отсчёт до снятия следующего стака отдачи.
	var/ce_recoil_stacks_time = 0

/obj/item/projectile
	/// Дуга разброса от отдачи стрелка на момент выстрела, градусы.
	var/ce_recoil_arc = 0


/// Стаки отдачи стрелка на момент `now`: с начисленных снято по одному за каждый прошедший
/// `ce_recoil_spread_decay_time`. Больше начисленного их не бывает, каким бы ни было время отсчёта.
/mob/living/proc/ce_get_recoil_stacks(now = world.time)
	if(ce_recoil_spread_decay_time <= 0)
		return 0
	var/shed = floor(max(0, now - ce_recoil_stacks_time) / ce_recoil_spread_decay_time)
	return clamp(ce_recoil_stacks - shed, 0, ce_recoil_stacks)


/// Когда со стрелка сойдёт следующий стак отдачи после `now`: стаки сходят через каждые
/// `ce_recoil_spread_decay_time` от `ce_recoil_stacks_time`. Спрашивать, пока стаки есть.
/mob/living/proc/ce_get_next_recoil_shed_time(now = world.time)
	var/shed = floor(max(0, now - ce_recoil_stacks_time) / ce_recoil_spread_decay_time)
	return ce_recoil_stacks_time + (shed + 1) * ce_recoil_spread_decay_time


/// Дуга разброса от стаков отдачи стрелка на момент `now`, градусы.
/mob/living/proc/ce_get_recoil_arc(now = world.time)
	return ce_get_recoil_stacks(now) * ce_recoil_spread_arc_per_stack



/**
 * Adds recoil up to the stack cap. A positive recovery delay restarts the decay clock in the future.
 * Otherwise active stacks keep their decay progress and fresh stacks start counting from this shot.
 */
/mob/living/proc/ce_add_recoil_stacks(amount, now = world.time, recovery_delay = 0)
	var/kept = ce_get_recoil_stacks(now)
	if(recovery_delay > 0)
		ce_recoil_stacks_time = now + recovery_delay
	else if(kept)
		ce_recoil_stacks_time += (ce_recoil_stacks - kept) * ce_recoil_spread_decay_time
	else
		ce_recoil_stacks_time = now
	ce_recoil_stacks = min(kept + amount, ce_recoil_spread_max_stacks)


/// Множитель стаков отдачи по навыку оружия: за каждый уровень ниже обученного больше на
/// `ce_recoil_spread_gain_per_skill`, выше меньше. null значит, что навыка у стрелка нет, множитель единица.
/proc/ce_get_recoil_skill_mult(skill_level)
	if(isnull(skill_level))
		return 1
	return max(0, 1 + (SKILL_TRAINED - skill_level) * ce_recoil_spread_gain_per_skill)


/// Сколько стаков отдачи выстрел даёт стрелку: сила отдачи оружия на множитель его навыка.
/obj/item/gun/proc/ce_get_recoil_stack_gain(mob/user)
	return ce_get_recoil_strength(user) * ce_get_recoil_skill_mult(user.ce_get_shooter_skill())


/// Выстрел сделан: стрелок получает за него стаки отдачи.
/obj/item/gun/proc/ce_build_recoil(mob/living/user)
	var/gain = ce_get_recoil_stack_gain(user)
	if(gain)
		user.ce_add_recoil_stacks(gain, recovery_delay = ce_get_recoil_recovery_delay(user.ce_get_shooter_skill()))


/// Time after a shot before recoil decays. Shooters below Trained must pause to start recovering.
/proc/ce_get_recoil_recovery_delay(skill_level)
	if(isnull(skill_level))
		return 0
	return max(0, SKILL_TRAINED - max(SKILL_MIN, skill_level)) * ce_recoil_spread_delay_per_skill
