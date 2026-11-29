//Adminpaper - it's like paper, but more adminny!
/obj/item/paper/admin
	name = "administrative paper"
	desc = "If you see this, something has gone horribly wrong."
	var/datum/admins/admindatum = null

	var/interactions = null
	var/isCrayon = 0
	var/origin = null
	/// Mob. Who this fax is in reply to.
	var/mob/sender = null
	/// List (string). List of GLOB.alldepartments for this fax.
	var/list/destinations = list()
	var/should_stamp = TRUE

	var/header = null
	var/headerOn = TRUE

	var/footer = null
	var/footerOn = FALSE

	var/logo_list = list("sollogo.png","eclogo.png","fleetlogo.png","exologo.png","ntlogo.png","daislogo.png","xynlogo.png","terralogo.png", "sfplogo.png", "falogo.png", "zhlogo.png")
	var/logo = ""

	var/unformatedText = ""
	var/sending = FALSE

/obj/item/paper/admin/New()
	..()
	generateInteractions()


/obj/item/paper/admin/proc/generateInteractions()
	//clear first
	interactions = null
	var/sending_to_msg = "Sending to "
	if (!length(destinations))
		sending_to_msg += " <i>nobody!</i>"
	else if (length(destinations) > 1)
		sending_to_msg += "[length(destinations)] destinations"
	else
		sending_to_msg += "[html_encode(destinations[1])]"

	//Snapshot is crazy and likes putting each topic hyperlink on a seperate line from any other tags so it's nice and clean.
	interactions += "<HR><center><span style='font-size: 10px'>The fax will transmit everything above this line</span><br>"
	if (length(destinations))
		interactions += "<A href='byond://?src=\ref[src];confirm=1'>Send fax</A> • "
	else
		interactions += "<A>Send fax</A> • "
	interactions += "<A href='byond://?src=\ref[src];penmode=1'>Pen mode: [isCrayon ? "Crayon" : "Pen"]</A> • "
	interactions += "<A href='byond://?src=\ref[src];cancel=1'>Cancel fax</A><BR>"
	interactions += "<A href='byond://?src=\ref[src];togglestamp=1'>[should_stamp ? "" : "<i>Not</i> "]Stamped</A> • "
	if (sender)
		interactions += "<A>[sending_to_msg]</A><BR>"
	else
		interactions += "<A href='byond://?src=\ref[src];destinations=1'>[sending_to_msg]</A><BR>"
	interactions += "<A href='byond://?src=\ref[src];changelogo=1'>Change logo</A> • "
	interactions += "<A href='byond://?src=\ref[src];changelanguage=1'>Change language ([language])</A> • "
	interactions += "<A href='byond://?src=\ref[src];toggleheader=1'>Toggle Header</A> • "
	interactions += "<A href='byond://?src=\ref[src];togglefooter=1'>Toggle Footer</A> • "
	interactions += "<a href='byond://?src=\ref[src];clear=1'>Clear page</A> "
	interactions += "</center>"

/obj/item/paper/admin/proc/generateHeader()
	var/originhash = md5("[origin]")
	var/challengehash = copytext(md5("[game_id]"),1,10) // changed to a hash of the game ID so it's more consistant but changes every round.
	var/text = null
	//TODO change logo based on who you're contacting.
	text = "<center><img src = [logo]></br>"
	text += "<b>[html_encode(origin)] Quantum Uplink Signed Message</b><br>"
	text += "<span style='font-size: 10px'>Encryption key: [originhash]<br>"
	text += "Challenge: [challengehash]<br></span></center><hr>"

	header = text

/obj/item/paper/admin/proc/generateFooter()
	var/text = null

	text = "<hr><span style='font-size: 10px'>"
	text += "This transmission is intended only for the addressee and may contain confidential information. Any unauthorized disclosure is strictly prohibited. <br><br>"
	text += "If this transmission is recieved in error, please notify both the sender and the office of [GLOB.using_map.boss_name] Internal Affairs immediately so that corrective action may be taken."
	text += "Failure to comply is a breach of regulation and may be prosecuted to the fullest extent of the law, where applicable."
	text += "</span>"

	footer = text


/obj/item/paper/admin/proc/adminbrowse()
	updateinfolinks()
	generateHeader()
	generateFooter()
	updateDisplay()

/obj/item/paper/admin/proc/updateDisplay()
	show_browser(usr, "[passive_document_head(name)]<body>[headerOn ? header : ""][info_links][stamps][footerOn ? footer : ""][interactions]</body></html>", "window=admin_fax_\ref[src];can_close=0")

/obj/item/paper/admin/proc/can_manage_draft(mob/user)
	var/client/operator = user?.client
	return !QDELETED(src) && operator && operator.holder == admindatum && admindatum?.owner == operator && admindatum.faxreply == src && (operator.holder.rights & (R_ADMIN | R_MOD))

/obj/item/paper/admin/Topic(href, href_list)
	var/mob/user = usr
	if(!can_manage_draft(user) || sending)
		return

	if(href_list["write"])
		var/id = href_list["write"]
		var/field_id
		if(id != "end")
			field_id = text2num(id)
			if(!isnum(field_id) || field_id != round(field_id) || field_id < 1 || field_id > fields)
				return

		var/text = input(user, "Enter what you want to write:", "Write", unformatedText) as message|null
		if(!can_manage_draft(user) || sending)
			return
		var/t = sanitize(text, MAX_PAPER_MESSAGE_LEN, extra = FALSE)

		if(!t)
			return

		var/last_fields_value = fields
		if(!field_id)
			fields = 0

		t = parsepencode(t, null, null, isCrayon, null, TRUE)

		if(fields > max_paper_fields)
			to_chat(user, SPAN_WARNING("Too many fields. Sorry, you can't do this."))
			fields = last_fields_value
			return

		if(field_id)
			if(field_id > last_fields_value || !addtofield(field_id, t))
				fields = last_fields_value
				return
		else
			unformatedText = text
			info = t
			updateinfolinks()

		free_space = MAX_PAPER_MESSAGE_LEN
		update_space(info)

		updateDisplay()

		update_icon()
		return

	if(href_list["confirm"])
		if(!length(destinations))
			return
		sending = TRUE
		if(alert(user, "Are you sure you want to send the fax as is?", null, "Yes", "No") != "Yes" || !can_manage_draft(user))
			sending = FALSE
			return
		if(headerOn)
			info = header + info
		if(footerOn)
			info += footer
		updateinfolinks()
		close_browser(user, "window=admin_fax_\ref[src]")
		admindatum.faxCallback(src)
		return

	if(href_list["penmode"])
		isCrayon = !isCrayon
		generateInteractions()
		updateDisplay()
		return

	if(href_list["cancel"])
		close_browser(user, "window=admin_fax_\ref[src]")
		admindatum.faxreply = null
		qdel(src)
		return

	if(href_list["clear"])
		clearpaper()
		unformatedText = ""
		updateDisplay()
		return

	if(href_list["toggleheader"])
		headerOn = !headerOn
		updateDisplay()
		return

	if(href_list["togglefooter"])
		footerOn = !footerOn
		updateDisplay()
		return

	if(href_list["changelogo"])
		var/selected_logo = input(user, "What logo?", "Choose a logo", "") as null|anything in logo_list
		if(!can_manage_draft(user) || sending || !(selected_logo in logo_list))
			return
		logo = selected_logo
		generateHeader()
		updateDisplay()
		return

	if (href_list["changelanguage"])
		choose_language(user, TRUE)
		if(!can_manage_draft(user) || sending)
			return
		generateInteractions()
		updateDisplay()
		return

	if (href_list["destinations"])
		show_destinations_window()

	if (href_list["adddest"])
		var/resolved_dest = locate(href_list["adddest"])
		if (resolved_dest in GLOB.alldepartments)
			destinations |= resolved_dest
		show_destinations_window()
		generateInteractions()
		updateDisplay()
		return

	if (href_list["remdest"])
		var/resolved_dest = locate(href_list["remdest"])
		if (resolved_dest in destinations)
			destinations -= resolved_dest
		show_destinations_window()
		generateInteractions()
		updateDisplay()
		return

	if (href_list["alldests"])
		destinations = GLOB.alldepartments.Copy()
		show_destinations_window()
		generateInteractions()
		updateDisplay()
		return

	if (href_list["nonedests"])
		destinations = list()
		show_destinations_window()
		generateInteractions()
		updateDisplay()
		return

	if (href_list["togglestamp"])
		should_stamp = !should_stamp
		generateInteractions()
		updateDisplay()
		return

/obj/item/paper/admin/proc/show_destinations_window()
	var/list/dat = list()
	var/list/missing_destinations = GLOB.alldepartments - destinations
	dat += "<div align='center'><b>Select fax desinations.</b><br>"
	dat += "<a href='byond://?src=\ref[src];alldests=1'>All ON</a> "
	dat += "<a href='byond://?src=\ref[src];nonedests=1'>All OFF</a><hr>"
	dat += "<div align='right' style='width:45%;float:left;'><b>Available</b><br>"
	for (var/dest in missing_destinations)
		var/refdest = "\ref[dest]"
		dat += "<a href='byond://?src=\ref[src];adddest=[refdest]'>[html_encode(dest)] &gt;</a>"
		dat += "<br>"
	dat += "</div><div style='width:10%;float:center;'>   </div>"
	dat += "<div align='left' style='width:45%;float:right;'><b>Sending To</b><br>"
	for (var/dest in destinations)
		var/refdest = "\ref[dest]"
		dat += "<a href='byond://?src=\ref[src];remdest=[refdest]'>&lt; [html_encode(dest)]</a>"
		dat += "<br>"
	dat += "</div></div>"

	var/datum/browser/panel = new(usr, "Fax Destinations", "Fax Destinations", 650, 720, src)
	panel.add_head_content(passive_document_policy())
	panel.set_content(dat.Join())
	panel.open()
