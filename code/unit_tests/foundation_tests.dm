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
