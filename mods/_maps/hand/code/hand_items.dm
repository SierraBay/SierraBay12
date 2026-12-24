/* CARDS
 * ========
 */

/obj/item/card/id/hand
	desc = "An identification card issued to corporate laborers across countless frontier facilities and vessels."
	detail_color = COLOR_BROWN
	access = list(access_away_hand)

/obj/item/card/id/hand/captain
	desc = "An identification card issued to corporate pilot crew."
	icon_state = "base"
	color = COLOR_GRAY40
	extra_details = list("goldstripe")
	detail_color = COLOR_COMMAND_BLUE
	access = list(access_away_hand, access_away_hand_captain)

/obj/item/card/id/hand/captain/ftu
	desc = "An identification card issued to Free Trade Union personnel."
	color = COLOR_OFF_WHITE
	detail_color = COLOR_BEIGE

/obj/item/card/id/hand/captain/fifth_fleet
	desc = "An identification card issued to SCGN Flight Crew. This one was issued to personnel of Fifth Fleet's Battlegroup 'Alpha'."
	icon_state = "base"
	extra_details = null
	color = COLOR_GRAY40
	detail_color = "#447ab1"
	access = list(access_away_hand, access_away_hand_captain)

/obj/item/card/id/hand/medic
	desc = "An identification card issued to corporate medical personnel across countless frontier facilities and vessels."
	icon_state = "base"
	detail_color = COLOR_PALE_BLUE_GRAY
	access = list(access_away_hand, access_away_hand_med, access_away_hand_captain)

/obj/item/card/id/hand/medic/fifth_fleet
	desc = "An identification card issued to corporate medical personnel across countless frontier facilities and vessels."
	icon_state = "base"
	detail_color = COLOR_PALE_BLUE_GRAY
	access = list(access_away_hand, access_away_hand_med, access_away_hand_captain)

/* CLOTHING
 * ========
 */

/obj/item/clothing/under/fa/vacsuit/hand/guardsman
	accessories = list(/obj/item/clothing/accessory/fa_badge/guardsman)

/obj/item/clothing/under/solgov/utility/fleet/command/pilot/fifth_fleet
	accessories = list(
		/obj/item/clothing/accessory/solgov/specialty/pilot,
		/obj/item/clothing/accessory/solgov/rank/fleet/officer/o3,
		/obj/item/clothing/accessory/solgov/fleet_patch/fifth
	)

/obj/item/clothing/under/solgov/utility/fleet/medical/hand
	accessories = list(
		/obj/item/clothing/accessory/solgov/department/medical/fleet,
		/obj/item/clothing/accessory/solgov/rank/fleet/officer,
		/obj/item/clothing/accessory/solgov/fleet_patch/fifth
	)

/obj/item/clothing/suit/bio_suit/anomaly/lethal
	name = "cheap anomaly suit"
	desc = "A cheap suit that should protect against exotic alien energies and biological contamination."
	icon = 'mods/_maps/hand/icons/obj/obj_hand.dmi'
	item_icons = list(slot_wear_suit_str = 'mods/_maps/hand/icons/mob/onmob_hand.dmi')
	icon_state = "lethal_suit"

/obj/item/clothing/head/bio_hood/anomaly/lethal
	name = "cheap anomaly mask"
	desc = "A hood that should protect the head and face from exotic alien energies and biological contamination."
	icon = 'mods/_maps/hand/icons/obj/obj_hand.dmi'
	item_icons = list(slot_head_str = 'mods/_maps/hand/icons/mob/onmob_hand.dmi')
	icon_state = "lethal_helm"

// Chems

/obj/item/reagent_containers/glass/beaker/vial/hand
	name = "Impedrezene vial"
	desc = "Inscription on the label: Property of the Cuchulainn Foundation. For authorized medical use only."

/obj/item/reagent_containers/glass/beaker/vial/hand/New()
	..()
	reagents.add_reagent(/datum/reagent/impedrezene, 15)
	update_icon()

/obj/item/storage/lockbox/vials/hand
	desc = "The container has a laser engraving in the shape of a radiotelescope."
	req_access = list(access_away_hand_med)
	startswith = list(/obj/item/reagent_containers/glass/beaker/vial/hand = 6)

// Fluff

/obj/item/paper/hand/combustion
	name = "scrawled note"
	icon_state = "paper_words"
	language = LANGUAGE_SPACER
	// Каждый перенос строки в info превращается в <BR>, поэтому весь текст в одну строку
	info = {"<p>Начальник сказал написать тебе это:</p><p>1. Полностью продуй камеру сгорания, чтобы там был вакуум<br>2. Включи подачу топлива на двигатель на 2000 kPa, дождись, когда контур заполнится<br>3. Заполни канистру кислорода в 1,5 раза или больше<br>4. Подключи канистры кислорода и водорода к портам смесителя в соотношении 60 к 40 соответственно<br>5. Включи через консоль впрыскивание на максимум<br>6. Включи подачу горючей смеси на помпе на 120 kPa. Камера должна вспыхнуть</p><p>Не забудь закрыть защитную створку. Следи за давлением в контуре. Предельный показатель - 35000 kPa. При этом значении включится автоматический сброс излишков.<br>Лучше не допускать такой работы вхолостую и наконец уже использовать двигатели.</p><p>Давление растет слишком быстро? Тогда тебя может не спасти сброс.<br>В такой ситуации есть несколько вариантов: открыть вентиляцию камеры сгорания, очень быстро газовать, открыть вентиль подачи топлива в зону шаттлов, что распределит огромное давление на больший участок трубы.</p><p><i>F</i></p>"}
