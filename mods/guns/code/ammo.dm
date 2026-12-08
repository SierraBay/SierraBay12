/obj/item/ammo_magazine/speedloader/small/rubber
	labels = list("rubber")
	ammo_type = /obj/item/ammo_casing/pistol/small/rubber

/* SHOTGUN - 12 GAUGE
 * ========
 */

/obj/item/projectile/bullet/shotgun
	name = "slug"
	damage = 60
	armor_penetration = 10

/obj/item/projectile/bullet/pellet/shotgun/flechette
	name = "flechette"
	icon_state = "flechette"
	// COMBAT_EXTENDED (README, "Патроны FMJ, AP и HP"): флешетта берёт броню острым пробитием,
	// слаг тупым ударом. С 30 / AP 35 она била сильнее слага везде, кроме rifle-плиты. Теперь
	// 3 стрелки по 20 / AP 65, 15.8 мм: по голому как слаг в упор, сильнее слага через
	// низкопрофильный жилет и tactical-плиту, а merc-плиту не берёт вовсе. Здесь, а не в моде:
	// модпак подключается позже.
	damage = 20
	armor_penetration = 65
	pellets = 3
	range_step = 3
	base_spread = 99
	spread_step = 2
	penetration_modifier = 0.5
	hitchance_mod = 5

/obj/item/projectile/bullet/shotgun/beanbag
	damage = 25
	agony = 60

/* PISTOL - 10mm Auto
 * =============
 */

/obj/item/projectile/bullet/pistol/rubber
	name = "rubber bullet"
	damage_flags = 0
	damage = 5
	agony = 30

/*************************
sierra specific ammo types
**************************/

/*
Manstopper Rounds - Shotgun
*/

/obj/item/ammobox/shotgun/manstopper
	ammo_type = /obj/item/ammo_casing/shotgun/manstopper

/obj/item/storage/box/ammo/manstoppershells
	name = "box of manstopper shells"
	startswith = list(/obj/item/ammo_magazine/shotholder/manstopper = 2)

/obj/item/ammo_magazine/shotholder/manstopper
	name = "manstopper shell holder"
	ammo_type = /obj/item/ammo_casing/shotgun/manstopper
	marking_color = COLOR_SURGERY_BLUE

/obj/item/ammo_casing/shotgun/manstopper
	name = "shotgun shell"
	desc = "A manstopper shell."
	icon = 'mods/guns/icons/obj/ammo.dmi'
	icon_state = "mnshell"
	spent_icon = "mnshell-spent"
	projectile_type = /obj/item/projectile/bullet/shotgun/manstopper
	matter = list(MATERIAL_STEEL = 360)

/obj/item/projectile/bullet/shotgun/manstopper
	name = "manstopper"
	damage = 50
	agony = 30
	// Экспансивная пуля для цели без брони: высокий урон, по броне хуже обычной (COMBAT_EXTENDED, README,
	// "Снаряды, которым нужна ручная правка `armor_penetration`"). Здесь, а не в моде: модпак подключается
	// позже мода, и его значение перекрыло бы любое там.
	armor_penetration = -5
	penetration_modifier = 0

/*
Dragon's Breath Rounds - Shotgun
*/

/obj/item/ammobox/shotgun/dragon
	ammo_type = /obj/item/ammo_casing/shotgun/dragon

/obj/item/storage/box/ammo/dragon
	name = "box of dragon's breath shells"
	startswith = list(/obj/item/ammo_magazine/shotholder/dragon = 2)

/obj/item/ammo_magazine/shotholder/dragon
	name = "dragon's breath shell holder"
	ammo_type = /obj/item/ammo_casing/shotgun/dragon
	marking_color = COLOR_ORANGE

/obj/item/ammo_casing/shotgun/dragon
	name = "dragon's breath shell"
	desc = "A dragon's breath incendiary shell."
	icon = 'mods/guns/icons/obj/ammo.dmi'
	icon_state = "dbshell"
	spent_icon = "dbshell-spent"
	projectile_type = /obj/item/projectile/bullet/pellet/shotgun/dragon
	matter = list(MATERIAL_STEEL = 270, MATERIAL_PHORON = 90)

/obj/item/projectile/bullet/pellet/shotgun/dragon
	name = "incendiary pellet"
	icon_state = "pellet"
	damage = 10
	pellets = 4
	damage_type = DAMAGE_BURN
	sharp = TRUE
	embed = FALSE
	damage_flags = DAMAGE_FLAG_LASER
	range_step = 1
	spread_step = 40
	armor_penetration = 0
	penetration_modifier = 0


/obj/item/projectile/bullet/pellet/shotgun/dragon/on_hit(atom/target, blocked = 0)
	..()
	for(var/turf/T in get_turfs_in_range(get_turf(src), 0))
		new /obj/turf_fire/small (T)
	if(isliving(target))
		var/mob/living/L = target
		L.IgniteMob()
