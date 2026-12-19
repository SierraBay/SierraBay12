
//Helmets

/obj/item/clothing/head/helmet/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/head/welding/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/head/xeno/scarf/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

//MASKS
/obj/item/clothing/mask/Initialize()
	. = ..()
	if (!LAZYACCESS(sprite_sheets, SPECIES_TAJARA))
		LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/mask.dmi')

//Без таярского спрайта маска была невидимой
/obj/item/clothing/mask/use_spritesheet(bodytype, slot, icon_state)
	if (bodytype != SPECIES_TAJARA || slot != slot_wear_mask_str)
		return ..()
	var/tajaran_sheet = sprite_sheets?[SPECIES_TAJARA]
	return tajaran_sheet && (icon_state in icon_states(tajaran_sheet))

//Бандана при надевании сбрасывает sprite_sheets
/obj/item/clothing/mask/bandana/equipped(mob/user, slot)
	. = ..()
	if (slot == slot_wear_mask)
		LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/mask.dmi')

//UNIFORMS
/proc/is_tajaran_female(mob/living/carbon/human/wearer)
	return istype(wearer) && wearer.gender == FEMALE && wearer.species.get_bodytype(wearer) == SPECIES_TAJARA

/obj/item/clothing/under/get_gender_suffix(suffix = "_s")
	. = ..()
	if (gender_icons && is_tajaran_female(loc))
		. = "_f" + suffix

/obj/item/clothing/under/get_icon_state(mob/user_mob, slot)
	. = ..()
	if (slot != slot_w_uniform_str || !gender_icons || !is_tajaran_female(user_mob))
		return
	var/base = item_state_slots?[slot] || icon_state
	if (. != "[base]_s")
		return
	var/female = "[base]_f_s"
	var/tajaran_sheet = sprite_sheets?[SPECIES_TAJARA]
	var/own_icon = item_icons?[slot_w_uniform_str]
	if ((tajaran_sheet && (female in icon_states(tajaran_sheet))) || (own_icon && (female in icon_states(own_icon))))
		return female

/obj/item/clothing/under/use_spritesheet(bodytype, slot, icon_state)
	if (bodytype != SPECIES_TAJARA || slot != slot_w_uniform_str)
		return ..()
	var/tajaran_sheet = sprite_sheets?[SPECIES_TAJARA]
	return tajaran_sheet && (icon_state in icon_states(tajaran_sheet))

//suit
/obj/item/clothing/suit/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

//RIG
/obj/item/clothing/suit/space/rig/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

// RIG PARTS
/obj/item/clothing/head/helmet/space/rig/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/head/helmet/space/rig/ert/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/rig/light/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

/obj/item/clothing/head/helmet/space/rig/light/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/head/helmet/space/rig/industrial/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/rig/industrial/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

/obj/item/clothing/head/helmet/space/rig/eva/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/rig/eva/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

/obj/item/clothing/head/helmet/space/rig/hazmat/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/rig/hazmat/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

/obj/item/clothing/head/helmet/space/rig/medical/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/rig/medical/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

/obj/item/clothing/shoes/magboots/rig/medical/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/feet.dmi')

/obj/item/clothing/gloves/rig/medical/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/hands.dmi')

/obj/item/clothing/head/helmet/space/rig/hazard/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/rig/hazard/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')

/obj/item/clothing/shoes/magboots/rig/hazard/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/feet.dmi')

/obj/item/clothing/gloves/rig/hazard/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/hands.dmi')

/*
/obj/item/clothing/head/helmet/space/void/engineering/alt/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/void/engineering/alt/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')


/obj/item/clothing/head/helmet/space/void/security/alt/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')

/obj/item/clothing/suit/space/void/security/alt/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')
*/
/obj/item/clothing/head/helmet/space/void/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')
	LAZYSET(sprite_sheets_obj, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/obj/hats.dmi')

/obj/item/clothing/suit/space/void/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/suit.dmi')
	LAZYSET(sprite_sheets_obj, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/obj/suits.dmi')

/obj/item/clothing/suit/space/rig/Initialize()
	. = ..()
	LAZYADD(species_restricted, list(SPECIES_TAJARA))

/obj/item/clothing/head/Initialize()
	. = ..()
	LAZYSET(sprite_sheets, SPECIES_TAJARA, 'mods/tajara/icons/sprite_sheets/helmet.dmi')


/obj/machinery/suit_cycler/Initialize()
	. = ..()
	LAZYADD(species, list(SPECIES_TAJARA))


/obj/item/clothing/shoes/taj_old_shoes
	desc = "An old pattern shoes made of blackened leather with greenish protector. Built to keep moisture out and prevent \"trench paw\". This ones are for cold winter periods and cover the whole feet."
	name = "vintage boots"
	icon_state = "taj_old_shoes"
	item_state = "taj_old_shoes"
	icon = 'mods/tajara/icons/shoes.dmi'
	item_icons = list(slot_shoes_str = 'mods/tajara/icons/onmob_feet.dmi')
	species_restricted = list(SPECIES_TAJARA)

/obj/item/clothing/shoes/taj_new_shoes
	desc = "A new pattern boots made of black leather with a slighly blueish tint. This ones quite ergonomic and not as encumbering as the old boots. Built to keep moisture out and prevent \"trench paw\". This ones are for cold winter periods and cover the whole feet."
	name = "military boots"
	icon_state = "taj_new_shoes"
	item_state = "taj_new_shoes"
	icon = 'mods/tajara/icons/shoes.dmi'
	item_icons = list(slot_shoes_str = 'mods/tajara/icons/onmob_feet.dmi')
	species_restricted = list(SPECIES_TAJARA)

/obj/item/clothing/shoes/taj_new_shoes_cut
	desc = "A new pattern boots made of black leather with a slighly blueish tint. This ones quite ergonomic and not as encumbering as the old boots. Light and toeless version for long distance marches!"
	name = "toeless military  boots"
	icon_state = "taj_new_shoes"
	item_state = "taj_new_shoes_cut"
	icon = 'mods/tajara/icons/shoes.dmi'
	item_icons = list(slot_shoes_str = 'mods/tajara/icons/onmob_feet.dmi')
	species_restricted = list(SPECIES_TAJARA)

/obj/item/clothing/shoes/taj_old_shoes_cut
	desc = "An old pattern shoes made of blackened leather with greenish protector. Built to withstand a lot of abuse during travel. This ones are for \"warmer\" and dry periods, good for hiking, good for toes."
	name = "toeless vintage boots"
	icon_state = "taj_old_shoes"
	item_state = "taj_old_shoes_cut"
	icon = 'mods/tajara/icons/shoes.dmi'
	item_icons = list(slot_shoes_str = 'mods/tajara/icons/onmob_feet.dmi')
	species_restricted = list(SPECIES_TAJARA)
