/obj/item/storage/gun_case
	abstract_type = /obj/item/storage/gun_case
	icon = 'icons/obj/tools/xenoarcheology_tools.dmi'
	icon_state = "excavation"
	w_class = ITEM_SIZE_NORMAL
	max_w_class = ITEM_SIZE_NORMAL
	storage_slots = 3
	virtual = TRUE
	var/list/selection_options

/obj/item/storage/gun_case/attack_self(mob/user)
	if (!virtual)
		open(user)
		return

	var/selection = input(user, null, "Select Sidearm") as null | anything in selection_options
	if (!(selection in selection_options) || !user.use_sanity_check(src, flags = SANITY_CHECK_TOPIC_PHYSICALLY_INTERACT))
		return
	if (!virtual || (user.get_active_hand() != src && user.get_inactive_hand() != src))
		return

	virtual = FALSE
	stock_case(selection_options[selection])
	open(user)

/obj/item/storage/gun_case/can_be_inserted(obj/item/W, mob/user, stop_messages = 0)
	if (virtual)
		if (user && !stop_messages)
			to_chat(user, SPAN_NOTICE("Select a sidearm before using \the [src] for storage."))
		return FALSE
	return ..()

/obj/item/storage/gun_case/proc/stock_case(gun_type)
	var/obj/item/gun/sidearm = new gun_type(src)
	var/spare_type
	if (istype(sidearm, /obj/item/gun/projectile/pistol/sec))
		spare_type = /obj/item/ammo_magazine/pistol/rubber
	else if (istype(sidearm, /obj/item/gun/projectile/revolver/holdout))
		var/obj/item/gun/projectile/revolver/holdout/revolver = sidearm
		for (var/obj/item/ammo_casing/casing in revolver.loaded)
			qdel(casing)
		revolver.loaded.Cut()
		for (var/round_number in 1 to revolver.max_shells)
			revolver.loaded += new /obj/item/ammo_casing/pistol/small/rubber(revolver)
		revolver.update_icon()
		spare_type = /obj/item/ammo_magazine/speedloader/small/rubber

	if (spare_type)
		for (var/spare_number in 1 to 2)
			new spare_type(src)

/obj/item/storage/gun_case/security
	name = "security gun case"
	desc = "A case for storing security sidearm safely."
	selection_options = list(
		"Secure smartgun" = /obj/item/gun/energy/gun/secure,
		"NT Mk58 pistol" = /obj/item/gun/projectile/pistol/sec
	)

/obj/item/storage/gun_case/detective
	name = "detective gun case"
	desc = "A case for storing investigator sidearm safely."
	selection_options = list(
		"NT Mk58 pistol" = /obj/item/gun/projectile/pistol/sec,
		"A&M Partner holdout revolver" = /obj/item/gun/projectile/revolver/holdout
	)
