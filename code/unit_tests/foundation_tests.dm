/*
* Unit tests for built-in BYOND procs, to ensure overrides have not affected functionality.
*/
/datum/unit_test/foundation
	name = "FOUNDATION template"
	template = /datum/unit_test/foundation
	async = 0

/datum/unit_test/foundation/step_shall_return_true_on_success
	name = "FOUNDATION: step() shall return true on success"

/datum/unit_test/foundation/step_shall_return_true_on_success/start_test()
	var/mob_step_result = TestStep(/mob)
	var/obj_step_result = TestStep(/obj)

	if(mob_step_result && obj_step_result)
		pass("step() returned true.")
	else
		fail("step() did not return true: Mob result: [mob_step_result] - Obj result: [obj_step_result].")

	return 1

/datum/unit_test/foundation/proc/TestStep(type_to_test)
	var/turf/start = get_safe_turf()
	var/atom/movable/T = new type_to_test(start)

	. = step(T, NORTH)
	. = . && start.x == T.x
	. = . && start.y + 1 == T.y
	. = . && start.z == T.z

/datum/unit_test/foundation/stored_document_formatting
	name = "FOUNDATION: Stored documents preserve approved formatting"

/datum/unit_test/foundation/stored_document_formatting/start_test()
	var/allowed = "<B>Проверка &amp; запись</B><BR><span class=\"paper_field\"></span><img src = ntlogo.png>"
	var/unsupported = "<label title='note'>"
	var/source = "[allowed][unsupported]text</label>"
	var/expected = "[allowed][html_encode(unsupported)]text[html_encode("</label>")]"
	var/filtered = sanitize_stored_document(source)
	if(filtered != expected || sanitize_stored_document(filtered) != expected)
		fail("Stored document markup was not filtered consistently.")
	else
		pass("Approved formatting survives and unsupported markup is displayed as text.")
	return 1

/datum/unit_test/foundation/character_name_boundary
	name = "FOUNDATION: Character name boundary preserves plain text"

/datum/unit_test/foundation/character_name_boundary/start_test()
	if(!is_valid_character_name("Анна O'Connor-12") || is_valid_character_name("Anna <label>") || is_valid_character_name("Anna\nBob"))
		fail("Unexpected character name validation result.")
	else
		pass("Plain names keep international letters and ordinary punctuation.")
	return 1

/datum/unit_test/foundation/server_log_paths
	name = "FOUNDATION: Server log paths stay below the log root"

/datum/unit_test/foundation/server_log_paths/start_test()
	var/list/valid_paths = list("data/logs/", "data/logs/2026/11/round-1/", "data/logs/2026/11/29 hrefs.log", "data/logs/Журнал.LOG")
	for(var/path in valid_paths)
		if(!is_server_log_path(path))
			fail("Log path rejected: [path]")
			return 1
	var/list/invalid_paths = list("data/logbook/game.log", "data/logs/archive./game.log", "data/logs/round//game.log", "data/logs/round /game.log")
	for(var/path in invalid_paths)
		if(is_server_log_path(path))
			fail("Invalid log path accepted: [path]")
			return 1
	if(!is_server_log_file("data/logs/round-1/notes.txt") || !is_server_log_file("data/logs/hrefs.HTM") || is_server_log_file("data/logs/round-1/") || is_server_log_file("data/logs/round.json"))
		fail("Unexpected server log extension validation result.")
	else
		pass("Canonical log paths and existing log extensions are accepted.")
	return 1

/datum/unit_test/foundation/external_web_links
	name = "FOUNDATION: External browser links require HTTP or HTTPS"

/datum/unit_test/foundation/external_web_links/start_test()
	if(!is_external_web_link("HTTPS://example.invalid/path?a=1&b=2") || !is_external_web_link("http://example.invalid:8080/пример"))
		fail("An absolute web URL was rejected.")
	else if(is_external_web_link("https:///notes") || is_external_web_link("https://example.invalid/with space") || is_external_web_link("https://example.invalid/\n") || is_external_web_link("byond://example.invalid") || is_external_web_link(list("https://example.invalid")))
		fail("A non-web or malformed link was accepted.")
	else
		pass("External browser links require an absolute web URL.")
	return 1

/datum/unit_test/foundation/atm_transaction_html
	name = "FOUNDATION: ATM history displays stored text safely"

/datum/unit_test/foundation/atm_transaction_html/start_test()
	var/datum/money_account/account = new
	var/datum/money_account/recipient = new
	var/purpose = "Оплата <материалы> & доставка"
	recipient.account_name = "Магазин <центр>"
	var/datum/transaction/transaction = new(account, recipient, 1, purpose)
	account.transaction_log += transaction
	var/history = account.atm_transaction_history()
	if(!findtextEx(history, "<td>[html_encode(purpose)]</td>") || !findtextEx(history, "<td>[html_encode(recipient.account_name)]</td>") || findtextEx(history, purpose))
		fail("Transaction data was not displayed as plain text.")
	else if(account_text_html(html_encode(purpose)) != html_encode(purpose))
		fail("A previously escaped transaction value was encoded twice.")
	else
		pass("Both current and legacy transaction text render safely.")
	qdel(transaction)
	qdel(recipient)
	qdel(account)
	return 1
