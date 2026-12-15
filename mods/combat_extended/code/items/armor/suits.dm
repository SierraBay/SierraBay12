/*
	COMBAT_EXTENDED. Броня на тело: типы из `code/modules/clothing/suits/armor.dm`.
	Как устроена папка `code/items/`: README, раздел "Числа предметов".
*/

/obj/item/clothing/suit/armor/makeshift
	// Сталь: "A pair of sheets held together by rods and wires", крафтится из стальных листов.
	ce_armor_material = /singleton/ce_armor_material/steel
	// Голые листы без подбоя: сдавшая сталь колется в носителя.
	ce_armor_shards = TRUE

/obj/item/clothing/suit/storage/vest/tactical
	ce_armor_material = /singleton/ce_armor_material/ceramic

/obj/item/clothing/suit/armor/laserproof
	// Абляционный жилет: покрытие выгорает вместо брони и отражает лучи, пока цело.
	ce_armor_material = /singleton/ce_armor_material/ablative

/obj/item/clothing/suit/space/vox/raider
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/space/syndicate
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/space/vox/pressure
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/space/vox/carapace
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/space/cult
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/cultrobes/magusred
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/space/changeling/armored
	armor_type = /datum/extension/armor/hard_kinetic

/obj/item/clothing/suit/champarmor
	armor_type = /datum/extension/armor/hard_kinetic
