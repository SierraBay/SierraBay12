/*
In reply to this set of comments on lib_machines.dm:
// TODO: Make this an actual /obj/machinery/computer that can be crafted from circuit boards and such
// It is August 22nd, 2012... This TODO has already been here for months.. I wonder how long it'll last before someone does something about it.

The answer was five and a half years -ZeroBits
*/

/datum/computer_file/program/library
	filename = "library"
	filedesc = "Library"
	extended_desc = "This program can be used to view e-books from an external archive."
	program_icon_state = "word"
	program_key_state = "atmos_key"
	program_menu_icon = "note"
	size = 6
	requires_ntnet = TRUE
	available_on_ntnet = TRUE

	nanomodule_path = /datum/nano_module/program/library

/datum/nano_module/program/library
	name = "Library"
	available_to_ai = TRUE
	var/error_message = ""
	var/current_book
	var/obj/machinery/libraryscanner/scanner
	var/sort_by = "id"

/datum/nano_module/program/library/ui_interact(mob/user, ui_key = "main", datum/nanoui/ui = null, force_open = 1, datum/topic_state/state = GLOB.default_state)
	tgui_interact(user)

/datum/nano_module/program/library/Topic(href, href_list)
	if(..())
		return 1
	if(href_list["viewbook"])
		view_book(href_list["viewbook"])
		return 1
	if(href_list["viewid"])
		view_book(sanitizeSQL(input("Enter USBN:") as num|null))
		return 1
	if(href_list["closebook"])
		current_book = null
		return 1
	if(href_list["connectscanner"])
		if(!nano_host())
			return 1
		for(var/d in GLOB.cardinal)
			var/obj/machinery/libraryscanner/scn = locate(/obj/machinery/libraryscanner, get_step(nano_host(), d))
			if(scn && scn.anchored)
				scanner = scn
				return 1
	if(href_list["uploadbook"])
		if(!scanner || !scanner.anchored)
			scanner = null
			error_message = "Hardware Error: No scanner detected. Unable to access cache."
			return 1
		if(!scanner.cache)
			error_message = "Interface Error: Scanner cache does not contain any data. Please scan a book."
			return 1

		var/obj/item/book/B = scanner.cache

		if(B.unique)
			error_message = "Interface Error: Cached book is copy-protected."
			return 1

		B.SetName(input(usr, "Enter Book Title", "Title", B.name) as text|null)
		B.author = input(usr, "Enter Author Name", "Author", B.author) as text|null

		if(!B.author)
			B.author = "Anonymous"
		else if(lowertext(B.author) == "edgar allen poe" || lowertext(B.author) == "edgar allan poe")
			error_message = "User Error: Upload something original."
			return 1

		if(!B.title)
			B.title = "Untitled"

		var/choice = input(usr, "Upload [B.name] by [B.author] to the External Archive?") in list("Yes", "No")
		if(choice == "Yes")
			establish_old_db_connection()
			if(!dbcon_old.IsConnected())
				error_message = "Network Error: Connection to the Archive has been severed."
				return 1

			var/upload_category = input(usr, "Upload to which category?") in list("Fiction", "Non-Fiction", "Reference", "Religion")

			var/sqltitle = sanitizeSQL(B.name)
			var/sqlauthor = sanitizeSQL(B.author)
			var/sqlcontent = sanitizeSQL(B.dat)
			var/sqlcategory = sanitizeSQL(upload_category)
			var/DBQuery/query = dbcon_old.NewQuery("INSERT INTO library (author, title, content, category) VALUES ('[sqlauthor]', '[sqltitle]', '[sqlcontent]', '[sqlcategory]')")
			if(!query.Execute())
				to_chat(usr, query.ErrorMsg())
				error_message = "Network Error: Unable to upload to the Archive. Contact your system Administrator for assistance."
				return 1
			else
				log_and_message_admins("has uploaded the book titled [B.name], [length(B.dat)] signs")
				log_game("[usr.name]/[usr.key] has uploaded the book titled [B.name], [length(B.dat)] signs")
				alert("Upload Complete.")
			return 1

		return 0

	if(href_list["printbook"])
		if(!current_book)
			error_message = "Software Error: Unable to print; book not found."
			return 1

		//PRINT TO BINDER
		if(!nano_host())
			return 1
		for(var/d in GLOB.cardinal)
			var/obj/machinery/bookbinder/bndr = locate(/obj/machinery/bookbinder, get_step(nano_host(), d))
			if(bndr && bndr.anchored)
				var/obj/item/book/B = new(bndr.loc)
				B.SetName(current_book["title"])
				B.title = current_book["title"]
				B.author = current_book["author"]
				B.dat = current_book["content"]
				B.icon_state = "book[rand(1,7)]"
				B.desc = current_book["author"]+", "+current_book["title"]+", "+"USBN "+current_book["id"]
				bndr.visible_message("\The [bndr] whirs as it prints and binds a new book.")
				return 1

		//Regular printing
		print_text("<i>Author: [current_book["author"]]<br>USBN: [current_book["id"]]</i><br><h3>[current_book["title"]]</h3><br>[current_book["content"]]", usr)
		return 1
	if(href_list["sortby"])
		sort_by = href_list["sortby"]
		return 1
	if(href_list["reseterror"])
		if(error_message)
			current_book = null
			scanner = null
			sort_by = "id"
			error_message = ""
		return 1

/datum/nano_module/program/library/proc/view_book(id)
	if(current_book || isnull(id))
		return FALSE

	var/book_id = isnum(id) ? id : text2num("[id]")
	if(!isnum(book_id) || book_id <= 0)
		return FALSE
	book_id = round(book_id)

	var/sqlid = sanitizeSQL("[book_id]")
	establish_old_db_connection()
	if(!dbcon_old.IsConnected())
		error_message = "Network Error: Connection to the Archive has been severed."
		return TRUE

	var/DBQuery/query = dbcon_old.NewQuery("SELECT id, category, title, author, content FROM library WHERE id=[sqlid]")
	if(!query || !query.Execute())
		error_message = "Network Error: Unable to retrieve book from the Archive."
		return TRUE

	if(query.NextRow())
		current_book = list(
			"id" = query.item[1],
			"category" = query.item[2],
			"title" = query.item[3],
			"author" = query.item[4],
			"content" = query.item[5],
		)
		return TRUE

	error_message = "Archive Error: No book found with USBN [book_id]."
	return TRUE

/datum/nano_module/program/library/tgui_interact(mob/user, datum/tgui/ui)
	if(!user?.client)
		return
	if(!program?.computer?.on || !program.computer.host_status())
		return
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "NtosLibrary", "Library Program")
		ui.open()

/datum/nano_module/program/library/proc/normalize_sort_by(requested)
	var/static/list/allowed_sorts = list("id", "author", "title", "category")
	if(istext(requested) && (requested in allowed_sorts))
		return requested
	return "id"

/datum/nano_module/program/library/proc/can_continue_prompt(mob/user, datum/tgui/ui, datum/tgui_state/state)
	if(QDELETED(src) || !user || !program?.computer?.on || !program.computer.host_status())
		return FALSE
	if(ui && state && tgui_status(user, state) != STATUS_INTERACTIVE)
		return FALSE
	return TRUE

/datum/nano_module/program/library/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/list/data = get_ntos_header_data(user)
	sort_by = normalize_sort_by(sort_by)

	if(scanner && (QDELETED(scanner) || !scanner.anchored))
		scanner = null

	data["error"] = (istext(error_message) && length(error_message)) ? error_message : null
	data["current_book"] = null
	data["book_list"] = list()
	data["scanner"] = istype(scanner)
	data["sort_by"] = sort_by

	if(data["error"])
		return data

	if(islist(current_book))
		data["current_book"] = list(
			"id" = current_book["id"],
			"category" = current_book["category"],
			"title" = current_book["title"],
			"author" = current_book["author"],
			"content" = current_book["content"],
		)
		return data

	var/list/all_entries = list()
	establish_old_db_connection()
	if(!dbcon_old.IsConnected())
		error_message = "Unable to contact External Archive. Please contact your system administrator for assistance."
		data["error"] = error_message
		return data

	var/DBQuery/query = dbcon_old.NewQuery("SELECT id, author, title, category FROM library ORDER BY [sort_by]")
	if(query && query.Execute())
		while(query.NextRow())
			all_entries += list(list(
				"id" = query.item[1],
				"author" = query.item[2],
				"title" = query.item[3],
				"category" = query.item[4],
			))
	data["book_list"] = all_entries
	return data

/datum/nano_module/program/library/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return
	var/mob/user = ui?.user
	if(!user || !program?.computer?.on || !program.computer.host_status())
		return FALSE

	switch(action)
		if("viewbook")
			return view_book(params["id"])

		if("viewid")
			if(current_book)
				return FALSE
			var/picked_id = tgui_input_number(user, "Enter USBN:", "View Book by USBN", null, 9999999, 1)
			if(!can_continue_prompt(user, ui, state) || isnull(picked_id))
				return FALSE
			return view_book(picked_id)

		if("closebook")
			current_book = null
			return TRUE

		if("connectscanner")
			var/atom/origin = nano_host()
			if(!origin)
				return FALSE
			for(var/d in GLOB.cardinal)
				var/obj/machinery/libraryscanner/scn = locate(/obj/machinery/libraryscanner, get_step(origin, d))
				if(scn && scn.anchored)
					scanner = scn
					return TRUE
			to_chat(user, SPAN_WARNING("No anchored library scanner detected adjacent to this terminal."))
			return FALSE

		if("uploadbook")
			if(!scanner || QDELETED(scanner) || !scanner.anchored)
				scanner = null
				error_message = "Hardware Error: No scanner detected. Unable to access cache."
				return TRUE
			if(!scanner.cache)
				error_message = "Interface Error: Scanner cache does not contain any data. Please scan a book."
				return TRUE

			var/obj/item/book/B = scanner.cache
			if(B.unique)
				error_message = "Interface Error: Cached book is copy-protected."
				return TRUE

			var/new_title = tgui_input_text(user, "Enter Book Title", "Title", B.name)
			if(!can_continue_prompt(user, ui, state) || QDELETED(scanner) || !scanner.anchored || scanner.cache != B)
				return FALSE
			if(isnull(new_title))
				return FALSE

			var/new_author = tgui_input_text(user, "Enter Author Name", "Author", B.author)
			if(!can_continue_prompt(user, ui, state) || QDELETED(scanner) || !scanner.anchored || scanner.cache != B)
				return FALSE
			if(isnull(new_author))
				return FALSE

			if(!length(new_author))
				new_author = "Anonymous"
			else if(lowertext(new_author) == "edgar allen poe" || lowertext(new_author) == "edgar allan poe")
				error_message = "User Error: Upload something original."
				return TRUE

			if(!length(new_title))
				new_title = "Untitled"

			var/choice = tgui_alert(user, "Upload [new_title] by [new_author] to the External Archive?", "Upload Book", list("Yes", "No"))
			if(!can_continue_prompt(user, ui, state) || QDELETED(scanner) || !scanner.anchored || scanner.cache != B)
				return FALSE
			if(choice != "Yes")
				return FALSE

			var/upload_category = tgui_input_list(user, "Upload to which category?", "Book Category", list("Fiction", "Non-Fiction", "Reference", "Religion"))
			if(!can_continue_prompt(user, ui, state) || QDELETED(scanner) || !scanner.anchored || scanner.cache != B)
				return FALSE
			if(!upload_category)
				return FALSE

			establish_old_db_connection()
			if(!dbcon_old.IsConnected())
				error_message = "Network Error: Connection to the Archive has been severed."
				return TRUE

			B.SetName(new_title)
			B.title = new_title
			B.author = new_author

			var/sqltitle = sanitizeSQL(B.name)
			var/sqlauthor = sanitizeSQL(B.author)
			var/sqlcontent = sanitizeSQL(B.dat)
			var/sqlcategory = sanitizeSQL(upload_category)
			var/DBQuery/query = dbcon_old.NewQuery("INSERT INTO library (author, title, content, category) VALUES ('[sqlauthor]', '[sqltitle]', '[sqlcontent]', '[sqlcategory]')")
			if(!query || !query.Execute())
				if(query)
					to_chat(user, query.ErrorMsg())
				error_message = "Network Error: Unable to upload to the Archive. Contact your system Administrator for assistance."
				return TRUE

			log_and_message_admins("has uploaded the book titled [B.name], [length(B.dat)] signs")
			log_game("[user.name]/[user.key] has uploaded the book titled [B.name], [length(B.dat)] signs")
			to_chat(user, SPAN_NOTICE("Upload Complete."))
			return TRUE

		if("printbook")
			if(!islist(current_book))
				error_message = "Software Error: Unable to print; book not found."
				return TRUE
			var/atom/origin = nano_host()
			if(!origin)
				return FALSE
			for(var/d in GLOB.cardinal)
				var/obj/machinery/bookbinder/bndr = locate(/obj/machinery/bookbinder, get_step(origin, d))
				if(bndr && bndr.anchored)
					var/obj/item/book/B = new(bndr.loc)
					B.SetName(current_book["title"])
					B.title = current_book["title"]
					B.author = current_book["author"]
					B.dat = current_book["content"]
					B.icon_state = "book[rand(1,7)]"
					B.desc = "[current_book["author"]], [current_book["title"]], USBN [current_book["id"]]"
					bndr.visible_message("\The [bndr] whirs as it prints and binds a new book.")
					return TRUE

			print_text("<i>Author: [current_book["author"]]<br>USBN: [current_book["id"]]</i><br><h3>[current_book["title"]]</h3><br>[current_book["content"]]", user)
			return TRUE

		if("sortby")
			var/static/list/allowed_sorts = list("id", "author", "title", "category")
			var/requested = params["sort"]
			if(!istext(requested) || !(requested in allowed_sorts))
				return FALSE
			sort_by = requested
			return TRUE

		if("reseterror")
			current_book = null
			scanner = null
			sort_by = "id"
			error_message = ""
			return TRUE

	return FALSE
