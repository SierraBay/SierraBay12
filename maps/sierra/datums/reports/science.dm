/datum/computer_file/report/recipient/sci/generate_fields()
	..()
	set_access(access_research)

/datum/computer_file/report/recipient/sci/anomaly
	form_name = "NT-SCI-05"
	title = "Изучение Аномалий"
	available_on_ntnet = 1

/datum/computer_file/report/recipient/sci/anomaly/generate_fields()
	..()
	add_field(/datum/report_field/text_label/header, "ИКН Сьерра - Научный департамент")
	add_field(/datum/report_field/simple_text, "Кодовое название AO", required = 1)
	add_field(/datum/report_field/people/from_manifest, "Отчет заполнял", required = 1)
	add_field(/datum/report_field/pencode_text, "Процедуры сдерживания", required = 1)
	add_field(/datum/report_field/pencode_text, "Общее описание", required = 1)
	add_field(/datum/report_field/simple_text, "Примерный возраст AO", required = 1)
	add_field(/datum/report_field/simple_text, "Уровень угрозы AO", required = 1)

/datum/computer_file/report/recipient/sci/volunteer
	form_name = "DS-NTCO-VP"
	title = "Договор добровольного участия в исследовании"
	available_on_ntnet = 1

/datum/computer_file/report/recipient/sci/volunteer/generate_fields()
	..()
	var/list/sci_fields = list()
	add_field(/datum/report_field/text_label/header, "ИКН Сьерра - Научный департамент")
	add_field(/datum/report_field/time, "Время")
	add_field(/datum/report_field/date, "Дата")
	add_field(/datum/report_field/simple_text, "Область исследования", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/header, "Волонтёрская сторона")
	add_field(/datum/report_field/people/from_manifest, "Имя, фамилия и должность", required = 1)
	add_field(/datum/report_field/signature, "Подпись", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/header, "Ответственная сторона")
	sci_fields += add_field(/datum/report_field/people/from_manifest, "Имя, фамилия и должность", required = 1)
	sci_fields += add_field(/datum/report_field/signature, "Подпись", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "Документ должен подтверждаться печатью ответственной стороны. В случае наличия опечаток, отсутствия подписей или печатей, договор будет являться недействительным.")
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "К данному договору должна прилагаться фотография добровольца.")
	for(var/datum/report_field/field in sci_fields)
		field.set_access(access_edit = access_research)

/datum/computer_file/report/recipient/sci/volunteer_denied
	form_name = "DS-NTCO-VP-T"
	title = "Документ о расторжении договора добровольного участия в исследовании"
	available_on_ntnet = 1

/datum/computer_file/report/recipient/sci/volunteer_denied/generate_fields()
	..()
	add_field(/datum/report_field/text_label/header, "ИКН Сьерра - Научный департамент")
	add_field(/datum/report_field/time, "Время")
	add_field(/datum/report_field/date, "Дата")
	add_field(/datum/report_field/people/from_manifest, "Имя добровольца", required = 1)
	add_field(/datum/report_field/pencode_text, "Причина прекращения", required = 1)
	add_field(/datum/report_field/signature, "Подпись", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "В случае наличия опечаток, отсутствия подписей или печатей, документ будет являться недействительным.")

/datum/computer_file/report/recipient/sci/informed_consent
	form_name = "DS-NTCO-IC"
	title = "Информированное согласие на участие в исследовании"
	available_on_ntnet = 1

/datum/computer_file/report/recipient/sci/informed_consent/generate_fields()
	..()
	var/list/sci_fields = list()
	add_field(/datum/report_field/text_label/header, "ИКН Сьерра - Научный департамент")
	add_field(/datum/report_field/time, "Время")
	add_field(/datum/report_field/date, "Дата")
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/header, "Сторона исследователя")
	add_field(/datum/report_field/text_label/instruction, "Информация о теме исследования, виде интервенций/взаимодействия, уровне возможного риска и методах его минимизации с подписями исследователей должна быть заполнена и предоставлена члену Институциональной Наблюдательной Комиссии по первому запросу и до набора добровольца на исследование.")
	sci_fields += add_field(/datum/report_field/simple_text, "Тема исследования", required = 1)
	sci_fields += add_field(/datum/report_field/pencode_text, "Вид интервенции/взаимодействия", required = 1)
	sci_fields += add_field(/datum/report_field/pencode_text, "Уровень возможного риска и методы его минимизации", required = 1)
	sci_fields += add_field(/datum/report_field/signature, "Подпись ведущего исследователя", required = 1)
	sci_fields += add_field(/datum/report_field/signature, "Подписи участников исследовательской команды")
	sci_fields += add_field(/datum/report_field/signature, "Подпись директора исследований/старшего исследователя", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/header, "Сторона добровольца")
	add_field(/datum/report_field/text_label, "Я, как доброволец на объекте NanoTrasen, получил приглашение на участие в исследовании вышеописанных лиц, был ознакомлен с информацией об исследовании и имел возможность задать вопросы, которые посчитал нужными. Этому исследованию нужно мое добровольное участие, которое я могу прекратить в любой момент без каких-либо последствий. Исследовательской командой мне была предоставлена контактная информация для дополнительных вопросов. Я взвесил свое решение, потратив на это необходимое количество времени, и даю свое согласие на участие, подписывая эту форму, пока рядом находится свидетель, готовый подтвердить мое вербальное согласие.")
	add_field(/datum/report_field/people/from_manifest, "Имя и должность добровольца", required = 1)
	add_field(/datum/report_field/signature, "Подпись добровольца", required = 1)
	add_field(/datum/report_field/people/from_manifest, "Имя и должность свидетеля", required = 1)
	add_field(/datum/report_field/signature, "Подпись свидетеля", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "Документ должен подтверждаться печатью ответственной стороны. В случае наличия опечаток, отсутствия подписей или печатей, договор будет являться недействительным.")
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "К данному договору должна прилагаться фотография добровольца.")
	for(var/datum/report_field/field in sci_fields)
		field.set_access(access_edit = access_research)

/datum/computer_file/report/recipient/sci/informed_consent_stop
	form_name = "DS-NTCO-IC-T"
	title = "Свидетельство об остановке исследования с участием добровольца"
	available_on_ntnet = 1

/datum/computer_file/report/recipient/sci/informed_consent_stop/generate_fields()
	..()
	var/list/sci_fields = list()
	add_field(/datum/report_field/text_label/header, "ИКН Сьерра - Научный департамент")
	add_field(/datum/report_field/time, "Время")
	add_field(/datum/report_field/date, "Дата")
	add_field(/datum/report_field/people/from_manifest, "Имя добровольца", required = 1)
	add_field(/datum/report_field/pencode_text, "Причина прекращения", required = 1)
	add_field(/datum/report_field/pencode_text, "Компенсация добровольцу")
	add_field(/datum/report_field/signature, "Подпись добровольца", required = 1)
	sci_fields += add_field(/datum/report_field/signature, "Подпись ведущего исследователя", required = 1)
	sci_fields += add_field(/datum/report_field/signature, "Подпись директора исследований/старшего исследователя", required = 1)
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "В случае наличия опечаток, отсутствия подписей или печатей, документ будет являться недействительным.")
	add_field(/datum/report_field/text_label, "")
	add_field(/datum/report_field/text_label/instruction, "Если исследование было прервано принудительно и повлекло за собой ущерб участникам исследования - описание компенсации добровольцу обязательно со включением следующих деталей: точная сумма материальной компенсации, была ли предоставлена медицинская помощь, был ли доброволец на посещении у психотерапевта и так далее.")
	for(var/datum/report_field/field in sci_fields)
		field.set_access(access_edit = access_research)

/datum/computer_file/report/recipient/sci/prototype
	form_name = "NT-SCI-07"
	title = "Передача прототипов оборудования"
	available_on_ntnet = 1

/datum/computer_file/report/recipient/sci/prototype/generate_fields()
	..()
	var/list/rd_fields = list()
	var/list/sci_fields = list()
	add_field(/datum/report_field/text_label/header, "ИКН Сьерра - Научный департамент")
	add_field(/datum/report_field/simple_text, "Отдел, в который передаются прототипы", required = 1)
	sci_fields += add_field(/datum/report_field/people/from_manifest, "Имя научного сотрудника, передающего прототипы", required = 1)
	sci_fields += add_field(/datum/report_field/signature, "Подпись научного сотрудника", required = 1)
	add_field(/datum/report_field/people/from_manifest, "Имя сотрудника, принимающего прототипы", required = 1)
	add_field(/datum/report_field/signature, "Подпись принимающего сотрудника", required = 1)
	add_field(/datum/report_field/date, "Дата передачи")
	add_field(/datum/report_field/time, "Время передачи")
	add_field(/datum/report_field/pencode_text, "Список передаваемых прототипов", required = 1)
	add_field(/datum/report_field/text_label/instruction, "При необходимости - вписать дополнительные пункты в списке. Пустые графы заполнить, как N/A")
	rd_fields += add_field(/datum/report_field/signature, "Подпись Директора Исследований")
	for(var/datum/report_field/field in sci_fields)
		field.set_access(access_edit = access_research)
	for(var/datum/report_field/field in rd_fields)
		field.set_access(access_edit = access_rd)
