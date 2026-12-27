// Fancy Jackets (referenses to films, games, etc)

/obj/item/clothing/suit/storage/drive_jacket
	name = "drive jacket"
	desc = "Stylish jacket for a real hero. Just like me."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "drive_jacket"
	item_state = "drive_jacket"

/obj/item/clothing/suit/storage/toggle/the_jacket
	name = "the jacket"
	desc = "Old fashioned jacket. For lonely ride across southern city. Or for working on hotline may be?"
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "the_jacket"

/obj/item/clothing/suit/storage/leon_jacket
	name = "patterned leather jacket"
	desc = "A black leather jacket wit some bizarre patterns."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "leon_jacket"
	item_state = "leon_jacket"

/obj/item/clothing/suit/storage/toggle/longjacket
	name = "long jacket"
	desc = "A long gray jacket"
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "longjacket_o"

/obj/item/clothing/suit/storage/tgbomber
	name = "modern bomber jacket"
	desc = "A leather bomber jacket."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "bomberjacket"
	body_parts_covered = UPPER_TORSO|ARMS
	cold_protection = UPPER_TORSO|ARMS
	min_cold_protection_temperature = T0C - 20

/obj/item/clothing/suit/storage/brand_jacket
	name = "blue brand jacket"
	desc = "What a fiery coloration."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "brand_jacket"
	item_state = "brand_jacket"

/obj/item/clothing/suit/storage/brand_orange_jacket
	name = "orange brand jacket"
	desc = "What a fiery coloration."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "brand_orange_jacket"
	item_state = "brand_orange_jacket"

/obj/item/clothing/suit/storage/brand_rjacket
	name = "red brand jacket"
	desc = "What a fiery coloration."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "brand_rjacket"
	item_state = "brand_rjacket"

/obj/item/clothing/suit/storage/hooded/faln_jacket
	name = "faln jacket"
	desc = "A very special piece of sports apparel, this jacket is warm, completely water and wind proof, and provides the air circulation through the membrane in its inner shell."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "papaleroy_faln_jacket"
	body_parts_covered = UPPER_TORSO|LOWER_TORSO|ARMS
	action_button_name = "Toggle Hood"
	hoodtype = /obj/item/clothing/head/faln_jacket_hood

/obj/item/clothing/head/faln_jacket_hood
	name = "faln jacket hood"
	desc = "A hood attached to a faln jacket hood."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_head_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "papaleroy_faln_jacket_hood"
	body_parts_covered = HEAD
	flags_inv = HIDEEARS | BLOCKHAIR

//Pullower

/obj/item/clothing/suit/storage/old_pullover
	name = "old pullover"
	desc = "old style pullover"
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "pullover"
	item_state = "pullover"

// Coats

/obj/item/clothing/suit/storage/long_coat
	name = "long coat"
	desc = "Just a blank fabric black longcoat. It's surprisingly light."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "long_coat"
	item_state = "long_coat"

/obj/item/clothing/suit/storage/gentlecoat
	name = "gentlecoat"
	desc = "A tweed tailcoat purposed for some wannabe gentleman."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "gentlecoat"
	item_state = "gentlecoat"

/obj/item/clothing/suit/storage/tailcoat
	name = "tailcoat"
	desc = "A very delicate tailcoat, it imbues its wearer with vibe of snobbery and excessive self-importance."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "papaleroy_tailcoat"
	item_state = "papaleroy_tailcoat"

/obj/item/clothing/suit/storage/jensencoat
	name = "short trenchcoat"
	desc = "You may've never asked for this."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "jensencoat"
	item_state = "jensencoat"

/obj/item/clothing/suit/storage/toggle/blackcoat
	name = "black coat"
	desc = "A long leather raincoat. It makes you feel like a human being."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi',
		slot_l_hand_str = 'mods/loadout_items/icons/inhand_l.dmi',
		slot_r_hand_str = 'mods/loadout_items/icons/inhand_r.dmi',
	)
	item_state_slots = list(
		slot_l_hand_str = "blackcoat",
		slot_r_hand_str = "blackcoat",
	)
	icon_state = "blackcoat"
	blood_overlay_type = "coatblood"

/obj/item/clothing/suit/storage/belted_trenchcoat
	name = "belted black trenchcoat"
	desc = "That shade of black just makes you look a bit more evil. Good for those mafia types."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "trenchcoat_black"
	item_state = "trenchcoat_black"
	blood_overlay_type = "coatblood"

/obj/item/clothing/suit/storage/belted_trenchcoat/brown
	name = "belted brown trenchcoat"
	desc = "It makes you stand out. Just the opposite of why it's typically worn."
	icon_state = "trenchcoat_brown"
	item_state = "trenchcoat_brown"

// Kimonio

/obj/item/clothing/suit/storage/kimono
	name = "kimono"
	desc = "Traditional Japanese garb, purposed for wearing by women."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "kimono"
	item_state = "kimono"
	body_parts_covered = UPPER_TORSO

/obj/item/clothing/suit/storage/kimono/blue
	name = "blue kimono"
	desc = "Traditional Japanese garb, purposed for wearing by women."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "blue_kimono"
	item_state = "blue_kimono"

/obj/item/clothing/suit/storage/kimono/red_short
	name = "red short kimono"
	desc = "Traditional Japanese garb, purposed for wearing by women. This one is shortened for some extra style points."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "red_short_kimono"
	item_state = "red_short_kimono"

/obj/item/clothing/suit/storage/kimono/black
	name = "black kimono"
	desc = "Traditional Japanese garb, purposed for wearing by women."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "black_kimono"
	item_state = "black_kimono"

/obj/item/clothing/suit/storage/kimono/pink
	name = "pink kimono"
	desc = "Traditional Japanese garb with a floral pattern and a wide dark sash, purposed for wearing by women."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi',
		slot_l_hand_str = 'mods/loadout_items/icons/inhand_l.dmi',
		slot_r_hand_str = 'mods/loadout_items/icons/inhand_r.dmi',
	)
	icon_state = "kimono_pink"
	item_state = "kimono_pink"

// First responder jacket

/obj/item/clothing/suit/storage/toggle/fr_jacket/highvis
	name = "first responder jacket"
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')

/obj/item/clothing/suit/storage/toggle/fr_jacket/highvis/New()
	. = ..()
	sprite_sheets[SPECIES_UNATHI] = 'mods/loadout_items/icons/unathi/onmob_suit_unathi.dmi'

// Unathi garments

/obj/item/clothing/suit/storage/security
	name = "Big Security Jacket"
	desc = "A pretty big jacket with deep pockets, favored by unathi mercenaries. It's too big to fit anyone, but unathi."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	sprite_sheets = list(
		SPECIES_UNATHI = 'mods/loadout_items/icons/onmob_suit.dmi'
	)
	icon_state = "unathi_secjacket"
	item_state = "unsecjacket"

	species_restricted = list(SPECIES_UNATHI)
	w_class = ITEM_SIZE_NORMAL
	allowed = list(
		/obj/item/gun,
		/obj/item/ammo_magazine,
		/obj/item/ammo_casing,
		/obj/item/melee/baton,
		/obj/item/handcuffs,
		/obj/item/tank/oxygen_emergency,
		/obj/item/tank/oxygen_emergency_extended,
		/obj/item/tank/nitrogen_emergency
	)
	siemens_coefficient = 0.9
	body_parts_covered = UPPER_TORSO|LOWER_TORSO|ARMS

//Aurora stuff
/obj/item/clothing/suit/storage/dominia
	name = "Avalon greatcoat"
	desc = "This is a great coat in the style of Avalon nobility. It's the latest fashion across the Kingdom's territories."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "greatcoat_red"
	item_state = "greatcoat_red"

/obj/item/clothing/suit/storage/dominia/gold
	icon_state = "greatcoat_gold"
	item_state = "greatcoat_gold"

/obj/item/clothing/suit/storage/dominia/black
	icon_state = "greatcoat_black"
	item_state = "greatcoat_black"

/obj/item/clothing/suit/storage/dominia/coat
	name = "Avalon coat"
	desc = "This is a coat in the style of Avalon nobility. It's the latest fashion across the Kingdom's territories."
	icon_state = "coat_red"
	item_state = "coat_red"

/obj/item/clothing/suit/storage/dominia/coat/gold
	icon_state = "coat_gold"
	item_state = "coat_gold"

/obj/item/clothing/suit/storage/dominia/coat/black
	icon_state = "coat_black"
	item_state = "coat_black"

/obj/item/clothing/suit/storage/dominia/consular
	name = "Avalon consular's greatcoat"
	desc = "An Avalon greatcoat issued to members of His Majesty's Chancellery, designed in the typical Avalonian fashion."
	icon_state = "dominia_consular_greatcoat"
	item_state = "dominia_consular_greatcoat"

/obj/item/clothing/suit/storage/dominia/consular/coat
	name = "Avalon consular's coat"
	desc = "An Avalon coat issued to members of His Majesty's Chancellery, designed in the typical Avalonian fashion."
	icon_state = "dominia_consular_coat"
	item_state = "dominia_consular_coat"

/obj/item/clothing/suit/storage/dominia/consular/red
	icon_state = "dominia_consular_greatcoat_red"
	item_state = "dominia_consular_greatcoat_red"

/obj/item/clothing/suit/storage/dominia/consular/coat/red
	icon_state = "dominia_consular_coat_red"
	item_state = "dominia_consular_coat_red"

// failu's jackets

/obj/item/clothing/suit/storage/toggle/cyan_jacket
	name = "stylish cyan jacket"
	desc = "Cool black jacket with two cyan clasps."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "cyan_jacket"

/obj/item/clothing/suit/storage/toggle/pink_jacket
	name = "black n pink jacket"
	desc = "A long black jacket with hot pink zipper. Girls edition!"
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "pink_jacket"

/obj/item/clothing/suit/storage/veryshort_jacket
	name = "short orange jacket"
	desc = "This is utterly short girlish jacket in bright orange color."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "veryshort_jacket_orange"

/obj/item/clothing/suit/storage/veryshort_jacket/green
	name = "short turquoise jacket"
	desc = "This is utterly short girlish jacket in bright turquoise color."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "veryshort_jacket_green"

/obj/item/clothing/suit/storage/furcoat
	name = "fur coat"
	desc = "Black fur coat made of synthetic fur. Label says it was made in Iolaus for Chatka"
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "furcoat"
	item_state = "furcoat"
	cold_protection = UPPER_TORSO|LOWER_TORSO|ARMS
	min_cold_protection_temperature = ARMOR_MIN_COLD_PROTECTION_TEMPERATURE

/obj/item/clothing/suit/storage/furcoat/brown
	name = "brown fur coat"
	desc = "Brown fur coat made of synthetic fur and natural leather. Label says it was made in Iolaus for Chatka"
	icon_state = "furcoat_brown"
	item_state = "furcoat_brown"

/obj/item/clothing/suit/storage/piratecoat
	name = "big leather coat"
	desc = "Large coat with shoulder pads made of synthetic leather. Label says it was made in Iolaus"
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "elite_coat"
	item_state = "elite_coat"

/obj/item/clothing/suit/storage/piratecoat/padless
	name = "big coat"
	desc = "Large coat with shoulder pads made of synthetic leather. Label says it was made in Iolaus"
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	icon_state = "elite_coat_padless"
	item_state = "elite_coat_padless"

/obj/item/clothing/suit/storage/toggle/color/blazer
	name = "blazer"
	desc = "A charming jacket."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	icon_state = "blazer"
	item_state = "blazer_su"
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	blood_overlay_type = "coatblood"
	body_parts_covered = UPPER_TORSO|ARMS
	valid_accessory_slots = list(ACCESSORY_SLOT_INSIGNIA)

/obj/item/clothing/suit/storage/toggle/color/blazer/update_clothing_icon()
	item_state = "[icon_state]_su"
	..()

/obj/item/clothing/suit/storage/toggle/color/blazer/long
	name = "long blazer"
	desc = "A charming long jacket."
	icon_state = "longblazer"
	item_state = "longblazer_su"

/obj/item/clothing/suit/storage/punk_jacket
	name = "classic leather jacket"
	desc = "Legendary design, never getting old."
	icon = 'maps/sierra/icons/obj/clothing/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'maps/sierra/icons/mob/onmob/onmob_suit.dmi')
	icon_state = "punk_jacket_clean"
	item_state = "punk_jacket_clean"

/obj/item/clothing/suit/storage/punk_jacket/edgy
	name = "punk jacket"
	desc = "Embroidered with colorful patches, insignias, spikes and chains. It also reeks sharply of sweat."
	icon_state = "punk_jacket_edgy"
	item_state = "punk_jacket_edgy"

/obj/item/clothing/suit/storage/varsity_jacket
	name = "red varsity jacket"
	desc = "A classic varsity jacket. You don't have to be on the team, but people will ask."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi',
		slot_l_hand_str = 'mods/loadout_items/icons/inhand_l.dmi',
		slot_r_hand_str = 'mods/loadout_items/icons/inhand_r.dmi',
	)
	icon_state = "varsity_red"
	item_state = "varsity_red"
	body_parts_covered = UPPER_TORSO|ARMS

/obj/item/clothing/suit/storage/varsity_jacket/nanotrasen
	name = "blue NanoTrasen varsity jacket"
	desc = "A classic varsity jacket in corporate blue. The NanoTrasen logo is proudly displayed on the back."
	icon_state = "varsity_nt"
	item_state = "varsity_nt"

/obj/item/clothing/suit/storage/varsity_jacket/brown
	name = "brown varsity jacket"
	icon_state = "varsity_brown"
	item_state = "varsity_brown"

/obj/item/clothing/suit/storage/varsity_jacket/gcc
	name = "black GCC varsity jacket"
	desc = "A classic varsity jacket styled after the flag of the Gilgamesh Colonial Confederation, with a blue stripe and a red diamond on the back."
	icon_state = "varsity_gcc"
	item_state = "varsity_gcc"

/obj/item/clothing/suit/storage/varsity_jacket/scg
	name = "sky blue SCG varsity jacket"
	desc = "A classic varsity jacket styled after the flag of the Sol Central Government, with a golden sun and a white laurel on the back."
	icon_state = "varsity_scg"
	item_state = "varsity_scg"

/obj/item/clothing/suit/storage/varsity_jacket/lordania
	name = "red and yellow Lordanian varsity jacket"
	desc = "A classic varsity jacket in the colors of the Second Lordanian Republic. One half is red, the other is yellow."
	icon_state = "varsity_slr"
	item_state = "varsity_slr"

/obj/item/clothing/suit/storage/tequila_blazer
	name = "patched green blazer"
	desc = "A green blazer with a patched shoulder. The faded tag reads 'Tequila & Sunset'. Whoever wore it first knew how to dance."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi',
		slot_l_hand_str = 'mods/loadout_items/icons/inhand_l.dmi',
		slot_r_hand_str = 'mods/loadout_items/icons/inhand_r.dmi',
	)
	icon_state = "tequila_blazer"
	item_state = "tequila_blazer"
	body_parts_covered = UPPER_TORSO|ARMS

/obj/item/clothing/suit/storage/kinema_bomber
	name = "orange bomber jacket"
	desc = "A sturdy orange bomber jacket by 'Kinema Motorwear'. Made for long rides and careful paperwork."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi',
		slot_l_hand_str = 'mods/loadout_items/icons/inhand_l.dmi',
		slot_r_hand_str = 'mods/loadout_items/icons/inhand_r.dmi',
	)
	icon_state = "kinema_bomber"
	item_state = "kinema_bomber"
	body_parts_covered = UPPER_TORSO|ARMS

/obj/item/clothing/suit/storage/victorian_coat
	name = "black victorian coat"
	desc = "A victorian style tailcoat with golden clasps, fancy!"
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi',
	)
	icon_state = "victorian_coat_black"
	item_state = "victorian_coat_black"
	blood_overlay_type = "coatblood"

/obj/item/clothing/suit/storage/victorian_coat/red
	name = "red victorian coat"
	desc = "A victorian style tailcoat with golden buttons, fancy!"
	icon_state = "victorian_coat_red"
	item_state = "victorian_coat_red"

/obj/item/clothing/suit/storage/toggle/labcoat/science/veymed
	name = "\improper Vey-Med labcoat"
	desc = "A suit that protects against minor chemical spills. It has blue stripes on the sleeves and the company logo on the chest, denoting it as a Vey-Med labcoat."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	sprite_sheets = list(SPECIES_UNATHI = 'mods/loadout_items/icons/unathi/onmob_suit_unathi.dmi')
	item_state_slots = list(
		slot_l_hand_str = "labcoat",
		slot_r_hand_str = "labcoat",
	)
	icon_state = "labcoat_veymed"

/obj/item/clothing/suit/storage/toggle/labcoat/science/xion
	name = "\improper Xion Industrial labcoat"
	desc = "A suit that protects against minor chemical spills. It has an orange collar, cuffs and hem, denoting it as a Xion Industrial labcoat."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	sprite_sheets = list(SPECIES_UNATHI = 'mods/loadout_items/icons/unathi/onmob_suit_unathi.dmi')
	item_state_slots = list(
		slot_l_hand_str = "labcoat",
		slot_r_hand_str = "labcoat",
	)
	icon_state = "labcoat_xion"

/obj/item/clothing/suit/storage/toggle/labcoat/science/wardt
	name = "\improper Ward-Takahashi labcoat"
	desc = "A suit that protects against minor chemical spills. It has orange stripes on the sleeves, dark cuffs and an orange badge on the chest, denoting it as a Ward-Takahashi labcoat."
	icon = 'mods/loadout_items/icons/obj_suit.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/loadout_items/icons/onmob_suit.dmi')
	sprite_sheets = list(SPECIES_UNATHI = 'mods/loadout_items/icons/unathi/onmob_suit_unathi.dmi')
	item_state_slots = list(
		slot_l_hand_str = "labcoat",
		slot_r_hand_str = "labcoat",
	)
	icon_state = "labcoat_wardt"
