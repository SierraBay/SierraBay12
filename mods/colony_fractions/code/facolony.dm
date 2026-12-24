// Frontier Alliance: Blockade Runners Extension (Playable Colony)
// Author: GarryFlint
// Please keep this credit

/datum/map_template/ruin/exoplanet/facolony
	name = "FA Blockade Runners Outpost"
	id = "facolony"
	description = "FA Blockade Runners Outpost"
	mappaths = list('mods/colony_fractions/maps/facolony.dmm')
	spawn_cost = 3
	player_cost = 0
	template_flags = TEMPLATE_FLAG_CLEAR_CONTENTS | TEMPLATE_FLAG_NO_RUINS | TEMPLATE_FLAG_NO_RADS
	ruin_tags = RUIN_HUMAN|RUIN_HABITAT
	ban_ruins = list(
		/datum/map_template/ruin/exoplanet/playablecolony,
		/datum/map_template/ruin/exoplanet/playablecolony2
	)
	apc_test_exempt_areas = list(
		/area/map_template/facolony/mineralprocessing = NO_SCRUBBER|NO_VENT,
		/area/map_template/facolony/outsidewarehouse = NO_SCRUBBER|NO_VENT,
		/area/map_template/facolony/dockingarea = NO_SCRUBBER|NO_VENT|NO_APC
	)
	spawn_weight = 1
	skip_main_unit_tests = TRUE
	shuttles_to_initialise = list(/datum/shuttle/autodock/overmap/celestehauler)

/singleton/submap_archetype/facolony
	descriptor = "FA Blockade Runners Outpost"
	crew_jobs = list(
		/datum/job/submap/facolony/colonist,
		/datum/job/submap/facolony/colonist/scientist,
		/datum/job/submap/facolony/colonist/medic,
		/datum/job/submap/facolony/colonist/engineer,
		/datum/job/submap/facolony/colonist/leader
	)

var/global/const/access_facolony = "ACCESS_FACOLONY"

/datum/access/facolony
	id = access_facolony

/singleton/hierarchy/outfit/job/facolony
	name = OUTFIT_JOB_NAME("facolony")
	id_types = list(/obj/item/card/id/facolony)
	pda_type = null
	l_ear = /obj/item/device/radio/headset/map_preset/facolony

/datum/job/submap/facolony/colonist
	title = "Cargo Operator"
	supervisors = "Ship Captain"
	info = "You are a colonist living on the rim of explored space. Keep the outpost running and protect its interests."
	total_positions = 3
	outfit_type = /singleton/hierarchy/outfit/job/facolony
	is_semi_antagonist = TRUE
	max_skill = list(
		SKILL_COMBAT		= SKILL_EXPERIENCED,
		SKILL_WEAPONS		= SKILL_EXPERIENCED
	)

/datum/job/submap/facolony/colonist/leader
	title = "Ship Captain"
	supervisors = "Jared, Long-Range Handler"
	info = "Вы — Лидер одной из ячеек Блокадных Беглецов Альянса Фронтира. Развивайте торговый пункт, проводите сделки, обменивайтесь информацией и прокладывайте маршруты для тех, кто ищет свободу от империалистических цепей. Придерживайтесь легенды, не раскрывайте истинных мотивов кому попало, особенно оккупантам из ЦПСС. И вы же уже придумали, что будете делать с угнанным тягачом?"
	total_positions = 1
	outfit_type = /singleton/hierarchy/outfit/job/facolony
	is_semi_antagonist = TRUE
	min_skill = list(
		SKILL_COMBAT	= SKILL_BASIC,
		SKILL_WEAPONS	= SKILL_BASIC,
		SKILL_PILOT	= SKILL_BASIC,
		SKILL_PHYSICAL	= SKILL_BASIC
	)
	max_skill = list(
		SKILL_PILOT			= SKILL_MAX,
		SKILL_CONSTRUCTION	= SKILL_MAX,
		SKILL_ELECTRICAL	= SKILL_MAX,
		SKILL_ATMOS			= SKILL_MAX,
		SKILL_ENGINES		= SKILL_MAX,
		SKILL_CHEMISTRY		= SKILL_MAX,
		SKILL_SCIENCE		= SKILL_MAX,
		SKILL_DEVICES		= SKILL_MAX,
		SKILL_COMBAT		= SKILL_MAX,
		SKILL_FORENSICS		= SKILL_MAX,
		SKILL_WEAPONS		= SKILL_MAX
	)

/datum/job/submap/facolony/colonist/scientist
	title = "Systems Technician"
	supervisors = "Ship Captain"
	info = "Вы — Системный Техник в команде Блокадных Беглецов Альянса Фронтира. Поддерживайте и модифицируйте системы базы, развивайте торговый пункт, проводите сделки, обменивайтесь информацией и прокладывайте маршруты для тех, кто ищет свободу от империалистических цепей. Придерживайтесь легенды, не раскрывайте истинных мотивов кому попало, особенно оккупантам из ЦПСС. И вы же уже придумали, что будете делать с угнанным тягачом?"
	total_positions = 1
	outfit_type = /singleton/hierarchy/outfit/job/facolony
	is_semi_antagonist = TRUE
	min_skill = list(
		SKILL_DEVICES	= SKILL_TRAINED,
		SKILL_CONSTRUCTION	= SKILL_BASIC,
		SKILL_ELECTRICAL	= SKILL_BASIC
	)
	max_skill = list(
		SKILL_SCIENCE	= SKILL_EXPERIENCED,
		SKILL_DEVICES	= SKILL_EXPERIENCED
	)
	outfit_type = /singleton/hierarchy/outfit/job/facolony

/datum/job/submap/facolony/colonist/medic
	title = "Crew Medic"
	supervisors = "Ship Captain"
	info = "Вы — Врач в команде Блокадных Беглецов Альянса Фронтира. Вытаскивайте товарищей с того света, развивайте торговый пункт, проводите сделки, обменивайтесь информацией и прокладывайте маршруты для тех, кто ищет свободу от империалистических цепей. Придерживайтесь легенды, не раскрывайте истинных мотивов кому попало, особенно оккупантам из ЦПСС. И вы же уже придумали, что будете делать с угнанным тягачом?"
	total_positions = 1
	outfit_type = /singleton/hierarchy/outfit/job/facolony
	is_semi_antagonist = TRUE
	min_skill = list(
		SKILL_MEDICAL = SKILL_TRAINED,
		SKILL_CHEMISTRY = SKILL_BASIC,
		SKILL_ANATOMY = SKILL_EXPERIENCED
	)
	max_skill = list(
		SKILL_CHEMISTRY = SKILL_MAX,
		SKILL_MEDICAL	= SKILL_MAX,
		SKILL_ANATOMY = SKILL_MAX
	)
	outfit_type = /singleton/hierarchy/outfit/job/facolony

/datum/job/submap/facolony/colonist/engineer
	title = "Ship Mechanic"
	supervisors = "Ship Captain"
	info = "Вы — Инженер в команде Блокадных Беглецов Альянса Фронтира. Поддерживайте работоспособность систем питания и атмоса, развивайте торговый пункт, проводите сделки, обменивайтесь информацией и прокладывайте маршруты для тех, кто ищет свободу от империалистических цепей. Придерживайтесь легенды, не раскрывайте истинных мотивов кому попало, особенно оккупантам из ЦПСС. И вы же уже придумали, что будете делать с угнанным тягачом?"
	total_positions = 2
	outfit_type = /singleton/hierarchy/outfit/job/facolony
	is_semi_antagonist = TRUE
	min_skill = list(
		SKILL_COMPUTER		= SKILL_BASIC,
		SKILL_EVA			= SKILL_BASIC,
		SKILL_CONSTRUCTION	= SKILL_TRAINED,
		SKILL_ELECTRICAL	= SKILL_BASIC,
		SKILL_ATMOS			= SKILL_BASIC,
		SKILL_ENGINES		= SKILL_BASIC
	)
	max_skill = list(
		SKILL_CONSTRUCTION	= SKILL_MAX,
		SKILL_ELECTRICAL	= SKILL_MAX,
		SKILL_ATMOS			= SKILL_MAX,
		SKILL_ENGINES		= SKILL_MAX
		)
	outfit_type = /singleton/hierarchy/outfit/job/facolony

/obj/submap_landmark/spawnpoint/facolony/leader_spawn
	name = "Ship Captain"

/obj/submap_landmark/spawnpoint/facolony/colonist_spawn
	name = "Cargo Operator"

/obj/submap_landmark/spawnpoint/facolony/scientist_spawn
	name = "Systems Technician"

/obj/submap_landmark/spawnpoint/facolony/medic_spawn
	name = "Crew Medic"

/obj/submap_landmark/spawnpoint/facolony/engineer_spawn
	name = "Ship Mechanic"

/obj/submap_landmark/joinable_submap/facolony
	name = "FA Blockade Runners Outpost"
	archetype = /singleton/submap_archetype/facolony

/obj/item/card/id/facolony
	name = "Crew access card"
	desc = "Old worn-out access card."
	access = list(access_facolony)
	color = COLOR_OFF_WHITE
	detail_color = COLOR_GRAY15

/obj/paint/facolony/commandblue
	color = "#46698c"

/obj/structure/table/mag/facolony
	req_access = list(access_facolony)

/obj/structure/closet/facolony/wardrobe
	name = "wardrobe locker"
	closet_appearance = /singleton/closet_appearance/wardrobe/red

/obj/structure/closet/facolony/wardrobe/WillContain()
	return list(
		/obj/item/clothing/suit/armor/pcarrier/troops_colony/heavy = 4,
		/obj/item/clothing/head/helmet = 4,
		/obj/item/clothing/accessory/storage/holster/hip = 4,
		/obj/item/shield/riot/metal = 1
	)

/obj/item/clothing/under/fa/vacsuit/facolony/guardsman
	accessories = list(/obj/item/clothing/accessory/fa_badge/guardsman)

/obj/item/clothing/under/fa/vacsuit/facolony/warden
	accessories = list(/obj/item/clothing/accessory/fa_badge/warden)

/obj/item/clothing/under/fa/vacsuit/facolony/marshal
	accessories = list(/obj/item/clothing/accessory/fa_badge/marshal)

/obj/structure/closet/facolony/vacsuits
	name = "plain locker"
	closet_appearance = /singleton/closet_appearance/wardrobe/black

/obj/structure/closet/facolony/vacsuits/WillContain()
	return list(
		/obj/item/clothing/accessory/storage/webbing_large = 2,
		/obj/item/clothing/under/fa/vacsuit/facolony/warden = 1,
		/obj/item/clothing/mask/balaclava = 8,
		/obj/item/clothing/under/fa/vacsuit/facolony/guardsman = 8
	)

/obj/structure/closet/facolony/cabinet
	name = "plain cabinet"
	desc = "An old, plain cabinet."
	closet_appearance = /singleton/closet_appearance/cabinet

/obj/structure/closet/facolony/cabinet/WillContain()
	return list(
		/obj/item/clothing/glasses/sunglasses = 1,
		/obj/item/crowbar/prybar = 1,
		/obj/item/gun/energy/gun/small = 1,
		/obj/item/device/radio/headset/map_preset/facolony = 1,
		/obj/item/device/flashlight/upgraded = 1,
		/obj/item/storage/backpack = 1,
		/obj/random/cash = 1,
		/obj/item/clothing/under/captain_fly = 1,
		/obj/item/clothing/under/color/blackjumpshorts = 1,
		/obj/item/clothing/under/frontier = 1,
		/obj/item/clothing/under/hazard = 1,
		/obj/item/clothing/under/skirt = 1,
		/obj/item/clothing/under/suit_jacket/female = 1,
		/obj/item/clothing/under/suit_jacket/navy = 1,
		/obj/item/clothing/under/syndicate = 1,
		/obj/item/clothing/under/sterile = 1,
		/obj/item/clothing/under/det/grey = 1,
		/obj/item/clothing/under/casual_pants/baggy = 1,
		/obj/item/clothing/under/casual_pants/camo = 1,
		/obj/item/clothing/under/casual_pants/track = 1,
		/obj/item/clothing/under/casual_pants/youngfolksjeans = 1,
		/obj/item/clothing/suit/storage/hooded/wintercoat/miner = 1,
		/obj/item/clothing/suit/storage/hooded/wintercoat = 1,
		/obj/item/clothing/suit/storage/toggle/bomber = 1,
		/obj/item/clothing/suit/storage/toggle/brown_jacket = 1,
		/obj/item/clothing/suit/storage/toggle/hoodie/nt = 1,
		/obj/item/clothing/suit/storage/toggle/hoodie/smw = 1,
		/obj/item/clothing/suit/storage/toggle/track/gcc = 1,
	)

/obj/structure/sign/double/faflag/left
	name = "Frontier Alliance flag"
	icon = 'mods/colony_fractions/icons/colony.dmi'
	icon_state = "faflag_l"

/obj/structure/sign/double/faflag/right
	name = "Frontier Alliance flag"
	icon = 'mods/colony_fractions/icons/colony.dmi'
	icon_state = "faflag_r"

/obj/structure/sign/double/falogo/ // cannot be seen through meson
	name = "Frontier Alliance logo"
	icon = 'mods/colony_fractions/icons/colony.dmi'
	icon_state = "falogo"

/obj/floor_decal/falogo
	icon = 'mods/colony_fractions/icons/colony.dmi'
	icon_state = "falogo"

/obj/machinery/power/apc/facolony
	req_access = list(access_facolony)

/obj/machinery/power/apc/facolony/high
	cell_type = /obj/item/cell/high

/obj/machinery/power/apc/facolony/critical
	is_critical = 1

/obj/machinery/power/apc/facolony/critical/high
	is_critical = 1
	cell_type = /obj/item/cell/high

/obj/machinery/alarm/facolony
	req_access = list(access_facolony)

/obj/machinery/power/smes/buildable/preset/facolony/shuttle_engine
	name = "Shuttle Engine SMES"
	uncreated_component_parts = list(
		/obj/item/stock_parts/smes_coil = 1
	)
	_input_maxed = TRUE
	_output_maxed = TRUE
	_input_on = TRUE
	_output_on = TRUE
	_fully_charged = TRUE

/obj/machinery/telecomms/hub/map_preset/facolony
	preset_name = "Internal"

/obj/machinery/telecomms/receiver/map_preset/facolony
	preset_name = "Internal"

/obj/machinery/telecomms/bus/map_preset/facolony
	preset_name = "Internal"

/obj/machinery/telecomms/processor/map_preset/facolony
	preset_name = "Internal"

/obj/machinery/telecomms/server/map_preset/facolony
	preset_name = "Internal"
	preset_color = COLOR_SKY_BLUE

/obj/machinery/telecomms/broadcaster/map_preset/facolony
	preset_name = "Internal"

/obj/item/device/radio/map_preset/facolony
	preset_name = "Internal"

/obj/item/device/radio/intercom/map_preset/facolony
	preset_name = "Internal"

/obj/item/device/encryptionkey/map_preset/facolony
	preset_name = "Internal"

/obj/item/device/radio/headset/map_preset/facolony
	preset_name = "Internal"
	encryption_key = /obj/item/device/encryptionkey/map_preset/facolony

/obj/machinery/door/airlock/facolony/command
	name = "Bridge"
	door_color = COLOR_COMMAND_BLUE
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/facolony/mining
	name = "Airlock"
	door_color = COLOR_PALE_ORANGE
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/multi_tile/facolony/command
	name = "Bridge"
	door_color = COLOR_COMMAND_BLUE
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/multi_tile/facolony/mining
	name = "Airlock"
	door_color = COLOR_PALE_ORANGE
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/multi_tile/facolony/general
	name = "Airlock"
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/multi_tile/facolony/glass
	name = "Glass Airlock"
	damage_hitsound = 'sound/effects/Glasshit.ogg'
	glass = TRUE
	opacity = 0
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/facolony/general
	name = "Airlock"
	stripe_color = COLOR_GUNMETAL

/obj/machinery/door/airlock/glass/facolony/jail
	name = "Temporary Detention"
	stripe_color = COLOR_NT_RED

/obj/item/paper/facolony/faxmessage
	name = "FAFB 'Kelpi' - Message"
	language = "Spacer"
	info = {"
	<tt><font face='Verdana' color='black'><center><img src='falogo.png'><br><b><large>Сообщение от<br>Передовой Базы 'Кельпи'<br>Объединённой Флотилии</large></b></center><hr><font size='1'><b>Форма:</b> СС-UFCO-COMFA<br><b>Объект:</b> <u>ПБ 'Кельпи'</u><br><b>Отправитель:</b> <u>Агент Дальней Связи Смотритель 'Джаред'</u><br><b>Подпись:</b> <u><i>J-R-D</i></u><br><b>Время:</b> <u>\[time\]</u><br><b>Дата:</b> <u>\[date\]</u></font><hr><font size='1'><b>Объект-получатель:</b> <u>IPV 'Celeste Hauler'</u><br><b>Адресат:</b> <u>B.R. \[date\]</u></font><hr><center><b>Сообщение</b></center>Приветствуем вас, Блокадники!<br>Мы рады наблюдать, что операция по изъятию активов завершилась успешно.<br><br>Судя по вашим отчётам, у тягача был внушительный запас ресурсов, включая добытое вами дополнительно, — поэтому развёрнутый торговый пункт держится стабильно. У вас остаётся несколько незаконченных секций базы — нам не терпится узнать, под что вы их оборудуете.<br><br>Однако, как бы хорошо вам сейчас ни жилось, помните, ради чего вы пошли на этот угон.<br>Блокада, поддерживаемая оккупантами из ЦПСС, всё ещё действует, а значит, на ваших плечах лежит задача добывать ресурсы максимально широкого спектра: от материалов и медикаментов — до вооружения и сложных технологий. Место, где вы сейчас находитесь, — важный узел будущей торговли между империалистическими государствами: в частности, оно расположено у границ Скрелльской Империи.<br><br>Корабли Ассамблеи, Конфедерации, Позитронного союза, а также суда частных лиц и компаний будут проходить через вас. Ваша задача — извлечь максимум прибыли: торгуйте найденными предметами, обменивайтесь информацией и прокладывайте маршруты тем, кто ищет свободу от цепей империалистов.<br><br>Важно помнить об осторожности. Не доверяйте каждому встречному — ориентируйтесь на систему медалей и проверенные каналы. Если солдаты ЦПСС установят вашу связь с Альянсом Фронтира, всё закончится мгновенно. Не допускайте их граждан вглубь территории и тем более не раскрывайте секретные помещения. Держитесь легенды независимых предпринимателей и колонистов.<br><br>ГКК не наш прямой противник, но и не союзник; не стоит верить им лишь потому, что они по другую сторону баррикад от Ассамблеи. Если ЦПСС перейдёт к открытому давлению, солдаты ГКК, скорее всего, попытаются усыпить вашу бдительность сладкими речами. Не поддавайтесь и не раскрывайте ничего сверх легенды.<br><br>Блокада никуда не делась. Её прорыв — на плечах Блокадных Беглецов. Сделайте всё, чтобы наш дом не знал голода.<br><br><center><b>Конец сообщения</b></center><hr><center><b>МП</b></center><hr><font size='1'><i>*Данная форма документа обязательно должна подтверждаться подписью или печатью ответственного лица. В случае наличия опечаток и отсутствия подписей или печатей документ считается недействительным;<br>*Получатель(и) данной трансляции сообщения подтверждает(ют), что он(она/они) несут ответственность за любой ущерб, который может возникнуть в результате игнорирования приведённых здесь директив или рекомендаций;<br>*Все отчёты должны храниться конфиденциально их предполагаемым получателем и любой соответствующей стороной. Несанкционированное распространение данного сообщения может привести к дисциплинарным взысканиям.</i></font></font></tt>
	"}

/obj/item/paper/facolony/faxmessage/New()
	info = replacetext(info, "Celeste Hauler", facolony_ship_name())
	..()

//////////////
/// AREAS ///
/////////////

/area/map_template/facolony
	area_flags = AREA_FLAG_RAD_SHIELDED | AREA_FLAG_ION_SHIELDED
	req_access = list(access_facolony)

/area/map_template/facolony/New()
	if(findtext(name, "Celeste Hauler"))
		name = replacetext(name, "Celeste Hauler", facolony_ship_name())
		GLOB.using_map.area_purity_test_exempt_areas += type
	..()

/area/map_template/facolony/dockingarea
	name = "\improper Docking Area"
	icon_state = "shuttle2"
	area_flags = AREA_FLAG_EXTERNAL

/area/map_template/facolony/command
	name = "\improper IPV Celeste Hauler - Bridge"
	icon_state = "A"

/area/map_template/facolony/armory
	name = "\improper IPV Celeste Hauler - Armory"
	icon_state = "A"

/area/map_template/facolony/engineering
	name = "\improper IPV Celeste Hauler - Engineering"
	icon_state = "processing"

/area/map_template/facolony/atmospherics
	name = "\improper IPV Celeste Hauler - Atmospherics"
	icon_state = "shipping"

/area/map_template/facolony/cargo
	name = "\improper IPV Celeste Hauler - Mid Cargo"
	icon_state = "A"

/area/map_template/facolony/cargo2
	name = "\improper IPV Celeste Hauler - Aft Cargo"
	icon_state = "A"

/area/map_template/facolony/cargohatch
	name = "\improper IPV Celeste Hauler - Cargo Hatch"
	icon_state = "B"

/area/map_template/facolony/medbay
	name = "\improper IPV Celeste Hauler - Infirmary"
	icon_state = "A"

/area/map_template/facolony/surgery
	name = "\improper IPV Celeste Hauler - Operating Theatre"
	icon_state = "A"

/area/map_template/facolony/messhall
	name = "\improper IPV Celeste Hauler - Mess Hall"
	icon_state = "B"

/area/map_template/facolony/airlock
	name = "\improper Unknown Base - Primary External Airlock"
	icon_state = "A"

/area/map_template/facolony/bathroom
	name = "\improper Unknown Base - Lavatory"
	icon_state = "A"

/area/map_template/facolony/dorms
	name = "\improper Unknown Base - Dormitories"
	icon_state = "A"

/area/map_template/facolony/room_one
	name = "\improper Unknown Base - Room One"
	icon_state = "A"

/area/map_template/facolony/room_two
	name = "\improper Unknown Base - Room Two"
	icon_state = "A"

/area/map_template/facolony/room_three
	name = "\improper Unknown Base - Room Three"
	icon_state = "A"

/area/map_template/facolony/room_four
	name = "\improper Unknown Base - Room Four"
	icon_state = "A"

/area/map_template/facolony/detention
	name = "\improper Unknown Base - Temporary Detention"
	icon_state = "A"

/area/map_template/facolony/mineralprocessing
	name = "\improper Unknown Base - Outdoor Solar Massive"
	icon_state = "A"

/area/map_template/facolony/science
	name = "\improper Unknown Base - R&D"
	icon_state = "A"

/area/map_template/facolony/atmospherics2
	name = "\improper Unknown Base - Atmospherics"
	icon_state = "shipping"

/area/map_template/facolony/storage
	name = "\improper Unknown Base - Storage"
	icon_state = "shipping"

/area/map_template/facolony/unspecified
	name = "\improper Unknown"
	icon_state = "A"

/area/map_template/facolony/tcomms
	name = "\improper Unknown Base - Telecommunications"
	icon_state = "B2"

/area/map_template/facolony/outsidewarehouse
	name = "\improper Unknown Base - Warehouse-Airlock"
	icon_state = "shipping"

/area/map_template/facolony/warehouse
	name = "\improper Unknown Base - Warehouse"
	icon_state = "shipping"

/area/map_template/facolony/secondarywarehouse
	name = "\improper Unknown Base - Secondary Warehouse"
	icon_state = "shipping"

////////////////
/// SHUTTLE ///
///////////////

/datum/shuttle/autodock/overmap/celestehauler
	name = "IPV Celeste Hauler"
	current_location = "nav_celestehauler_start"
	dock_target = "facolony"
	landmark_transition = "nav_transit_celestehauler"
	logging_home_tag = "nav_celestehauler_start"
	defer_initialisation = TRUE
	logging_access = access_facolony
	range = 1
	fuel_consumption = 10
	warmup_time = 10
	move_time = 110
	ceiling_type = /turf/simulated/floor/shuttle_ceiling
	flags = SHUTTLE_FLAGS_PROCESS
	shuttle_area = list(
	/area/map_template/facolony/command,
	/area/map_template/facolony/armory,
	/area/map_template/facolony/engineering,
	/area/map_template/facolony/atmospherics,
	/area/map_template/facolony/cargo,
	/area/map_template/facolony/cargo2,
	/area/map_template/facolony/cargohatch,
	/area/map_template/facolony/medbay,
	/area/map_template/facolony/surgery,
	/area/map_template/facolony/messhall
	)

/obj/machinery/computer/shuttle_control/explore/celestehauler
	name = "Celeste Hauler control console"
	shuttle_tag = "IPV Celeste Hauler"

/obj/machinery/computer/shuttle_control/explore/celestehauler/Initialize()
	name = "[facolony_ship_name()] control console"
	return ..()

/obj/machinery/atm/celestehauler/New()
	..()
	machine_id = replacetext(machine_id, station_name(), "IPV [facolony_ship_name()]")

/obj/overmap/visitable/ship/landable/celestehauler
	name = "IPV Celeste Hauler"
	desc = "An old heavy-lift cargo shuttle"
	shuttle = "IPV Celeste Hauler"
	fore_dir = NORTH
	vessel_size = SHIP_SIZE_SMALL
	vessel_mass = 10000

GLOBAL_VAR(facolony_ship_name)

/proc/facolony_ship_name()
	if(!GLOB.facolony_ship_name)
		GLOB.facolony_ship_name = pick("Resolute", "Erebus", "Celeste Hauler", "Kobenhavn", "Zebrina Hauler", "Jian Seng")
	return GLOB.facolony_ship_name

/obj/overmap/visitable/ship/landable/celestehauler/Initialize()
	name = "IPV [facolony_ship_name()]"
	return ..()

/obj/shuttle_landmark/facolony/celestehauler/start
	name = "C-type Cargo Hatch Connector"
	landmark_tag = "nav_celestehauler_start"
	base_turf = /turf/simulated/floor/exoplanet/barren
	base_area = /area/map_template/facolony/dockingarea

/obj/shuttle_landmark/facolony/celestehauler/start/Initialize()
	. = ..()
	var/obj/overmap/visitable/sector = map_sectors["[z]"]
	if(sector)
		sector.add_landmark(src, "IPV Celeste Hauler")

/obj/shuttle_landmark/facolony/transit/celestehauler
	name = "In transit"
	landmark_tag = "nav_transit_celestehauler"

/obj/shuttle_landmark/facolony/celestehauler/sierra
	name = "Dock STAR-3"
	landmark_tag = "nav_celestehauler_sierra"
	docking_controller = "admin_shuttle_dock"

/obj/shuttle_landmark/facolony/celestehauler/sierracargo
	name = "C-type Cargo Hatch Connector"
	landmark_tag = "nav_celestehauler_sierracargo"

// Bearcat (mods/_maps/bearcat_revived/code/bearcat.dm) - bearcat_rev-1.dmm, bearcat_repaired-1.dmm
/obj/shuttle_landmark/facolony/celestehauler/bearcat
	name = "Dock"
	landmark_tag = "nav_celestehauler_bearcat"
	docking_controller = "cargo"

// Farfleet (mods/_maps/farfleet/code/farfleet.dm) - farfleet-1.dmm
/obj/shuttle_landmark/facolony/celestehauler/farfleet
	name = "Dock"
	landmark_tag = "nav_celestehauler_farfleet"
	docking_controller = "recon_dock_airlock"

// Sentinel (mods/_maps/sentinel/code/sentinel.dm) - sentinel-1.dmm
/obj/shuttle_landmark/facolony/celestehauler/sentinel
	name = "Dock"
	landmark_tag = "nav_celestehauler_sentinel"
	docking_controller = "patrol_dock_airlock"
