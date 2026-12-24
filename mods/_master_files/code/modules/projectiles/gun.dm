/obj/item/gun
	/// Whether shots from this gun have zero spread.
	var/ce_no_spread = FALSE

/*
	COMBAT_EXTENDED. Стрельба из-за щита (`mods/combat_extended/code/shields.dm`). Из стойки
	"укрыться" стреляет только мастер, и выстрел раскрывает его голову и руку с оружием.
*/

/obj/item/gun/Fire(atom/target, mob/living/user, clickparams, pointblank = 0, reflex = 0)
	if(ishuman(user))
		var/mob/living/carbon/human/shooter = user
		if(shooter.ce_shield_blocks_firing())
			return
	return ..()


/*
	COMBAT_EXTENDED. Выстрел при обезоруживании бросают два броска мода до обезоруживания
	(`mods/combat_extended/code/disarm_gunfire.dm`). Бросок Bay второй раз ружьё не стреляет.
*/
/obj/item/gun/on_disarm_attempt(mob/target, mob/attacker)
	if(ce_disarm_gunfire_enabled)
		return 0
	return ..()


/*
	COMBAT_EXTENDED. Выстрел в упор помечает снаряд: по тому, в кого целились, он не промахивается
	и летит без разброса (`mods/combat_extended/code/projectile_hits.dm`).
*/
/obj/item/gun/process_point_blank(obj/projectile, mob/user, atom/target)
	. = ..()
	var/obj/item/projectile/shot = projectile
	if(istype(shot))
		shot.ce_point_blank = TRUE


// Save the cone before post-fire recovery state changes. Keep core accuracy and scope bonuses.
/obj/item/gun/process_accuracy(obj/projectile, mob/living/user, atom/target, burst, held_twohanded)
	ce_settle_scope_accuracy(user)
	. = ..()
	var/obj/item/projectile/shot = projectile
	if(!istype(shot))
		return
	shot.ce_gun_shot = TRUE
	shot.ce_no_spread = ce_no_spread
	shot.ce_handheld_arc = null
	shot.ce_recoil_arc = 0
	if(ce_no_spread)
		shot.dispersion = 0
	else if(ce_uses_handheld_spread(user))
		// Bay's setup_trajectory() would otherwise roll its own offset before CE aims.
		shot.dispersion = 0
		shot.ce_handheld_arc = ce_get_handheld_arc(user, held_twohanded, can_autofire ? ce_get_auto_shots(user) : 0)
		if(held_twohanded)
			ce_limit_rifle_penalty(shot, user, target, burst)
	else
		shot.ce_recoil_arc = user.ce_get_recoil_arc()


// Only successful shots reach this hook. Preview and dry fire cannot increase spread.
/obj/item/gun/handle_post_fire(mob/user, atom/target, pointblank = 0, reflex = 0, obj/projectile)
	. = ..()
	if(ishuman(user))
		var/mob/living/carbon/human/shooter = user
		shooter.ce_note_shot()
	if(isliving(user))
		if(ce_uses_handheld_spread(user))
			if(can_autofire)
				ce_record_auto_shot(user)
		else
			ce_build_recoil(user)
	if(iscarbon(user))
		user.update_mouse_pointer()


/*
	COMBAT_EXTENDED. У другого режима огня другой разброс: кольцо разброса держащего оружие
	пересчитывается (`mods/combat_extended/code/spread_ring.dm`).
*/
/obj/item/gun/switch_firemodes()
	. = ..()
	var/mob/living/carbon/holder = loc
	if(istype(holder))
		holder.update_mouse_pointer()


/*
	COMBAT_EXTENDED. Кнопка прицела (`mods/combat_extended/code/scopes.dm`): оружию с прицелом её
	даёт `Initialize()`, а нажатие смотрит в прицел, как глагол `Use Scope`. Без прицела кнопка
	оружия работает как в кор коде.
*/
/obj/item/gun/Initialize()
	. = ..()
	if(. == INITIALIZE_HINT_QDEL)
		return
	ce_configure_spread()
	ce_add_scope_action()

/obj/item/gun/ui_action_click(mob/living/user)
	if(!ce_has_scope_action())
		return ..()
	toggle_scope(user, scope_zoom)
