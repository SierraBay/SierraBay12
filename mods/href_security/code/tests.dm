/datum/unit_test/href_security_tokens_and_detection
	name = "HREF SECURITY: Tokens, Redaction & XSS Payload Detection"

/datum/unit_test/href_security_tokens_and_detection/start_test()
	// 1. Global token generation and stability
	var/global_tok_1 = HrefTokenRaw(TRUE)
	var/global_tok_2 = HrefTokenRaw(TRUE)
	if(!istext(global_tok_1) || length(global_tok_1) != 40 || global_tok_1 != global_tok_2)
		fail("HrefTokenRaw(TRUE) did not return a stable 40-char hex token.")

	var/rand_tok_1 = GenerateHrefToken()
	var/rand_tok_2 = GenerateHrefToken()
	if(length(rand_tok_1) != 40 || length(rand_tok_2) != 40 || rand_tok_1 == rand_tok_2)
		fail("GenerateHrefToken() did not produce distinct 40-char tokens.")

	// 2. /datum/admins token initialization & VV hiding
	var/test_ckey = "href_sec_test_ckey"
	var/datum/admins/test_holder = new /datum/admins("Test", 0, test_ckey)
	if(!istext(test_holder.href_token) || length(test_holder.href_token) != 40)
		fail("/datum/admins did not initialize a valid 40-char href_token.")
	if(!("href_token" in test_holder.VV_hidden()))
		fail("href_token is not hidden from View Variables on /datum/admins.")
	admin_datums -= test_ckey
	qdel(test_holder)

	// 3. CheckAdminHref validation
	if(CheckAdminHref("", null) || CheckAdminHref("", list()))
		fail("CheckAdminHref() accepted null or empty href_list.")
	var/list/missing_list = list("_src_" = "holder")
	if(CheckAdminHref("_src_=holder", missing_list))
		fail("CheckAdminHref() accepted href_list without href_token.")
	var/list/empty_list = list("_src_" = "holder")
	empty_list[HREF_TOKEN_PARAM] = ""
	if(CheckAdminHref("_src_=holder;href_token=", empty_list))
		fail("CheckAdminHref() accepted empty href_token.")
	var/list/wrong_list = list("_src_" = "holder")
	wrong_list[HREF_TOKEN_PARAM] = "0000000000000000000000000000000000000000"
	if(CheckAdminHref("_src_=holder;href_token=000", wrong_list))
		fail("CheckAdminHref() accepted invalid href_token.")
	var/list/valid_list = list("_src_" = "holder")
	valid_list[HREF_TOKEN_PARAM] = global_tok_1
	if(!CheckAdminHref("_src_=holder;[HrefToken(TRUE)]", valid_list))
		fail("CheckAdminHref() rejected valid round-global href_token.")

	// 4. Token redaction
	var/signed_href = "_src_=holder;[HrefToken(TRUE)];adminplayeropts=\[0x2000001\]"
	var/redacted = RedactHrefToken(signed_href)
	if(findtext(redacted, global_tok_1) || !findtext(redacted, "\[REDACTED\]"))
		fail("RedactHrefToken() failed to strip secret token from href.")

	// 5. XSS payload detection (raw, URL-encoded, double-encoded) & clean normal href
	if(!detect_topic_xss_payload("src=\[0x200001\];msg=<script>alert(1)</script>"))
		fail("detect_topic_xss_payload() missed raw <script> payload.")
	if(!detect_topic_xss_payload("src=\[0x200001\];msg=%3Cscript%3Ealert(1)%3C/script%3E"))
		fail("detect_topic_xss_payload() missed URL-encoded <script> payload.")
	if(!detect_topic_xss_payload("src=\[0x200001\];msg=%253Cscript%253E"))
		fail("detect_topic_xss_payload() missed double-URL-encoded <script> payload.")
	if(!detect_topic_xss_payload("src=\[0x200001\];link=javascript:alert(1)"))
		fail("detect_topic_xss_payload() missed javascript: URI payload.")
	if(!detect_topic_xss_payload("src=\[0x200001\];msg=<svg onload=alert(1)>"))
		fail("detect_topic_xss_payload() missed <svg onload=> payload.")
	if(detect_topic_xss_payload("src=\[0x200001\];action=dispense;count=5"))
		fail("detect_topic_xss_payload() false-positived on clean game href.")

	// 6. Restricted admin datum classification
	var/datum/game_mode/test_gm = new
	if(!is_restricted_admin_topic_datum(test_gm, list("toggle" = "ert")))
		fail("is_restricted_admin_topic_datum() failed to flag /datum/game_mode.")
	qdel(test_gm)

	if(SSanom)
		if(is_restricted_admin_topic_datum(SSanom, list("output_roundend_data" = "1")))
			fail("is_restricted_admin_topic_datum() blocked legitimate roundend stats link on SSanom.")
		if(!is_restricted_admin_topic_datum(SSanom, list("delete_object" = "1", "output_roundend_data" = "1")))
			fail("is_restricted_admin_topic_datum() allowed piggybacked admin param alongside output_roundend_data.")

	// 7. Live /datum/admins/Topic() injection block test (missing & invalid HrefToken)
	var/datum/admins/admin_target = new /datum/admins("Test", R_ADMIN, "href_sec_live_test")
	var/mob/living/carbon/human/attacker = new
	var/old_usr = usr
	usr = attacker
	var/blocked_missing = admin_target.Topic("?_src_=holder;c_mode=1", list("_src_" = "holder", "c_mode" = "1"))
	var/blocked_forged = admin_target.Topic("?_src_=holder;href_token=forged_token;c_mode=1", list("_src_" = "holder", "href_token" = "forged_token", "c_mode" = "1"))
	usr = old_usr
	admin_datums -= "href_sec_live_test"
	qdel(admin_target)
	qdel(attacker)
	if(!blocked_missing || !blocked_forged)
		fail("/datum/admins/Topic() failed to abort unsigned or forged Topic call.")

	if(!reported)
		pass("All href security token, redaction, XSS, and Topic injection checks passed.")
	return 1
