/mob/verb/pray(msg as text)
	set category = "IC"
	set name = "Pray"

	sanitize_and_communicate(/singleton/communication_channel/pray, src, msg)

/proc/Centcomm_announce(msg, mob/Sender, iamessage)
	var/mob/intercepted = check_for_interception()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken(TRUE)
	msg = SPAN_NOTICE("<b>[SPAN_COLOR("orange", "[uppertext(GLOB.using_map.boss_short)]M[iamessage ? " IA" : ""][intercepted ? "(Intercepted by [intercepted])" : null]:")][key_name(Sender, 1)] (<a href='byond://?_src_=holder;[href_token];adminplayeropts=\ref[Sender]'>PP</A>) (<a href='byond://?_src_=vars;[href_token];Vars=\ref[Sender]'>VV</A>) ([admin_jump_link(Sender)]) (<a href='byond://?_src_=holder;[href_token];secretsadmin=check_antagonist'>CA</A>) (<a href='byond://?_src_=holder;[href_token];BlueSpaceArtillery=\ref[Sender]'>BSA</A>) (<a href='byond://?_src_=holder;[href_token];CentcommReply=\ref[Sender]'>RPLY</A>):</b> [msg]")
	// [/SIERRA-EDIT]
	for(var/client/C as anything in GLOB.admins)
		if(R_ADMIN & C.holder.rights)
			to_chat(C, msg)
			sound_to(C, 'sound/machines/signal.ogg')

/proc/Syndicate_announce(msg, mob/Sender)
	var/mob/intercepted = check_for_interception()
	// [SIERRA-EDIT] - HREF_SECURITY
	var/href_token = HrefToken(TRUE)
	msg = SPAN_NOTICE("<b>[SPAN_COLOR("crimson", "ILLEGAL[intercepted ? "(Intercepted by [intercepted])" : null]:")][key_name(Sender, 1)] (<a href='byond://?_src_=holder;[href_token];adminplayeropts=\ref[Sender]'>PP</A>) (<a href='byond://?_src_=vars;[href_token];Vars=\ref[Sender]'>VV</A>) (<a href='byond://?_src_=holder;[href_token];narrateto=\ref[Sender]'>DN</A>) ([admin_jump_link(Sender)]) (<a href='byond://?_src_=holder;[href_token];secretsadmin=check_antagonist'>CA</A>) (<a href='byond://?_src_=holder;[href_token];BlueSpaceArtillery=\ref[Sender]'>BSA</A>) (<a href='byond://?_src_=holder;[href_token]'>TAKE</a>) (<a href='byond://?_src_=holder;[href_token];SyndicateReply=\ref[Sender]'>RPLY</A>):</b> [msg]")
	// [/SIERRA-EDIT]
	for(var/client/C as anything in GLOB.admins)
		if(R_ADMIN & C.holder.rights)
			to_chat(C, msg)
			sound_to(C, 'sound/machines/signal.ogg')
