
/* CARDS
 * ========
 */

/obj/item/card/id/farfleet/droptroops
	desc = "An identification card issued to ICCG crewmembers aboard the Farfleet Recon Craft."
	icon_state = "base"
	access = list(access_away_iccgn, access_away_iccgn_droptroops)

/obj/item/card/id/farfleet/droptroops/sergeant
	desc = "An identification card issued to ICCG crewmembers aboard the Farfleet Recon Craft."
	icon_state = "base"
	access = list(access_away_iccgn, access_away_iccgn_droptroops, access_away_iccgn_sergeant)

/obj/item/card/id/farfleet/fleet
	desc = "An identification card issued to ICCG crewmembers aboard the Farfleet Recon Craft."
	icon_state = "base"
	access = list(access_away_iccgn)

/obj/item/card/id/farfleet/fleet/captain
	desc = "An identification card issued to ICCG crewmembers aboard the Farfleet Recon Craft."
	icon_state = "base"
	access = list(access_away_iccgn, access_away_iccgn_captain)

/* CLOTHING
 * ========
 */


/obj/item/clothing/under/iccgn/service_command
	accessories = list(
		/obj/item/clothing/accessory/iccgn_patch/pioneer
	)

/obj/item/clothing/under/iccgn/utility
	accessories = list(
		/obj/item/clothing/accessory/iccgn_patch/pioneer
	)

/obj/item/clothing/under/iccgn/pt
	accessories = list(
		/obj/item/clothing/accessory/iccgn_patch/pioneer
	)

/obj/item/storage/belt/holster/security/tactical/farfleet/New()
	..()
	new /obj/item/gun/projectile/pistol/optimus(src)
	new /obj/item/ammo_magazine/pistol/double(src)
	new /obj/item/ammo_magazine/pistol/double(src)

/obj/item/storage/belt/holster/security/farfleet/iccgn_pawn/New()
	..()
	new /obj/item/gun/projectile/pistol/bobcat(src)
	new /obj/item/ammo_magazine/pistol(src)
	new /obj/item/ammo_magazine/pistol(src)

/* MISC
 * ========
 */

/obj/item/paper/farfleet/shield
	name = "About Shield Generator"
	language = "Pan-Slavic"
	info = {"<h3>По поводу генератора щита</h3><ol><li>Выставь радиус щита на 36 единиц</li><li>Выставь подачу энергии на 1500 киловатт</li><li>Включи генератор щита, он будет накапливать заряд</li><li>Откалибруй тип поля</li><li>Когда поступит приказ о включении - нажмешь кнопку активации щита</li></ol>"}

/obj/item/paper/farfleet/reactor
	name = "About Reactor"
	language = "Pan-Slavic"
	// Каждый перенос строки в info превращается в <BR>, поэтому весь текст в одну строку
	info = {"<h3>По поводу нашего реактора</h3><ol><li>Продуй камеру реактора до вакуума</li><li>Включи газовую помпу на 10 kPa</li><li>Переключи газовый миксер на 100% входа со стороны любого из портов</li><li>Подключи канистру с водородом к порту</li><li>Возьми из ящика дейтерий и пропусти через компрессор, чтобы получить 4 дейтериевых стержня</li><li>Вставь в каждый из топливных инжекторов по дейтериевому стержню</li><li>В консоли управления инжекторами выставь у всех по 4% и включи</li><li>Включи тритиевый генератор M.R.S.P.A.C.M.A.N. на втором или третьем уровне мощности</li><li>В консоли управления ядром выставь силу поля на 50 тесла</li><li>В консоли управления гиротроном выставь задержку между выстрелами на 2 секунды, а мощность на 50 единиц</li><li>Дай реактору время нагреться до 5-6 тысяч кельвинов</li><li>Выключи гиротрон, а затем и тритиевый генератор</li></ol><p><b>Если реактор начинает тухнуть - проверь, поступает ли газ</b></p>"}

/obj/item/paper/farfleet/engine
	name = "About Warming Engine"
	language = "Pan-Slavic"
	info = {"<h3>По поводу прогрева движков</h3><p>Есть 2 варианта использования наших движков: просто включить подачу топлива на 15000 kPa и иметь большой расход, либо использовать более эффективную схему нагрева топлива.</p><p>Как прогреть:</p><ol><li>Продуй камеру сгорания до вакуума</li><li>Включи подачу топлива на двигатель на 2000 kPa и дождись, когда контур заполнится</li><li>Пополни канистры с кислородом и водородом</li><li>Подключи их к портам смесителя в соотношении 60% кислорода к 40% водорода</li><li>Включи через консоль впрыскивание на максимум</li><li>Включи подачу горючей смеси на помпе на 120 kPa. Камера должна полыхнуть</li></ol><p>Закрой защитную створку. Следи за давлением в контуре. Предельный показатель - 35000 kPa. При этом значении включится автоматический сброс излишков топлива в космос.<br>Лучше не допускать такой работы вхолостую и использовать накопленное давление для быстрого старта.</p><p><b>Давление растет слишком быстро?</b> Тогда сброс может не помочь.<br>В такой ситуации есть несколько вариантов: экстренно продуть камеру сгорания, много газовать или открыть вентиль подачи топлива в зону ангара, что распределит огромное давление на больший участок трубы.</p>"}

/obj/item/paper/farfleet/money
	name = "About money"
	language = "Pan-Slavic"
	info = {"<h3>По поводу финансов</h3><p>Вам выдали целых десять тысяч талеров на поддержание целостности судна. Проще говоря, на случай оплаты внештатного ремонта или каких-либо компенсаций.</p><p>Данные средства являются собственностью Конфедерации и не могут быть назначены в качестве жалованья экипажу. Трата оных остается в компетенции капитана или его заместителя.</p><p><i>Курников Д.Ю.</i></p>"}

/obj/item/paper/farfleet/shuttle
	name = "About Shuttle Baydarka"
	language = "Pan-Slavic"
	info = {"<h3>По поводу шаттла Байдарка</h3><p>Поступил приказ заправить шаттл, а ты опять тупишь?<br>В общем...</p><ol><li>Сходи в атмосферный отсек палубой ниже и включи подачу углекислого газа в ангар</li><li>Вытащи с шаттла канистры для углекислого газа и водорода</li><li>Слева от шаттла есть заправочная станция: подключи канистры и включи помпы на максимум</li><li>Отнеси канистры обратно на шаттл</li><li>Подключи канистры с углекислым газом и включи помпы на максимум. Нужно, чтобы в топливном контуре было 15000 kPa, иначе тяга будет низкой</li><li>Ломом открой топливные технические лючки с баллонами водорода. Пополни их в канистре и вставь обратно</li></ol><p>Готово</p>"}

//Ammo Box

/obj/item/storage/box/ammo/jaguar
	name = "box of Jaguar Stik"
	desc = "It has a picture of a gun and several warning symbols on the front."
	startswith = list(/obj/item/ammo_magazine/machine_pistol = 7)

/obj/item/storage/box/ammo/heavy
	name = "box of LA-700 Magazine"
	desc = "It has a picture of a gun and several warning symbols on the front."
	startswith = list(/obj/item/ammo_magazine/rifle = 7)
