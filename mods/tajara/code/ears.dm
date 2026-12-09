//Причёска и маркировки персонажа не меняются, под одеждой другим становится только спрайт

/mob/living/carbon/human/proc/are_ears_covered()
	if (wear_mask && HAS_FLAGS(wear_mask.flags_inv, BLOCKHAIR))
		return TRUE
	if (!head)
		return FALSE
	return HAS_FLAGS(head.flags_inv, BLOCKHAIR) || HAS_FLAGS(head.flags_inv, HIDEEARS | BLOCKHEADHAIR)

//HAIR
/datum/sprite_accessory/hair/proc/get_covered_style(mob/living/carbon/human/wearer)
	return GLOB.hair_styles_list["Short Hair"]

/datum/sprite_accessory/hair/taj/get_covered_style(mob/living/carbon/human/wearer)
	var/earless = text_ends_with(icon_state, "_noear")
	if (wearer.are_ears_covered())
		return earless ? src : GLOB.hair_styles_list["[name] (No ears)"]
	return earless ? null : GLOB.hair_styles_list["Tajaran Ears"]

//MARKINGS
/datum/sprite_accessory/marking/taj
	var/on_ears = FALSE
	var/covered_state //Если маркировка не только на ушах
	var/datum/sprite_accessory/marking/taj/covered_marking

/datum/sprite_accessory/marking/taj/proc/get_covered_marking()
	if (!covered_marking && covered_state)
		covered_marking = new type
		covered_marking.icon_state = covered_state
	return covered_marking

/obj/item/organ/external/head/proc/has_ear_markings()
	for (var/datum/sprite_accessory/marking/taj/marking in markings)
		if (marking.on_ears)
			return TRUE
	return FALSE

/obj/item/organ/external/head/get_icon_key()
	. = ..()
	if (owner?.are_ears_covered() && has_ear_markings())
		. += "ears_covered"

/obj/item/organ/external/head/on_update_icon()
	if (!owner?.are_ears_covered() || !has_ear_markings())
		return ..()
	var/list/all_markings = markings
	markings = list()
	for (var/datum/sprite_accessory/marking/marking as anything in all_markings)
		var/datum/sprite_accessory/marking/taj/ear_marking = marking
		var/datum/sprite_accessory/marking/shown = marking
		if (istype(ear_marking) && ear_marking.on_ears)
			shown = ear_marking.get_covered_marking()
		if (shown)
			markings[shown] = all_markings[marking]
	. = ..()
	markings = all_markings

/mob/living/carbon/human/update_hair(update_icons = 1)
	. = ..()
	var/obj/item/organ/external/head/head_organ = get_organ(BP_HEAD)
	if (istype(head_organ) && head_organ.has_ear_markings())
		update_body(update_icons)

//Опущенная маска снова открывает уши
/obj/item/clothing/mask/update_clothing_icon()
	. = ..()
	var/mob/living/carbon/human/wearer = loc
	if (istype(wearer) && wearer.wear_mask == src && wearer.species.get_bodytype(wearer) == SPECIES_TAJARA)
		wearer.update_hair()
