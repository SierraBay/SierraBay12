// Full-auto fire_delay matches the original burst mode's delay between shots.

/obj/item/gun/energy/darkmatter
	firemodes = list(
		list(
			"mode_name" = "stunning",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"burst_accuracy" = list(30),
			"dispersion" = null,
			"projectile_type" = /obj/item/projectile/beam/stun/darkmatter,
			"charge_cost" = 60
		),
		list(
			"mode_name" = "focused",
			"burst" = 1,
			"fire_delay" = 17,
			"move_delay" = null,
			"burst_accuracy" = list(30),
			"dispersion" = null,
			"projectile_type" = /obj/item/projectile/beam/darkmatter,
			"charge_cost" = 100
		),
		list(
			"mode_name" = "scatter burst",
			"burst" = 8,
			"fire_delay" = null,
			"move_delay" = 4,
			"burst_accuracy" = list(0, 0, 0, 0, 0, 0, 0, 0),
			"dispersion" = list(0, 0, 0, 1, 1, 1, 2, 2, 3),
			"projectile_type" = /obj/item/projectile/energy/darkmatter,
			"charge_cost" = 7
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"burst_accuracy" = list(0, 0, 0, 0, 0, 0, 0, 0),
			"dispersion" = list(0, 0, 0, 1, 1, 1, 2, 2, 3),
			"projectile_type" = /obj/item/projectile/energy/darkmatter,
			"charge_cost" = 7,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/energy/laser/bonfire
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"one_hand_penalty" = 0,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-ray bursts",
			"burst" = 3,
			"fire_delay" = null,
			"one_hand_penalty" = 1,
			"burst_accuracy" = list(0,0,-1,-1),
			"dispersion" = list(0.0, 0.0, 0.5, 0.6)
		),
		list(
			"mode_name" = "full auto",
			"move_delay" = 1,
			"burst" = 1,
			"fire_delay" = 2,
			"one_hand_penalty" = 1,
			"burst_accuracy" = list(0,0,-1,-1),
			"dispersion" = list(0.0, 0.0, 0.5, 0.6),
			"can_autofire" = TRUE
		),
		list(
			"mode_name" = "fire grenades",
			"burst" = null,
			"fire_delay" = null,
			"use_launcher" = 1,
			"one_hand_penalty" = 10,
			"burst_accuracy" = null,
			"dispersion" = null
		)
	)

/obj/item/gun/energy/particle
	firemodes = list(
		list("mode_name" = "kill", "projectile_type" = /obj/item/projectile/beam/particle),
		list("mode_name" = "shock", "projectile_type" = /obj/item/projectile/beam/stun/shock),
		list("mode_name" = "stun", "projectile_type" = /obj/item/projectile/beam/stun),
		list(
			"mode_name" = "full auto",
			"move_delay" = 1,
			"fire_delay" = 3,
			"projectile_type" = /obj/item/projectile/beam/particle,
			"burst" = 1,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/energy/pulse_rifle
	firemodes = list(
		list("mode_name" = "3-shot burst"),
		list("mode_name" = "full auto", "move_delay" = 1, "fire_delay" = 3, "burst" = 1, "can_autofire" = TRUE)
	)

/obj/item/gun/energy/pulse_rifle/carbine
	firemodes = list(
		list("mode_name" = "3-shot burst"),
		list("mode_name" = "full auto", "move_delay" = 1, "fire_delay" = 2, "burst" = 1, "can_autofire" = TRUE)
	)

/obj/item/gun/energy/pulse_rifle/pistol
	firemodes = list(
		list("mode_name" = "3-shot burst"),
		list("mode_name" = "full auto", "move_delay" = 1, "fire_delay" = 1, "burst" = 1, "can_autofire" = TRUE)
	)

/obj/item/gun/energy/pulse_rifle/skrell
	firemodes = list(
		list(
			"mode_name" = "single",
			"projectile_type" = /obj/item/projectile/beam/pulse/skrell/single,
			"charge_cost" = 120,
			"burst" = 1,
			"burst_delay" = null
		),
		list(
			"mode_name" = "heavy",
			"projectile_type" = /obj/item/projectile/beam/pulse/skrell/heavy,
			"charge_cost" = 55,
			"burst" = 2,
			"burst_delay" = 3
		),
		list(
			"mode_name" = "light",
			"projectile_type" = /obj/item/projectile/beam/pulse/skrell,
			"charge_cost" = 40,
			"burst" = 3,
			"burst_delay" = 2
		),
		list(
			"mode_name" = "full auto",
			"move_delay" = 1,
			"fire_delay" = 3,
			"projectile_type" = /obj/item/projectile/beam/pulse/skrell/heavy,
			"charge_cost" = 55,
			"burst" = 1,
			"burst_delay" = 3,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/energy/voxshot
	firemodes = list(
		list(
			"mode_name" = "oily vomit",
			"fire_sound" = 'mods/guns/sounds/voxshotvomit.ogg',
			"fire_delay" = 10,
			"max_shots" = 5,
			"burst" = 1,
			"move_delay" = null,
			"burst_accuracy" = list(30),
			"dispersion" = null,
			"projectile_type" = /obj/item/projectile/oilyvomit,
			"charge_cost" = 50
		),
		list(
			"mode_name" = "clump of teeth",
			"fire_sound" = 'sound/weapons/rapidslice.ogg',
			"fire_delay" = 20,
			"burst" = 5,
			"max_shots" = 25,
			"burst_delay" = 0,
			"move_delay" = 4,
			"burst_accuracy" = list(0, 0, 0, 0, 0),
			"dispersion" = list(0, 0, 0, 1, 2),
			"projectile_type" = /obj/item/projectile/bullet/teeth,
			"charge_cost" = 10
		),
		list(
			"mode_name" = "full auto",
			"fire_sound" = 'sound/weapons/rapidslice.ogg',
			"fire_delay" = 0,
			"burst" = 1,
			"max_shots" = 25,
			"burst_delay" = 0,
			"move_delay" = 1,
			"burst_accuracy" = list(0, 0, 0, 0, 0),
			"dispersion" = list(0, 0, 0, 1, 2),
			"projectile_type" = /obj/item/projectile/bullet/teeth,
			"charge_cost" = 10,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/launcher/foam/burst
	firemodes = list(
		list("mode_name" = "2-shot burst"),
		list("mode_name" = "full auto", "move_delay" = 1, "fire_delay" = 2, "burst" = 1, "can_autofire" = TRUE)
	)

/obj/item/gun/magnetic/railgun/flechette
	firemodes = list(
		list(
			"mode_name" = "semiauto",
			"burst" = 1,
			"fire_delay" = 0,
			"move_delay" = null,
			"one_hand_penalty" = 1,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 5,
			"one_hand_penalty" = 2,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 2,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 0,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "4-round bursts",
			"burst" = 4,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 1,
			"burst_accuracy" = list(0, 0, -1, -1),
			"dispersion" = list(0.0, 0.0, 0.5, 0.6)
		),
		list(
			"mode_name" = "long bursts",
			"burst" = 8,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 2,
			"burst_accuracy" = list(0, 0, -1, -1, -1, -1, -2, -2),
			"dispersion" = list(0.0, 0.0, 0.5, 0.6, 0.8, 1.0, 1.0, 1.2)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 1,
			"burst_accuracy" = list(0, 0, -1, -1),
			"dispersion" = list(0.0, 0.0, 0.5, 0.6),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/assault_rifle
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 8,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-round bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 6,
			"one_hand_penalty" = 9,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 5,
			"fire_delay" = null,
			"move_delay" = 6,
			"one_hand_penalty" = 11,
			"burst_accuracy" = list(0, -1, -2, -3, -3),
			"dispersion" = list(0.6, 1.0, 1.2, 1.2, 1.5)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 9,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/assault_rifle/mounted
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 4,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 8,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 8,
			"burst_accuracy" = null,
			"dispersion" = null,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/assault_rifle/mounted/minigun
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 10,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 8,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 8,
			"burst_accuracy" = null,
			"dispersion" = null,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/bullpup_rifle
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"use_launcher" = null,
			"one_hand_penalty" = 8,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-round bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 6,
			"use_launcher" = null,
			"one_hand_penalty" = 9,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 4,
			"move_delay" = 1,
			"use_launcher" = null,
			"one_hand_penalty" = 9,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		),
		list(
			"mode_name" = "fire grenades",
			"burst" = null,
			"fire_delay" = null,
			"move_delay" = null,
			"use_launcher" = 1,
			"one_hand_penalty" = 10,
			"burst_accuracy" = null,
			"dispersion" = null
		)
	)

#ifndef CONTENT_PACK_INFINITY
/obj/item/gun/projectile/automatic/bullpup_rifle/light
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"use_launcher" = null,
			"one_hand_penalty" = 6,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "2-round bursts",
			"burst" = 2,
			"fire_delay" = null,
			"move_delay" = 6,
			"use_launcher" = null,
			"one_hand_penalty" = 7,
			"burst_accuracy" = list(0, -1),
			"dispersion" = list(0.0, 0.6)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"can_autofire" = TRUE,
			"fire_delay" = 4,
			"move_delay" = 1,
			"use_launcher" = null,
			"one_hand_penalty" = 7,
			"burst_accuracy" = list(0, -1),
			"dispersion" = list(0.0, 0.6)
		)
	)
#endif

#ifdef CONTENT_PACK_ICCGN
/obj/item/gun/projectile/automatic/jaguar
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 0,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "2-round bursts",
			"burst" = 2,
			"fire_delay" = null,
			"move_delay" = 3,
			"one_hand_penalty" = 0.5,
			"burst_accuracy" = list(0,-1,-1),
			"dispersion" = list(0.0, 0.4, 0.8)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 1,
			"move_delay" = 1,
			"one_hand_penalty" = 0.5,
			"burst_accuracy" = list(0,-1,-1),
			"dispersion" = list(0.0, 0.4, 0.8),
			"can_autofire" = TRUE
		)
	)
#endif

/obj/item/gun/projectile/automatic/machine_pistol
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 0,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-round bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 1,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 5,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 2,
			"burst_accuracy" = list(0, -1, -1, -1, -2),
			"dispersion" = list(0.6, 0.6, 1.0, 1.0, 1.2)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 1,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/merc_smg
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 4,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-round bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 5,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 5,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 6,
			"burst_accuracy" = list(0, -1, -1, -1, -2),
			"dispersion" = list(0.6, 0.6, 1.0, 1.0, 1.2)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 5,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/minigun/mounted
	firemodes = list(
		list(
			"mode_name" = "long bursts",
			"can_autofire" = 0,
			"burst" = 5,
			"fire_delay" = 0.2,
			"burst_accuracy" = list(0, -1, -2, -3, -4, -4, -4, -4, -4),
			"dispersion" = list(1.0, 1.0, 2.0, 2.0, 2.5),
			"burst_delay" = 1
		),
		list(
			"mode_name" = "longer bursts",
			"can_autofire" = 0,
			"burst" = 10,
			"fire_delay" = 0.2,
			"burst_accuracy" = list(0, -1, -2, -3, -4, -8, -8, -16, -16),
			"dispersion" = list(1.0, 2.0, 3.0, 3.0, 4.0),
			"burst_delay" = 1
		),
		list(
			"mode_name" = "full auto",
			"move_delay" = 1,
			"can_autofire" = TRUE,
			"burst" = 1,
			"fire_delay" = 1,
			"burst_accuracy" = list(0, -1, -2, -3, -4, -4, -4, -4, -4),
			"dispersion" = list(1.0, 1.0, 2.0, 2.0, 2.5),
			"burst_delay" = 1
		)
	)

/obj/item/gun/projectile/automatic/mounted/smg
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 0,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 0,
			"burst_accuracy" = null,
			"dispersion" = null,
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/nt41
	firemodes = list(
		list(
			"mode_name" = "semiauto",
			"burst" = 1,
			"fire_delay" = 0,
			"one_hand_penalty" = 1,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "2-round bursts",
			"burst" = 2,
			"fire_delay" = null,
			"one_hand_penalty" = 3,
			"burst_accuracy" = list(0,-1),
			"dispersion" = list(0.0, 0.8)
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 4,
			"fire_delay" = null,
			"one_hand_penalty" = 4,
			"burst_accuracy" = list(0,-1,-1.5,-2),
			"dispersion" = list(0.6, 0.8, 1.0, 1.4)
		),
		list(
			"mode_name" = "full auto",
			"move_delay" = 1,
			"burst" = 1,
			"fire_delay" = 2,
			"one_hand_penalty" = 3,
			"burst_accuracy" = list(0,-1),
			"dispersion" = list(0.0, 0.8),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/sec_smg
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 3,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-round bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 4,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 5,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 5,
			"burst_accuracy" = list(0, -1, -1, -1, -2),
			"dispersion" = list(0.6, 0.6, 1.0, 1.0, 1.2)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 4,
			"burst_accuracy" = list(0, -1, -1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/automatic/sol_smg
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = null,
			"move_delay" = null,
			"one_hand_penalty" = 4,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "3-round bursts",
			"burst" = 3,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 5,
			"burst_accuracy" = list(0,-1,-1),
			"dispersion" = list(0.0, 0.6, 1.0)
		),
		list(
			"mode_name" = "short bursts",
			"burst" = 5,
			"fire_delay" = null,
			"move_delay" = 4,
			"one_hand_penalty" = 6,
			"burst_accuracy" = list(0,-1,-1,-1,-2),
			"dispersion" = list(0.6, 0.6, 1.0, 1.0, 1.2)
		),
		list(
			"mode_name" = "full auto",
			"burst" = 1,
			"fire_delay" = 2,
			"move_delay" = 1,
			"one_hand_penalty" = 5,
			"burst_accuracy" = list(0,-1,-1),
			"dispersion" = list(0.0, 0.6, 1.0),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/pistol/broomstick
	firemodes = list(
		list(
			"mode_name" = "semi auto",
			"burst" = 1,
			"fire_delay" = 5,
			"move_delay" = null,
			"one_hand_penalty" = 3,
			"burst_accuracy" = null,
			"dispersion" = null
		),
		list(
			"mode_name" = "scratched out option",
			"burst" = 10,
			"fire_delay" = 1,
			"one_hand_penalty" = 8,
			"burst_accuracy" = list(0, -1, -2, -3, -4, -4, -4, -4, -4),
			"dispersion" = list(1.0, 1.0, 1.0, 1.0, 1.2)
		),
		list(
			"mode_name" = "full auto",
			"move_delay" = 1,
			"burst" = 1,
			"fire_delay" = 2,
			"one_hand_penalty" = 8,
			"burst_accuracy" = list(0, -1, -2, -3, -4, -4, -4, -4, -4),
			"dispersion" = list(1.0, 1.0, 1.0, 1.0, 1.2),
			"can_autofire" = TRUE
		)
	)

/obj/item/gun/projectile/shotgun/doublebarrel
	firemodes = list(
		list("mode_name" = "fire one barrel at a time", "burst" = 1),
		list("mode_name" = "fire both barrels at once", "burst" = 2),
		list("mode_name" = "full auto", "move_delay" = 1, "fire_delay" = 0, "burst" = 1, "can_autofire" = TRUE)
	)
