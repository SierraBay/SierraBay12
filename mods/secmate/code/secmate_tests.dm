/datum/unit_test/proc/secmate_make_human_with_access(turf/T, full_name, job_title, list/access_list, money_amount = 0)
	var/mob/living/carbon/human/H = new(T)
	H.real_name = full_name
	H.name = full_name
	var/obj/item/card/id/I = new(H)
	I.registered_name = full_name
	I.assignment = job_title
	I.access = access_list ? access_list.Copy() : list()
	if(money_amount > 0)
		var/datum/money_account/MA = create_account(full_name, full_name, money_amount)
		I.associated_account_number = MA.account_number
	H.put_in_hands(I)
	return H

/datum/unit_test/secmate_cases
	name = "SECMATE: Case lifecycle, participants, materials, linking, and optimistic locking"

/datum/unit_test/secmate_cases/start_test()
	var/turf/T = get_safe_turf()
	var/mob/living/carbon/human/officer = secmate_make_human_with_access(T, "Test Officer", "Security Guard", list(access_security, access_security_records))

	var/datum/computer_file/data/security_case/C = secmate_create_case(officer, "Airlock Sabotage", "Door hacked", "Sabotage", "Test Officer", "Initial note")
	if(!istype(C) || !length(C.case_code))
		fail("Failed to create security case.")
		qdel(officer)
		return 1

	var/datum/computer_file/report/crew_record/CR = new()
	CR.set_name("Suspect Crew")
	CR.set_job("Assistant")
	GLOB.all_crew_records += CR

	var/list/res_part1 = secmate_add_case_participant(officer, C, CR.uid, null, null, CASE_ROLE_SUSPECT, "Seen near airlock")
	var/list/res_part2 = secmate_add_case_participant(officer, C, 0, "Unknown Masked", "Unknown", CASE_ROLE_WITNESS, "Unregistered")
	if(!res_part1["ok"] || !res_part2["ok"] || length(C.participants) != 2)
		fail("Failed to add registered and unregistered participants.")

	var/list/res_mat = secmate_add_case_material(officer, C, CASE_MATERIAL_FORENSICS, "Fiber Swab", "Black jumpsuit fibers")
	if(!res_mat["ok"] || length(C.materials) != 1)
		fail("Failed to add investigation material.")

	var/mob/living/carbon/human/civ = secmate_make_human_with_access(T, "Test Civ", "Assistant", list())
	var/datum/secmate_material/M = C.materials[1]
	var/version_before_rm = C.version
	if(secmate_remove_case_material(civ, C, M.uid)["ok"] || length(C.materials) != 1)
		fail("Unauthorized operator must not remove investigation material.")
	var/list/res_rm_mat = secmate_remove_case_material(officer, C, M.uid)
	if(!res_rm_mat["ok"] || length(C.materials) != 0 || C.version != version_before_rm + 1)
		fail("Failed to remove investigation material or increment case version.")

	var/list/res_w = secmate_save_warrant(officer, null, list("arrestsearch" = "arrest", "namewarrant" = "Suspect Crew", "jobwarrant" = "Assistant", "charges" = "Sabotage", "linked_case_uid" = C.uid))
	var/datum/computer_file/data/warrant/W = res_w["warrant"]
	if(!res_w["ok"] || !istype(W) || !(W.uid in C.linked_warrant_uids))
		fail("Failed to create and link warrant to case.")

	var/stale_version = C.version - 1
	var/list/res_stale = secmate_update_case(officer, C, list("title" = "Stale Edit", "lead_officer" = "Test Officer", "summary" = "", "alleged_violations" = "", "notes" = ""), stale_version)
	if(res_stale["ok"])
		fail("Stale version update should have been rejected.")

	secmate_delete_warrant(officer, W)
	if(QDELETED(C) || (W.uid in C.linked_warrant_uids))
		fail("Deleting a linked warrant should not destroy the case and must unlink its UID.")

	secmate_set_case_status(officer, C, CASE_STATUS_CLOSED, C.version)
	secmate_set_case_status(officer, C, CASE_STATUS_ARCHIVED, C.version)
	if(C.status != CASE_STATUS_ARCHIVED || !length(C.activity_log))
		fail("Case status transition or activity log failed.")

	var/list/res_w2 = secmate_save_warrant(officer, null, list("arrestsearch" = "arrest", "namewarrant" = "Suspect Crew", "jobwarrant" = "Assistant", "charges" = "Sabotage", "linked_case_uid" = C.uid))
	var/datum/computer_file/data/warrant/W2 = res_w2["warrant"]
	var/list/res_p2 = secmate_save_punishment(officer, null, list("offender_name" = "Suspect Crew", "offender_job" = "Assistant", "type" = "Warning", "charges" = "Sabotage", "criminal_status" = GLOB.security_statuses[1], "linked_case_uid" = C.uid))
	var/datum/computer_file/data/punishment/P2 = res_p2["punishment"]
	if(secmate_delete_case(civ, C)["ok"] || !(C in GLOB.all_security_cases))
		fail("Unauthorized operator must not delete a case.")
	var/list/res_del = secmate_delete_case(officer, C)
	if(!res_del["ok"] || (C in GLOB.all_security_cases) || !QDELETED(C))
		fail("Deleting a case must remove it from GLOB.all_security_cases and qdel it.")
	if(QDELETED(W2) || W2.linked_case_uid != 0 || QDELETED(P2) || P2.linked_case_uid != 0)
		fail("Deleting a case must unlink linked warrants and punishments without deleting them.")

	secmate_delete_warrant(officer, W2)
	secmate_delete_punishment(officer, P2)
	GLOB.all_crew_records -= CR
	qdel(CR)
	qdel(civ)
	qdel(officer)
	if(!reported)
		pass("Case lifecycle, participants, materials, linking, and optimistic locking passed.")
	return 1

/datum/unit_test/secmate_warrants
	name = "SECMATE: Warrants, re-authorization, access grant, and holowarrant compatibility"

/datum/unit_test/secmate_warrants/start_test()
	var/datum/job/officer_job = SSjobs.get_by_path(/datum/job/officer)
	if(!officer_job)
		fail("Security officer job unavailable for warrant test.")
		return 1

	var/turf/T = get_safe_turf()
	var/list/authorizer_access = officer_job.get_access() | list(access_security, access_change_ids)
	var/mob/living/carbon/human/hos = secmate_make_human_with_access(T, "Test HoS", "Head of Security", authorizer_access)

	var/datum/computer_file/report/crew_record/CR = new()
	CR.set_name("Warrant Target")
	CR.set_job(officer_job.title)
	GLOB.all_crew_records += CR

	var/list/res_w = secmate_save_warrant(hos, null, list("arrestsearch" = "arrest", "crew_record_uid" = CR.uid, "charges" = "Theft"))
	var/datum/computer_file/data/warrant/W = res_w["warrant"]
	if(!res_w["ok"] || !istype(W))
		fail("Failed to create arrest warrant.")
		GLOB.all_crew_records -= CR
		qdel(CR)
		qdel(hos)
		return 1

	var/list/res_auth = secmate_authorize_warrant(hos, W)
	if(!res_auth["ok"] || W.fields["auth"] == "Unauthorized")
		fail("Failed to authorize warrant.")

	var/list/res_id = secmate_grant_warrant_access(hos, W)
	if(!res_id["ok"] || W.fields["idauth"] == "Unauthorized")
		fail("Failed to grant warrant access: [res_id["message"]]")

	for(var/cmd_acc in get_region_accesses(ACCESS_REGION_COMMAND))
		if(cmd_acc in W.fields["access"])
			fail("Warrant access must never include command region accesses.")

	var/obj/item/device/holowarrant/HW = new(T)
	HW.active = W
	var/list/hw_acc = HW.GetAccess()
	if(!islist(hw_acc) || length(hw_acc) != length(W.fields["access"]))
		fail("Holowarrant GetAccess() did not return warrant access.")

	secmate_archive_warrant(hos, W, TRUE)
	if(length(HW.GetAccess()))
		fail("Archived warrant must not grant access through holowarrant.")
	secmate_archive_warrant(hos, W, FALSE)

	var/list/res_edit = secmate_save_warrant(hos, W, list("arrestsearch" = "arrest", "namewarrant" = "Warrant Target", "jobwarrant" = officer_job.title, "charges" = "Grand Theft"), W.version)
	if(!res_edit["ok"] || W.fields["auth"] != "Unauthorized" || W.fields["idauth"] != "Unauthorized")
		fail("Editing substantial fields on an authorized warrant must revoke authorization.")

	var/printed = secmate_warrant_to_text(W)
	if(!findtext(printed, "Warrant Target"))
		fail("Warrant print output missing suspect name.")

	qdel(HW)
	secmate_delete_warrant(hos, W)
	GLOB.all_crew_records -= CR
	qdel(CR)
	qdel(hos)
	if(!reported)
		pass("Warrants, re-authorization, access grant, and holowarrant compatibility passed.")
	return 1

/datum/unit_test/secmate_punishments
	name = "SECMATE: Punishments, fine double-charge protection, and brig timer integration"

/datum/unit_test/secmate_punishments/start_test()
	var/turf/T = get_safe_turf()
	var/mob/living/carbon/human/warden = secmate_make_human_with_access(T, "Test Warden", "Warden", list(access_security, access_security_records, access_brig))
	var/mob/living/carbon/human/offender = secmate_make_human_with_access(T, "Fine Target", "Assistant", list(), 500)

	var/obj/item/card/id/offender_id = offender.GetIdCard()
	var/datum/money_account/payer_acc = get_account(offender_id.associated_account_number)
	var/datum/job/sec_ref = /datum/job/officer
	var/created_sec_acc = FALSE
	var/datum/money_account/sec_acc = department_accounts[initial(sec_ref.department)]
	if(!sec_acc)
		sec_acc = create_account(initial(sec_ref.department), initial(sec_ref.department), 0)
		department_accounts[initial(sec_ref.department)] = sec_acc
		created_sec_acc = TRUE
	if(!payer_acc || !sec_acc)
		fail("Test money accounts unavailable.")
		qdel(warden)
		qdel(offender)
		return 1

	var/sec_before = sec_acc.money
	var/list/res_fine = secmate_save_punishment(warden, null, list(
		"offender_name" = "Fine Target",
		"offender_job" = "Assistant",
		"type" = "Fine",
		"charges" = "Minor Vandalism",
		"fine_amount" = 200,
		"criminal_status" = GLOB.security_statuses[1],
	))
	var/datum/computer_file/data/punishment/P_fine = res_fine["punishment"]
	if(!res_fine["ok"] || !P_fine.fine_paid || payer_acc.money != 300 || sec_acc.money != sec_before + 200)
		fail("Fine deduction or department credit failed.")

	var/list/res_double = secmate_collect_fine(warden, P_fine)
	if(res_double["ok"] || payer_acc.money != 300 || sec_acc.money != sec_before + 200)
		fail("Double-charging a paid fine must be prevented.")

	var/list/res_fail_fine = secmate_save_punishment(warden, null, list(
		"offender_name" = "Fine Target",
		"offender_job" = "Assistant",
		"type" = "Fine",
		"charges" = "Excessive Fine",
		"fine_amount" = 1000,
		"criminal_status" = GLOB.security_statuses[1],
	))
	var/datum/computer_file/data/punishment/P_fail = res_fail_fine["punishment"]
	if(P_fail.fine_paid || P_fail.fine_payment_status != FINE_STATUS_FAILED || payer_acc.money != 300)
		fail("Insufficient balance fine must remain unpaid and not deduct funds.")

	var/list/res_brig = secmate_save_punishment(warden, null, list(
		"offender_name" = "Fine Target",
		"offender_job" = "Assistant",
		"type" = "Brig Time",
		"charges" = "Assault",
		"brig_minutes" = 5,
		"criminal_status" = GLOB.security_statuses[1],
	))
	var/datum/computer_file/data/punishment/P_brig = res_brig["punishment"]
	var/obj/machinery/door_timer/DT = new(T)
	// The isolated test timer has no mapped door or guaranteed area power.
	DT.set_broken(FALSE)
	DT.set_stat_immunity(MACHINE_STAT_NOPOWER)
	DT.linked_punishment = P_brig
	DT.timeset(60)
	if(!DT.timer_start() || !DT.timer_end(TRUE) || P_brig.status != PUNISHMENT_STATUS_SERVED)
		fail("Door timer completion did not mark linked punishment as Served.")

	qdel(DT)
	secmate_delete_punishment(warden, P_fine)
	secmate_delete_punishment(warden, P_fail)
	secmate_delete_punishment(warden, P_brig)
	if(created_sec_acc)
		department_accounts -= initial(sec_ref.department)
		qdel(sec_acc)
	qdel(warden)
	qdel(offender)
	if(!reported)
		pass("Punishments, fine double-charge protection, and brig timer integration passed.")
	return 1

/datum/unit_test/secmate_access_and_force_auth
	name = "SECMATE: Access matrix and force authorization checks"

/datum/unit_test/secmate_access_and_force_auth/start_test()
	var/turf/T = get_safe_turf()
	var/mob/living/carbon/human/crew = secmate_make_human_with_access(T, "Plain Crew", "Assistant", list())
	var/mob/living/carbon/human/officer = secmate_make_human_with_access(T, "Plain Officer", "Security Guard", list(access_security, access_security_records))
	var/mob/living/carbon/human/armory_user = secmate_make_human_with_access(T, "Armory Warden", "Warden", list(access_security, access_security_records, access_brig, access_armory))

	var/obj/machinery/computer/modular/preset/security/console = new(T)
	var/obj/item/modular_computer/pda/pda = new(T)

	if(secmate_can_edit_security(crew, console))
		fail("Civilian must not have security edit access.")
	if(secmate_can_manage_force_auth(officer, console))
		fail("Regular security officer without access_armory must not manage force authorization.")
	if(!secmate_can_manage_force_auth(armory_user, console))
		fail("Warden with access_armory on security console must be able to manage force authorization.")
	if(secmate_can_manage_force_auth(armory_user, pda))
		fail("Force authorization must be denied on PDA devices.")

	var/obj/item/gun/energy/gun/secure/G = new(T)
	var/list/res_bad_mode = secmate_authorize_weapon(armory_user, console, "\ref[G]", 99, TRUE)
	if(res_bad_mode["ok"])
		fail("Invalid firemode index must fail.")

	if(length(G.firemodes) >= 2 && G.authorized_modes[2] != ALWAYS_AUTHORIZED)
		if(G.authorized_modes[2])
			var/list/res_revoke_init = secmate_authorize_weapon(armory_user, console, "\ref[G]", 2, FALSE)
			if(!res_revoke_init["ok"] || G.authorized_modes[2])
				fail("Failed to revoke pre-authorized weapon mode.")
		var/list/res_auth = secmate_authorize_weapon(armory_user, console, "\ref[G]", 2, TRUE)
		if(!res_auth["ok"] || !G.authorized_modes[2])
			fail("Failed to authorize valid weapon mode.")
		var/list/res_revoke = secmate_authorize_weapon(armory_user, console, "\ref[G]", 2, FALSE)
		if(!res_revoke["ok"] || G.authorized_modes[2])
			fail("Failed to revoke weapon mode.")

	qdel(G)
	qdel(pda)
	qdel(console)
	qdel(crew)
	qdel(officer)
	qdel(armory_user)
	if(!reported)
		pass("Access matrix and force authorization checks passed.")
	return 1

/datum/unit_test/secmate_tgui_and_logs
	name = "SECMATE: TGUI backend, access revocation mid-session, and activity log integrity"

/datum/unit_test/secmate_tgui_and_logs/start_test()
	var/turf/T = get_safe_turf()
	var/mob/living/carbon/human/warden = secmate_make_human_with_access(T, "Session Warden", "Warden", list(access_security, access_security_records, access_brig, access_armory))
	var/obj/machinery/computer/modular/preset/security/console = new(T)
	var/datum/extension/interactive/ntos/os = get_extension(console, /datum/extension/interactive/ntos)
	if(!os)
		fail("Security console missing NTOS extension.")
		qdel(warden)
		qdel(console)
		return 1

	var/datum/computer_file/program/secmate/prog = locate() in os.get_all_files()
	if(!prog)
		fail("Security console preset missing SecMate program.")
		qdel(warden)
		qdel(console)
		return 1

	var/datum/nano_module/program/secmate/NM = new(console)
	NM.program = prog
	var/list/overview = NM.tgui_data(warden)
	if(overview["force_auth"] || length(overview["crew_list"]))
		fail("Overview includes data for inactive SecMate tabs.")
	NM.active_tab = "force_auth"
	var/list/data_with_id = NM.tgui_data(warden)
	if(!data_with_id["permissions"]["can_manage_force_auth"] || !islist(data_with_id["force_auth"]))
		fail("Warden on security console should receive force_auth payload.")

	var/obj/item/card/id/I = warden.GetIdCard()
	warden.drop_from_inventory(I)
	qdel(I)

	var/list/data_without_id = NM.tgui_data(warden)
	if(data_without_id["permissions"]["can_edit_security"] || data_without_id["permissions"]["can_manage_force_auth"])
		fail("Revoking ID mid-session must immediately revoke SecMate permissions.")
	if(!isnull(data_without_id["force_auth"]) || NM.active_tab != "overview")
		fail("Revoking ID mid-session must hide force_auth payload and reset tab from force_auth.")

	var/log_before = length(GLOB.secmate_activity_log)
	var/datum/computer_file/data/security_case/denied_case = secmate_create_case(warden, "Unauthorized Case", "Should fail", "", "", "", console)
	if(denied_case || length(GLOB.secmate_activity_log) != log_before)
		fail("Unauthorized case creation must fail and must not write activity log.")

	qdel(NM)
	qdel(console)
	qdel(warden)
	if(!reported)
		pass("TGUI backend, access revocation mid-session, and activity log integrity passed.")
	return 1

/proc/secmate_run_all_unit_tests()
	var/list/tests = list(
		/datum/unit_test/secmate_cases,
		/datum/unit_test/secmate_warrants,
		/datum/unit_test/secmate_punishments,
		/datum/unit_test/secmate_access_and_force_auth,
		/datum/unit_test/secmate_tgui_and_logs,
	)
	var/list/results = list()
	var/total_failed = 0
	for(var/T in tests)
		var/before_fail = failed_unit_tests
		var/datum/unit_test/U = new T()
		U.test_start_time = uptime()
		try
			U.start_test()
		catch(var/exception/E)
			U.fail("Exception: [E]")
		if(!U.reported)
			U.fail("Test did not report.")
		var/passed = (failed_unit_tests == before_fail)
		if(!passed)
			total_failed++
		results += "[U.name]: [passed ? "PASS" : "FAIL"]"
		qdel(U)
	return "Total: [length(tests)], Passed: [length(tests) - total_failed], Failed: [total_failed]\n" + jointext(results, "\n")
