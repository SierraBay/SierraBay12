/obj/item/selection/gun_case
	abstract_type = /obj/item/selection/gun_case

/obj/item/selection/gun_case/security
	name = "security gun case"
	desc = "A case for storing security sidearm safely."
	selection_options = list(
		"Secure smartgun" = /obj/item/storage/gun_case/smartgun,
		"NT Mk58 pistol" = /obj/item/storage/gun_case/mk58
	)

/obj/item/selection/gun_case/detective
	name = "detective gun case"
	desc = "A case for storing investigator sidearm safely."
	selection_options = list(
		"NT Mk58 pistol" = /obj/item/storage/gun_case/mk58,
		"A&M Partner holdout revolver" = /obj/item/storage/gun_case/holdout
	)

/obj/item/storage/gun_case
	abstract_type = /obj/item/storage/gun_case
	icon = 'icons/obj/tools/xenoarcheology_tools.dmi'
	icon_state = "excavation"
	w_class = ITEM_SIZE_NORMAL
	max_w_class = ITEM_SIZE_NORMAL
	storage_slots = 3

/obj/item/storage/gun_case/smartgun
	name = "Secure smartgun case"
	desc = "A case for storing a Secure smartgun."
	contents_allowed = list(/obj/item/gun/energy/gun/secure)
	startswith = list(/obj/item/gun/energy/gun/secure = 1)

/obj/item/storage/gun_case/mk58
	name = "NT Mk58 pistol case"
	desc = "A case for storing an NT Mk58 pistol and its spare magazines."
	contents_allowed = list(
		/obj/item/gun/projectile/pistol/sec,
		/obj/item/ammo_magazine/pistol/rubber
	)
	startswith = list(
		/obj/item/gun/projectile/pistol/sec = 1,
		/obj/item/ammo_magazine/pistol/rubber = 2
	)

/obj/item/storage/gun_case/holdout
	name = "A&M Partner holdout revolver case"
	desc = "A case for storing an A&M Partner holdout revolver and its spare speedloaders."
	contents_allowed = list(
		/obj/item/gun/projectile/revolver/holdout/gun_case,
		/obj/item/ammo_magazine/speedloader/small/rubber
	)
	startswith = list(
		/obj/item/gun/projectile/revolver/holdout/gun_case = 1,
		/obj/item/ammo_magazine/speedloader/small/rubber = 2
	)

/obj/item/gun/projectile/revolver/holdout/gun_case
	ammo_type = /obj/item/ammo_casing/pistol/small/rubber
