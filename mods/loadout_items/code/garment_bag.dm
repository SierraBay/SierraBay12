// TODO: впихнуть одежду глав в эту штуку и положить в шкафчики
/obj/item/storage/garment_bag
	name = "garment bag"
	desc = "A zippered bag with a hanger hook, used to store and carry clothing."
	icon = 'mods/loadout_items/icons/garment_bag.dmi'
	item_icons = list(
		slot_l_hand_str = 'mods/loadout_items/icons/garment_bag.dmi',
		slot_r_hand_str = 'mods/loadout_items/icons/garment_bag.dmi'
	)
	icon_state = "garment_bag"
	item_state_slots = list(
		slot_l_hand_str = "garment_bag_held_l",
		slot_r_hand_str = "garment_bag_held_r"
	)
	w_class = ITEM_SIZE_HUGE
	max_w_class = ITEM_SIZE_NORMAL
	storage_slots = 12
	allow_slow_dump = TRUE
	open_sound = 'sound/effects/storage/unzip.ogg'
	contents_allowed = list(
		/obj/item/clothing/under,
		/obj/item/clothing/head,
		/obj/item/clothing/shoes,
		/obj/item/clothing/gloves,
		/obj/item/clothing/accessory,
		/obj/item/clothing/suit/storage,
		/obj/item/clothing/suit/armor/pcarrier
	)
