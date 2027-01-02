	///////////////
	//GUNCABINETS//
	///////////////

/obj/structure/closet/secure_closet/guncabinet/farfleet
	name = "heavy armory cabinet"
	req_access = list(access_away_iccgn_droptroops)

/obj/structure/closet/secure_closet/guncabinet/farfleet/antitank/WillContain()
	return list(
		/obj/item/gun/magnetic/railgun/tc = 1,
		/obj/item/gun/energy/ionrifle/small/stupor = 2,
		/obj/item/rcd_ammo = 5
	)

/obj/structure/closet/secure_closet/guncabinet/farfleet/ballistics/WillContain()
	return list(
		/obj/item/storage/box/ammo/heavy = 3,
		/obj/item/gun/projectile/automatic/assault_rifle/heltek = 2,
		/obj/item/gun/projectile/sniper/panther = 1
	)

/obj/structure/closet/secure_closet/guncabinet/farfleet/energy/WillContain()
	return list(
		/obj/item/gun/energy/laser/bonfire = 3,
		/obj/item/storage/box/fragshells = 3
	)

/obj/structure/closet/secure_closet/guncabinet/farfleet/utility/WillContain()
	return list(
		/obj/item/storage/box/teargas = 1,
		/obj/item/storage/box/frags = 1,
		/obj/item/storage/box/smokes = 2,
		/obj/item/storage/box/anti_photons = 1,
		/obj/item/plastique = 6
	)

	///////////
	//CLOSETS//
	///////////

/singleton/closet_appearance/secure_closet/farfleet
	extra_decals = list(
		"stripe_vertical_left_full" = COLOR_DARK_BLUE_GRAY,
		"stripe_vertical_right_full" = COLOR_DARK_BLUE_GRAY,
		"security" = COLOR_RED_LIGHT
	)

/singleton/closet_appearance/secure_closet/farfleet/two
	color = COLOR_DARK_BLUE_GRAY
	decals = list(
		"lower_side_vent"
	)
	extra_decals = list(
		"stripe_vertical_mid_full" = COLOR_RED_LIGHT ,
		"security" = COLOR_RED_LIGHT
	)

/obj/structure/closet/secure_closet/farfleet
	name = "pioneer locker"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet/two
	req_access = list(access_away_iccgn_droptroops)

/obj/structure/closet/secure_closet/farfleet/WillContain()
	return list(
		/obj/item/storage/belt/holster/security/tactical,
		/obj/item/melee/telebaton,
		/obj/item/clothing/glasses/ballistic/security,
		/obj/item/clothing/glasses/tacgoggles,
		/obj/item/clothing/accessory/storage/black_drop,
		/obj/item/clothing/gloves/thick/combat,
		/obj/item/device/flashlight/maglight,
		/obj/item/storage/firstaid/light,
		/obj/item/gun/energy/gun,
		/obj/item/clothing/accessory/storage/holster/thigh,
		/obj/item/clothing/accessory/armor_plate/merc,
		/obj/item/clothing/head/helmet/tactical,
		/obj/item/storage/backpack/satchel/leather/black,
		/obj/item/device/binoculars,
		/obj/item/material/knife/combat,
		/obj/item/clothing/accessory/glassesmod/nvg,
		/obj/item/clothing/suit/armor/pcarrier/tan,
		/obj/item/clothing/accessory/storage/pouches/tan,
		/obj/item/clothing/accessory/leg_guards/tactical,
		/obj/item/clothing/accessory/arm_guards/tactical
	)


/obj/structure/closet/secure_closet/farfleet/sergeant
	name = "pioneer sergeant locker"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet/two
	req_access = list(access_away_iccgn_sergeant)

/obj/structure/closet/secure_closet/farfleet/sergeant/WillContain()
	return list(
		/obj/item/storage/belt/holster/security/tactical,
		/obj/item/melee/telebaton,
		/obj/item/clothing/glasses/ballistic/security,
		/obj/item/clothing/glasses/tacgoggles,
		/obj/item/clothing/accessory/storage/black_drop,
		/obj/item/clothing/gloves/thick/combat,
		/obj/item/device/flashlight/maglight,
		/obj/item/storage/firstaid/light,
		/obj/item/storage/fancy/smokable/cigar,
		/obj/item/flame/lighter/zippo/gunmetal,
		/obj/item/clothing/mask/gas/swat,
		/obj/item/gun/energy/gun,
		/obj/item/clothing/accessory/storage/holster/thigh,
		/obj/item/clothing/accessory/armor_plate/merc,
		/obj/item/clothing/head/helmet/tactical,
		/obj/item/storage/backpack/satchel/leather/black,
		/obj/item/device/binoculars,
		/obj/item/material/knife/combat,
		/obj/item/clothing/accessory/glassesmod/nvg,
		/obj/item/clothing/suit/armor/pcarrier/tan,
		/obj/item/clothing/accessory/storage/pouches/tan,
		/obj/item/clothing/accessory/leg_guards/tactical,
		/obj/item/clothing/accessory/arm_guards/tactical
	)

/obj/structure/closet/secure_closet/farfleet/fleet
	name = "crew cabinet"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet
	req_access = list(access_away_iccgn)

/obj/structure/closet/secure_closet/farfleet/fleet/WillContain()
	return list(
		/obj/item/storage/firstaid/light,
		/obj/item/clothing/mask/gas,
		/obj/item/clothing/accessory/storage/black_drop,
		/obj/item/clothing/gloves/thick,
		/obj/item/clothing/under/iccgn/utility,
		/obj/item/storage/backpack/satchel/leather/navy
	)

/obj/structure/closet/secure_closet/farfleet/fleet/engi
	name = "corps technician cabinet"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet
	req_access = list(access_away_iccgn)

/obj/structure/closet/secure_closet/farfleet/fleet/engi/WillContain()
	return list(
		/obj/item/storage/firstaid/light,
		/obj/item/clothing/mask/gas,
		/obj/item/storage/belt/utility/full,
		/obj/item/device/multitool,
		/obj/item/clothing/glasses/welding/superior,
		/obj/item/clothing/glasses/ballistic/engi,
		/obj/item/clothing/head/hardhat/orange,
		/obj/item/clothing/suit/storage/hazardvest,
		/obj/item/clothing/under/iccgn/utility,
		/obj/item/storage/backpack/satchel/leather/navy,
		/obj/item/clothing/accessory/ubac
	)

/obj/structure/closet/secure_closet/farfleet/fleet/med
	name = "pioneer corpsman cabinet"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet
	req_access = list(access_away_iccgn)

/obj/structure/closet/secure_closet/farfleet/fleet/med/WillContain()
	return list(
		/obj/item/storage/firstaid/light,
		/obj/item/clothing/mask/gas,
		/obj/item/storage/belt/medical,
		/obj/item/storage/firstaid/adv,
		/obj/item/clothing/accessory/stethoscope,
		/obj/item/clothing/glasses/ballistic/medic,
		/obj/item/clothing/accessory/storage/white_drop,
		/obj/item/clothing/suit/storage/toggle/labcoat,
		/obj/item/clothing/gloves/latex/nitrile,
		/obj/item/clothing/under/rank/medical/scrubs/black,
		/obj/item/clothing/head/surgery/black,
		/obj/item/clothing/suit/storage/hazardvest/white,
		/obj/item/clothing/under/iccgn/utility,
		/obj/item/storage/backpack/satchel/leather/navy,
		/obj/item/clothing/suit/surgicalapron
	)

/obj/structure/closet/secure_closet/farfleet/fleet_cpt
	name = "captain cabinet"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet
	req_access = list(access_away_iccgn, access_away_iccgn_captain)

/obj/structure/closet/secure_closet/farfleet/fleet_cpt/WillContain()
	return list(
		/obj/item/storage/belt/holster/security,
		/obj/item/melee/telebaton,
		/obj/item/storage/firstaid/light,
		/obj/item/device/megaphone,
		/obj/item/clothing/accessory/storage/black_drop,
		/obj/item/clothing/mask/gas,
		/obj/item/storage/fancy/smokable/cigar,
		/obj/item/flame/lighter/zippo/gunmetal,
		/obj/item/clothing/gloves/wristwatch/gold,
		/obj/item/clothing/under/iccgn/service_command,
		/obj/item/storage/backpack/satchel/leather/navy
	)

/obj/structure/closet/secure_closet/farfleet/css
	name = "CSS cabinet"
	closet_appearance = /singleton/closet_appearance/secure_closet/farfleet
	req_access = list(access_away_iccgn, access_away_iccgn_captain)

/obj/structure/closet/secure_closet/farfleet/css/WillContain()
	return list(
		/obj/item/storage/belt/holster/security,
		/obj/item/melee/telebaton,
		/obj/item/storage/firstaid/light,
		/obj/item/device/megaphone,
		/obj/item/clothing/accessory/storage/holster/thigh,
		/obj/item/clothing/mask/gas,
		/obj/item/storage/fancy/smokable/cigar,
		/obj/item/flame/lighter/zippo/gunmetal,
		/obj/item/gun/projectile/pistol/bobcat,
		/obj/item/clothing/gloves/wristwatch/gold,
		/obj/item/storage/garment_bag/css,
		/obj/item/storage/garment_bag/css/pine,
		/obj/item/clothing/head/helmet/tactical/css,
		/obj/item/clothing/mask/balaclava,
		/obj/item/clothing/suit/armor/pcarrier/css/medium,
		/obj/item/clothing/accessory/css/rank/fa7,
		/obj/item/clothing/accessory/css/patch/service,
		/obj/item/clothing/accessory/css/patch/department_p,
		/obj/item/ammo_magazine/pistol/nullglass = 2,
		/obj/item/device/flash/advanced,
		/obj/item/implanter/psi = 2,
		/obj/item/storage/backpack/satchel/leather/black,
		/obj/item/storage/photo_album,
		/obj/item/device/camera_film,
		/obj/item/device/camera,
		/obj/item/device/taperecorder,
		/obj/item/device/tape/random
	)

/obj/structure/closet/secure_closet/guncabinet/infarfleet
	name = "Armory Equipment"
	req_access = list(access_away_iccgn_captain)

/obj/structure/closet/secure_closet/guncabinet/farfleet/equipment/WillContain()
	return list(
		/obj/item/clothing/accessory/storage/holster/thigh = 4,
		/obj/item/gun/projectile/pistol/optimus = 4,
		/obj/item/ammo_magazine/pistol/double = 4
	)

/obj/structure/closet/secure_closet/guncabinet/farfleet/laser/WillContain()
	return list(
		/obj/item/gun/energy/laser/bonfire = 2,
		/obj/item/gun/energy/ionrifle/small/stupor = 2
	)

/obj/structure/closet/secure_closet/guncabinet/farfleet/grenader/WillContain()
	return list(
		/obj/item/gun/launcher/grenade = 1,
		/obj/item/storage/box/fragshells = 2
	)

/obj/structure/closet/secure_closet/guncabinet/farfleet/jaguar/WillContain()
	return list(
		/obj/item/gun/projectile/automatic/jaguar = 4,
		/obj/item/storage/box/ammo/jaguar = 4
	)

	////////
	//MISC//
	////////

/obj/machinery/door/airlock/terran
	door_color = COLOR_DARK_BLUE_GRAY

/obj/machinery/door/airlock/glass/terran
	door_color = COLOR_DARK_BLUE_GRAY
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/multi_tile/terran
	door_color = COLOR_DARK_BLUE_GRAY
	stripe_color = COLOR_NT_RED

/obj/machinery/door/airlock/multi_tile/glass/terran
	door_color = COLOR_DARK_BLUE_GRAY
	stripe_color = COLOR_NT_RED

/obj/machinery/vending/away_farfleet_uniform
	name = "pioneer corps uniform dispenser"
	desc = "A specialized vending machine with clothing inside. For childrens of Aramant only."
	icon = 'icons/obj/machines/vending.dmi'
	icon_state = "sec"
	icon_deny = "sec-deny"
	icon_vend = "sec-vend"
	req_access = list(access_away_iccgn)
	products = list(/obj/item/clothing/head/iccgn/beret = 5,
					/obj/item/clothing/head/iccgn/service = 5,
					/obj/item/clothing/under/iccgn/utility = 5,
					/obj/item/clothing/under/iccgn/service = 5,
					/obj/item/clothing/under/iccgn/pt = 5,
					/obj/item/clothing/suit/iccgn/service_officer = 5,
					/obj/item/clothing/suit/iccgn/service_enlisted = 5,
					/obj/item/clothing/suit/iccgn/utility = 5,
					/obj/item/clothing/gloves/thick/combat = 5,
					/obj/item/clothing/gloves/iccgn/duty = 5,
					/obj/item/clothing/shoes/iccgn/service = 5,
					/obj/item/clothing/shoes/iccgn/utility = 5,
					/obj/item/clothing/accessory/iccgn_patch/pioneer = 10
					)


/obj/item/taperoll/engineering/farfleet
	name = "engineering tape"
	desc = "A roll of engineering tape used to block off working areas from the public."
	tape_type = /obj/item/tape/engineering
	color = COLOR_ORANGE

/obj/item/tape/engineering/farfleet
	name = "engineering tape"
	desc = "A length of engineering tape. Better not cross it."
	req_access = list(list(access_away_iccgn))
	color = COLOR_ORANGE

/obj/item/taperoll/atmos/farfleet
	name = "atmospherics tape"
	desc = "A roll of atmospherics tape used to block off working areas from the public."
	tape_type = /obj/item/tape/atmos
	color = COLOR_BLUE_LIGHT

/obj/item/tape/atmos/farfleet
	name = "atmospherics tape"
	desc = "A length of atmospherics tape. Better not cross it."
	req_access = list(list(access_away_iccgn))
	color = COLOR_BLUE_LIGHT
	icon_base = "stripetape"
	detail_overlay = "stripes"
	detail_color = COLOR_YELLOW

/* Voidsuit Storage Unit
 * ====
 */

/obj/machinery/suit_storage_unit/pioneer
	name = "pioneer corps voidsuit storage unit"
	suit= /obj/item/clothing/suit/space/void/iccgn
	helmet = /obj/item/clothing/head/helmet/space/void/iccgn
	boots = /obj/item/clothing/shoes/magboots
	tank = /obj/item/tank/oxygen
	mask = /obj/item/clothing/mask/breath
	req_access = list(access_away_iccgn)
	islocked = 1

/obj/structure/sign/farfleetplaque
	name = "\improper Pioneer Corps Plaque"
	desc = "Пионерский Корпус, сформированный в 2306 году является авангардом Конфедерации. Пионерский корпус не входит в состав Флота ГКК, выполняет ряд миротворческих и гуманитарных функций. На этой табличке - первые страницы приказа о создании Пионерского Корпуса."
	icon = 'mods/_maps/farfleet/icons/iccg_flag.dmi'
	icon_state = "pioneer_plaque"

/obj/floor_decal/iccglogo
	icon = 'mods/_maps/farfleet/icons/GCC-floor.dmi'
	icon_state = "center"

/obj/floor_decal/iccglogo/center_left
	icon_state = "center_left"

/obj/floor_decal/iccglogo/center_right
	icon_state = "center_right"

/obj/floor_decal/iccglogo/top_center
	icon_state = "top_center"

/obj/floor_decal/iccglogo/top_left
	icon_state = "top_left"

/obj/floor_decal/iccglogo/top_right
	icon_state = "top_right"

/obj/floor_decal/iccglogo/bottom_center
	icon_state = "bottom_center"

/obj/floor_decal/iccglogo/bottom_left
	icon_state = "bottom_left"

/obj/floor_decal/iccglogo/bottom_right
	icon_state = "bottom_right"

/obj/floor_decal/iccglogo/corner
	icon_state = "gcc_corner"

/obj/structure/sign/iccg
	name = "\improper ICCG Seal"
	desc = "A sign which signifies who this vessel belongs to."
	icon = 'mods/_maps/farfleet/icons/iccg_flag.dmi'
	icon_state = "iccg_seal"

/obj/structure/sign/double/iccgflag
	name = "ICCG Flag"
	desc = "The flag of the Independent Colonial Confederation of Gilgamesh, a symbol of Motherland to many proud peoples."
	icon = 'mods/_maps/farfleet/icons/iccg_flag.dmi'

/obj/structure/sign/double/iccgflag/left
	icon_state = "GCCflag-left"

/obj/structure/sign/double/iccgflag/right
	icon_state = "GCCflag-right"

/obj/item/tableflag/gcc
	name = "confederate table flag"
	icon = 'maps/event/e14b_station/icons/gcc_tableflag.dmi'
	icon_state = "tableflag_gcc"
	desc = "A flag bearing the colours of the Gilgamesh Colonial Confederation. May the colonies prosper."
