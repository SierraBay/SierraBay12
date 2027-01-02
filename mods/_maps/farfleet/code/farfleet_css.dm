/* CLOTHING
 * ========
 */

/obj/item/clothing/under/css
	abstract_type = /obj/item/clothing/under/css
	name = "base uniform, CSS"
	desc = "You should not see this."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(
		slot_w_uniform_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_l_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_r_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	sprite_sheets = list()
	gender_icons = 1
	siemens_coefficient = 0.9
	armor = list(
		melee = ARMOR_MELEE_MINOR,
		energy = ARMOR_ENERGY_MINOR
	)

/obj/item/clothing/under/css/service
	name = "service uniform, CSS"
	desc = "A black service shirt and trousers with crimson stripes from a Confederate Security Service uniform."
	icon_state = "under_service"
	item_state_slots = list(
		slot_l_hand_str = "under_service_held_l",
		slot_r_hand_str = "under_service_held_r"
	)
	accessories = list(/obj/item/clothing/accessory/red_long)

/obj/item/clothing/under/css/service/pine
	name = "pine service uniform, CSS"
	desc = "A service shirt and trousers with crimson stripes from a Confederate Security Service uniform. This set is dyed pine black."
	icon_state = "under_service_pine"
	item_state_slots = list(
		slot_l_hand_str = "under_service_pine_held_l",
		slot_r_hand_str = "under_service_pine_held_r"
	)

/obj/item/clothing/under/css/service/skirt
	name = "service skirt uniform, CSS"
	desc = "A black service shirt and pencil skirt with crimson piping from a Confederate Security Service uniform."
	icon_state = "under_skirt"
	body_parts_covered = FULL_TORSO | ARMS

/obj/item/clothing/under/css/service/skirt/pine
	name = "pine service skirt uniform, CSS"
	desc = "A service shirt and pencil skirt with crimson piping from a Confederate Security Service uniform. This set is dyed pine black."
	icon_state = "under_skirt_pine"
	item_state_slots = list(
		slot_l_hand_str = "under_service_pine_held_l",
		slot_r_hand_str = "under_service_pine_held_r"
	)

/obj/item/clothing/under/css/combat
	name = "combat uniform, CSS"
	desc = "Black urban camouflage fatigues made of tear-resistant fabric, worn by Confederate Security Service field operatives."
	icon_state = "under_combat"
	item_state_slots = list(
		slot_l_hand_str = "under_combat_held_l",
		slot_r_hand_str = "under_combat_held_r"
	)
	armor = list(
		melee = ARMOR_MELEE_SMALL,
		bullet = ARMOR_BALLISTIC_MINOR,
		laser = ARMOR_LASER_MINOR,
		energy = ARMOR_ENERGY_MINOR
	)

/obj/item/clothing/under/css/combat/pine
	name = "pine combat uniform, CSS"
	desc = "Pine black camouflage fatigues made of tear-resistant fabric, worn by Confederate Security Service field operatives."
	icon_state = "under_combat_pine"
	item_state_slots = list(
		slot_l_hand_str = "under_combat_pine_held_l",
		slot_r_hand_str = "under_combat_pine_held_r"
	)

/obj/item/clothing/suit/storage/toggle/css
	abstract_type = /obj/item/clothing/suit/storage/toggle/css
	name = "base coat, CSS"
	desc = "You should not see this."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(
		slot_wear_suit_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_l_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_r_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	sprite_sheets = list()
	blood_overlay_type = "coatblood"
	body_parts_covered = FULL_TORSO | ARMS

/obj/item/clothing/suit/storage/toggle/css/greatcoat
	name = "greatcoat, CSS"
	desc = "A heavy double-breasted black leather greatcoat from a Confederate Security Service uniform."
	icon_state = "suit_coat"
	item_state_slots = list(
		slot_l_hand_str = "suit_coat_held_l",
		slot_r_hand_str = "suit_coat_held_r"
	)

/obj/item/clothing/suit/storage/toggle/css/greatcoat/pine
	name = "pine greatcoat, CSS"
	desc = "A heavy double-breasted pine black greatcoat from a Confederate Security Service uniform."
	icon_state = "suit_coat_pine"
	item_state_slots = list(
		slot_l_hand_str = "suit_coat_pine_held_l",
		slot_r_hand_str = "suit_coat_pine_held_r"
	)

/obj/item/clothing/suit/storage/toggle/css/duffle
	name = "duffle coat, CSS"
	desc = "A hooded black duffle coat with steel toggle fasteners, issued to Confederate Security Service field personnel."
	icon_state = "suit_duffle"
	item_state_slots = list(
		slot_l_hand_str = "suit_duffle_held_l",
		slot_r_hand_str = "suit_duffle_held_r"
	)

/obj/item/clothing/suit/storage/toggle/css/duffle/pine
	name = "pine duffle coat, CSS"
	desc = "A hooded pine black duffle coat with steel toggle fasteners, issued to Confederate Security Service field personnel."
	icon_state = "suit_duffle_pine"
	item_state_slots = list(
		slot_l_hand_str = "suit_duffle_pine_held_l",
		slot_r_hand_str = "suit_duffle_pine_held_r"
	)

/obj/item/clothing/suit/armor/pcarrier/css
	name = "plate carrier, CSS"
	desc = "A lightweight black plate carrier vest with crimson identification tabs, issued to Confederate Security Service field operatives."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/_maps/farfleet/icons/css_onmob.dmi')
	icon_state = "suit_pcarrier"
	item_state_slots = list(
		slot_l_hand_str = "armor",
		slot_r_hand_str = "armor"
	)
	sprite_sheets = list()

/obj/item/clothing/suit/armor/pcarrier/css/medium
	accessories = list(
		/obj/item/clothing/accessory/armor_plate/medium,
		/obj/item/clothing/accessory/arm_guards,
		/obj/item/clothing/accessory/leg_guards,
		/obj/item/clothing/accessory/storage/pouches
	)
	item_flags = ITEM_FLAG_THICKMATERIAL | ITEM_FLAG_INVALID_FOR_CHAMELEON

/obj/item/clothing/suit/armor/pcarrier/css/pine
	name = "pine plate carrier, CSS"
	desc = "A lightweight pine black plate carrier vest with crimson identification tabs, issued to Confederate Security Service field operatives."
	icon_state = "suit_pcarrier_pine"

/obj/item/clothing/suit/armor/pcarrier/css/medium/pine
	name = "pine plate carrier, CSS"
	desc = "A lightweight pine black plate carrier vest with crimson identification tabs, issued to Confederate Security Service field operatives."
	icon_state = "suit_pcarrier_pine"

/obj/item/clothing/head/css
	abstract_type = /obj/item/clothing/head/css
	name = "base hat, CSS"
	desc = "You should not see this."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(
		slot_head_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_l_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_r_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	item_state_slots = list(
		slot_l_hand_str = "hat_held_l",
		slot_r_hand_str = "hat_held_r"
	)
	sprite_sheets = list()

/obj/item/clothing/head/css/service
	name = "service cover, CSS"
	desc = "A peaked service cap from a Confederate Security Service uniform. A crimson band runs around the black crown."
	icon_state = "hat_service"

/obj/item/clothing/head/css/service/pine
	name = "pine service cover, CSS"
	desc = "A peaked service cap from a Confederate Security Service uniform. A crimson band runs around the pine black crown."
	icon_state = "hat_service_pine"
	item_state_slots = list(
		slot_l_hand_str = "hat_pine_held_l",
		slot_r_hand_str = "hat_pine_held_r"
	)

/obj/item/clothing/head/css/command
	name = "command cover, CSS"
	desc = "A senior officers' black peaked cap with a crimson band from a Confederate Security Service uniform. Silver braid runs along the visor."
	icon_state = "hat_command"

/obj/item/clothing/head/css/command/pine
	name = "pine command cover, CSS"
	desc = "A senior officers' pine black peaked cap with a crimson band from a Confederate Security Service uniform. Silver braid runs along the visor."
	icon_state = "hat_command_pine"
	item_state_slots = list(
		slot_l_hand_str = "hat_pine_held_l",
		slot_r_hand_str = "hat_pine_held_r"
	)

/obj/item/clothing/head/css/garrison
	name = "garrison cap, CSS"
	desc = "A black garrison cap with crimson piping and a small badge, worn by Confederate Security Service field operatives."
	icon_state = "hat_garrison"

/obj/item/clothing/head/css/garrison/pine
	name = "pine garrison cap, CSS"
	desc = "A pine black garrison cap with crimson piping and a small badge, worn by Confederate Security Service field operatives."
	icon_state = "hat_garrison_pine"
	item_state_slots = list(
		slot_l_hand_str = "hat_pine_held_l",
		slot_r_hand_str = "hat_pine_held_r"
	)

/obj/item/clothing/accessory/helmet_cover/css
	name = "helmet cover, CSS"
	desc = "A fabric cover for armored helmets. This one is black, with the crimson diamond of the Confederate Security Service on the front and crimson tabs on the sides."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	icon_override = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	accessory_icons = list(
		slot_tie_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_head_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	icon_state = "helmcover"
	sprite_sheets = list()

/obj/item/clothing/accessory/helmet_cover/css/pine
	name = "pine helmet cover, CSS"
	desc = "A fabric cover for armored helmets. This one is pine black, with the crimson diamond of the Confederate Security Service on the front and crimson tabs on the sides."
	icon_state = "helmcover_pine"

/* SPECIAL FORCES GEAR
 * ========
 */

/obj/item/clothing/head/helmet/tactical/css
	name = "tactical helmet, CSS"
	desc = "A matte black helmet made from advanced ceramic, issued to Confederate Security Service field operatives."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(slot_head_str = 'mods/_maps/farfleet/icons/css_onmob.dmi')
	icon_state = "helmet"
	sprite_sheets = list()

/obj/item/clothing/glasses/tacgoggles/css
	name = "tactical goggles, CSS"
	desc = "Self-polarizing goggles with light amplification for dark environments. The steel-tinted lenses are made in the Confederation."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(slot_glasses_str = 'mods/_maps/farfleet/icons/css_onmob.dmi')
	icon_state = "goggles"
	off_state = "goggles_off"
	sprite_sheets = list()

/obj/item/clothing/accessory/glassesmod/psi/css
	name = "\improper Tsiklop-8 psimonitor sights"
	desc = "A helmet-mounted device for visualizing psionic auras through a single bulky nullglass ocular. Developed by the Confederate Security Service's 'P' Department."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	icon_override = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	accessory_icons = list(
		slot_tie_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_goggles_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_head_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	icon_state = "visor"
	off_state = "visor_off"
	sprite_sheets = list()

// Красный окуляр опущенного визора светится в темноте
/obj/item/clothing/accessory/glassesmod/psi/css/get_mob_overlay(mob/user_mob, slot)
	var/image/ret = ..()
	if(!active || !user_mob || !istype(ret))
		return ret
	var/mutable_appearance/glow = emissive_appearance(icon_override, "visor_glow", -15)
	glow.filters = ret.filters
	ret.AddOverlays(glow)
	user_mob.z_flags |= ZMM_MANGLE_PLANES
	return ret

/obj/item/gun/projectile/automatic/jaguar/specops
	name = "special operations submachine gun"
	desc = "An NZ SMG-15S, the special operations version of the 'Jaguar' suppressed submachine gun issued to the Confederate Security Service. \
	It has a blackened finish, a reflex sight and a foregrip."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(
		slot_l_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_r_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	icon_state = "smg_specops"
	item_state_slots = list(
		slot_l_hand_str = "smg_specops_held_l",
		slot_r_hand_str = "smg_specops_held_r"
	)
	accuracy = -0.5
	one_hand_penalty = 1

/obj/item/gun/projectile/automatic/jaguar/specops/toggle_stock()
	..()
	accuracy = folded ? -0.5 : 2
	one_hand_penalty = folded ? 1 : 2

/obj/item/gun/projectile/automatic/jaguar/specops/nullglass
	magazine_type = /obj/item/ammo_magazine/machine_pistol/nullglass

/obj/item/storage/belt/holster/security/tactical/css
	var/magazine_type = /obj/item/ammo_magazine/machine_pistol

// Не startswith: он заполняет пояс раньше, чем у того появляется кобура
/obj/item/storage/belt/holster/security/tactical/css/Initialize()
	. = ..()
	for(var/i in 1 to 6)
		new magazine_type(src)
	new /obj/item/handcuffs(src)
	new /obj/item/handcuffs(src)
	new /obj/item/melee/telebaton(src)
	queue_icon_update()

/obj/item/storage/belt/holster/security/tactical/css/nullglass
	magazine_type = /obj/item/ammo_magazine/machine_pistol/nullglass

// Все доступы ГКК, какие есть в игре. У ICGNV Hound своего нет, он закрыт на access_syndicate
/obj/item/card/id/awayiccgn/css
	desc = "A black identification card issued to Confederate Security Service personnel."
	assignment = "CSS Operative"
	color = COLOR_GRAY20
	detail_color = COLOR_MAROON
	extra_details = list("goldstripe")
	access = list(
		access_away_iccgn,
		access_away_iccgn_droptroops,
		access_away_iccgn_sergeant,
		access_away_iccgn_captain,
		access_syndicate
	)

/obj/item/card/id/awayiccgn/css/department_p
	desc = "A black identification card issued to personnel of the Confederate Security Service's 'P' Department."
	assignment = "'P' Department Operative"
	detail_color = COLOR_NULLGLASS

/* RADIO
 * ========
 */

var/global/const/CSS_FREQ = 1342

// Ретранслятор КСБ не стоит ни на одной карте, поэтому связь работает и без корабля ГКК в раунде
/obj/machinery/telecomms/allinone/css
	name = "CSS relay satellite"
	listening_freqs = list(CSS_FREQ)
	freq_listening = list(CSS_FREQ)
	channel_color = "#a8324a"
	channel_name = "CSS"
	construct_state = null

// Он вне карты: ни соседей для связи, ни питания, ни воздуха у него нет
/obj/machinery/telecomms/allinone/css/LateInitialize()
	return

/obj/machinery/telecomms/allinone/css/Process()
	return PROCESS_KILL

/obj/machinery/telecomms/allinone/css/power_change()
	return FALSE

/obj/item/device/encryptionkey/css
	name = "\improper CSS radio encryption key"
	channels = list("ICGN Ship" = 1, "CSS" = 1)

/obj/item/device/radio/headset/css
	name = "\improper CSS radio headset"
	desc = "A black headset tuned to the Confederate Security Service's own relay. It can also reach the department channel of ICCG Navy ships."
	icon_state = "syndie_headset"
	item_state = "headset"
	frequency = CSS_FREQ
	ks1type = /obj/item/device/encryptionkey/css

/obj/item/device/radio/headset/css/Initialize()
	var/static/obj/machinery/telecomms/allinone/css/relay
	if(QDELETED(relay))
		relay = new
	radiochannels["CSS"] = CSS_FREQ
	radiochannels["ICGN Ship"] = ICCGN_FREQ
	return ..()

/* GARMENT BAGS
 * ========
 */

/obj/item/storage/garment_bag/css
	name = "garment bag, CSS"
	desc = "A black zippered garment bag marked with the crimson diamond of the Confederate Security Service."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	item_icons = list(
		slot_l_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_r_hand_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	startswith = list(
		/obj/item/clothing/head/css/service,
		/obj/item/clothing/head/css/garrison,
		/obj/item/clothing/accessory/helmet_cover/css,
		/obj/item/clothing/under/css/service,
		/obj/item/clothing/under/css/service/skirt,
		/obj/item/clothing/under/css/combat,
		/obj/item/clothing/suit/storage/toggle/css/greatcoat,
		/obj/item/clothing/suit/storage/toggle/css/duffle,
		/obj/item/clothing/shoes/dress,
		/obj/item/clothing/shoes/dressheels
	)

/obj/item/storage/garment_bag/css/pine
	name = "pine garment bag, CSS"
	desc = "A pine black zippered garment bag marked with the crimson diamond of the Confederate Security Service."
	icon_state = "garment_bag_pine"
	item_state_slots = list(
		slot_l_hand_str = "garment_bag_pine_held_l",
		slot_r_hand_str = "garment_bag_pine_held_r"
	)
	startswith = list(
		/obj/item/clothing/head/css/service/pine,
		/obj/item/clothing/head/css/garrison/pine,
		/obj/item/clothing/accessory/helmet_cover/css/pine,
		/obj/item/clothing/under/css/service/pine,
		/obj/item/clothing/under/css/service/skirt/pine,
		/obj/item/clothing/under/css/combat/pine,
		/obj/item/clothing/suit/storage/toggle/css/greatcoat/pine,
		/obj/item/clothing/suit/storage/toggle/css/duffle/pine,
		/obj/item/clothing/suit/armor/pcarrier/css/pine,
		/obj/item/clothing/shoes/dress,
		/obj/item/clothing/shoes/dressheels
	)

/* INSIGNIA
 * ========
 */

/obj/item/clothing/accessory/css
	abstract_type = /obj/item/clothing/accessory/css
	name = "base insignia, CSS"
	desc = "You should not see this."
	icon = 'mods/_maps/farfleet/icons/css_obj.dmi'
	accessory_icons = list(
		slot_w_uniform_str = 'mods/_maps/farfleet/icons/css_onmob.dmi',
		slot_wear_suit_str = 'mods/_maps/farfleet/icons/css_onmob.dmi'
	)
	icon_state = null
	on_rolled_down = ACCESSORY_ROLLED_NONE
	w_class = ITEM_SIZE_TINY
	accessory_flags = ACCESSORY_REMOVABLE | ACCESSORY_HIGH_VISIBILITY

/obj/item/clothing/accessory/css/get_fibers()
	return null

/obj/item/clothing/accessory/css/rank
	abstract_type = /obj/item/clothing/accessory/css/rank
	slot = ACCESSORY_SLOT_RANK
	gender = PLURAL

/obj/item/clothing/accessory/css/rank/fa7
	name = "rank insignia, FA7 Ensign"
	desc = "Insignia denoting the CSS FA-7 rank of Ensign of Confederate Security."
	icon_state = "rank_fa7"

/obj/item/clothing/accessory/css/rank/ia6
	name = "rank insignia, IA6 Commissar"
	desc = "Insignia denoting the CSS IA-6 rank of Commissar of Confederate Security."
	icon_state = "rank_ia6"

/obj/item/clothing/accessory/css/patch
	abstract_type = /obj/item/clothing/accessory/css/patch
	slot = ACCESSORY_SLOT_INSIGNIA

/obj/item/clothing/accessory/css/patch/service
	name = "uniform patch, Confederate Security Service"
	desc = "An embroidered patch with a sword and a black star on a crimson diamond over a striped shield. This one indicates that its wearer is part of the Confederate Security Service."
	icon_state = "patch_css"

/obj/item/clothing/accessory/css/patch/department_p
	name = "uniform patch, 'P' Department"
	desc = "An embroidered patch. This one indicates that its wearer is part of the Confederate Security Service's 'P' Department."
	icon_state = "patch_p"

/obj/item/clothing/proc/pin_css_insignia(list/insignia_types)
	for(var/insignia_type in insignia_types)
		var/obj/item/clothing/accessory/insignia = new insignia_type
		if(can_attach_accessory(insignia))
			attach_accessory(null, insignia)
		else
			qdel(insignia)

/* ADMIN OUTFITS
 * ========
 */

/singleton/hierarchy/outfit/css
	hierarchy_type = /singleton/hierarchy/outfit/css
	// Dressup передаёт flags как equip_adjustments: с OUTFIT_RESET_EQUIPMENT гарнитура стала бы обычной
	flags = OUTFIT_ADJUSTMENT_SKIP_SURVIVAL_GEAR | OUTFIT_ADJUSTMENT_SKIP_BACKPACK
	uniform = /obj/item/clothing/under/css/service
	suit = /obj/item/clothing/suit/storage/toggle/css/greatcoat
	shoes = /obj/item/clothing/shoes/iccgn/service
	gloves = /obj/item/clothing/gloves/iccgn/duty
	l_ear = /obj/item/device/radio/headset/css
	back = /obj/item/storage/backpack/satchel/leather/black
	id_slot = slot_wear_id
	id_types = list(/obj/item/card/id/awayiccgn/css)
	var/list/insignia

/singleton/hierarchy/outfit/css/post_equip(mob/living/carbon/human/H)
	..()
	for(var/obj/item/clothing/target in list(H.w_uniform, H.wear_suit))
		target.pin_css_insignia(insignia)

/singleton/hierarchy/outfit/css/ensign
	name = "ICCG CSS - Ensign"
	id_pda_assignment = "Ensign of Confederate Security"
	head = /obj/item/clothing/head/css/service
	insignia = list(
		/obj/item/clothing/accessory/css/rank/fa7,
		/obj/item/clothing/accessory/css/patch/service
	)

/singleton/hierarchy/outfit/css/operative
	name = "ICCG CSS - Combat Operative"
	head = /obj/item/clothing/head/helmet/tactical/css
	mask = /obj/item/clothing/mask/balaclava
	glasses = /obj/item/clothing/glasses/tacgoggles/css
	uniform = /obj/item/clothing/under/css/combat
	suit = /obj/item/clothing/suit/armor/pcarrier/css/medium
	shoes = /obj/item/clothing/shoes/combat
	belt = /obj/item/storage/belt/holster/security/tactical/css
	gloves = /obj/item/clothing/gloves/thick/swat
	back = /obj/item/storage/backpack/rucksack
	r_hand = /obj/item/gun/projectile/automatic/jaguar/specops
	backpack_contents = list(/obj/item/clothing/head/css/garrison = 1)
	var/list/helmet_accessories = list(/obj/item/clothing/accessory/helmet_cover/css)
	insignia = list(
		/obj/item/clothing/accessory/css/rank/fa7,
		/obj/item/clothing/accessory/css/patch/service
	)

/singleton/hierarchy/outfit/css/operative/post_equip(mob/living/carbon/human/H)
	..()
	var/obj/item/clothing/helmet = H.head
	if(istype(helmet))
		helmet.pin_css_insignia(helmet_accessories)

/singleton/hierarchy/outfit/css/operative/department_p
	name = "ICCG CSS - 'P' Department Operative"
	belt = /obj/item/storage/belt/holster/security/tactical/css/nullglass
	r_hand = /obj/item/gun/projectile/automatic/jaguar/specops/nullglass
	id_types = list(/obj/item/card/id/awayiccgn/css/department_p)
	backpack_contents = list(
		/obj/item/clothing/head/css/garrison = 1,
		/obj/item/ammobox/pistol/nullglass = 1
	)
	helmet_accessories = list(
		/obj/item/clothing/accessory/helmet_cover/css,
		/obj/item/clothing/accessory/glassesmod/psi/css
	)
	insignia = list(
		/obj/item/clothing/accessory/css/rank/fa7,
		/obj/item/clothing/accessory/css/patch/department_p
	)

/singleton/hierarchy/outfit/css/commissar
	name = "ICCG CSS - Commissar"
	id_pda_assignment = "Commissar of Confederate Security"
	head = /obj/item/clothing/head/css/command
	insignia = list(
		/obj/item/clothing/accessory/css/rank/ia6,
		/obj/item/clothing/accessory/css/patch/service
	)

/singleton/hierarchy/outfit/css/ensign/pine
	name = "ICCG CSS - Ensign (Pine)"
	head = /obj/item/clothing/head/css/service/pine
	uniform = /obj/item/clothing/under/css/service/pine
	suit = /obj/item/clothing/suit/storage/toggle/css/greatcoat/pine

/singleton/hierarchy/outfit/css/operative/pine
	name = "ICCG CSS - Combat Operative (Pine)"
	uniform = /obj/item/clothing/under/css/combat/pine
	suit = /obj/item/clothing/suit/armor/pcarrier/css/medium/pine
	backpack_contents = list(/obj/item/clothing/head/css/garrison/pine = 1)
	helmet_accessories = list(/obj/item/clothing/accessory/helmet_cover/css/pine)

/singleton/hierarchy/outfit/css/operative/department_p/pine
	name = "ICCG CSS - 'P' Department Operative (Pine)"
	uniform = /obj/item/clothing/under/css/combat/pine
	suit = /obj/item/clothing/suit/armor/pcarrier/css/medium/pine
	backpack_contents = list(
		/obj/item/clothing/head/css/garrison/pine = 1,
		/obj/item/ammobox/pistol/nullglass = 1
	)
	helmet_accessories = list(
		/obj/item/clothing/accessory/helmet_cover/css/pine,
		/obj/item/clothing/accessory/glassesmod/psi/css
	)

/singleton/hierarchy/outfit/css/commissar/pine
	name = "ICCG CSS - Commissar (Pine)"
	head = /obj/item/clothing/head/css/command/pine
	uniform = /obj/item/clothing/under/css/service/pine
	suit = /obj/item/clothing/suit/storage/toggle/css/greatcoat/pine
