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
	var/list/data = host.initial_data(program)

	if(error_message)
		data["error"] = error_message
	else if(current_book)
		data["current_book"] = current_book
	else
		var/list/all_entries[0]
		establish_old_db_connection()
		if(!dbcon_old.IsConnected())
			error_message = "Unable to contact External Archive. Please contact your system administrator for assistance."
		else
			var/DBQuery/query = dbcon_old.NewQuery("SELECT id, author, title, category FROM library ORDER BY [sort_by]")
			query.Execute()

			while(query.NextRow())
				all_entries.Add(list(list(
				"id" = query.item[1],
				"author" = html_encode(html_decode(query.item[2])),
				"title" = html_encode(html_decode(query.item[3])),
				"category" = html_encode(query.item[4])
			)))
		data["book_list"] = all_entries
		data["scanner"] = istype(scanner)

	ui = SSnano.try_update_ui(user, src, ui_key, ui, data, force_open)
	if (!ui)
		ui = new(user, src, ui_key, "library.tmpl", "Library Program", 575, 700, state = state)
		ui.auto_update_layout = 1
		ui.set_initial_data(data)
		ui.open()

/datum/nano_module/program/library/Topic(href, href_list)
	if(..())
		return 1
	if(href_list["viewbook"])
		view_book(href_list["viewbook"])
		return 1
	if(href_list["viewid"])
		view_book(input("Enter USBN:") as text|null)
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

		var/title = sanitizeSafe(input(usr, "Enter Book Title", "Title", html_decode(B.name)) as text|null, MAX_NAME_LEN)
		var/author = sanitizeSafe(input(usr, "Enter Author Name", "Author", html_decode(B.author)) as text|null, MAX_NAME_LEN)

		if(!author)
			author = "Anonymous"
		else if(lowertext(author) == "edgar allen poe" || lowertext(author) == "edgar allan poe")
			error_message = "User Error: Upload something original."
			return 1

		if(!title)
			title = "Untitled"

		var/choice = input(usr, "Upload [html_decode(title)] by [html_decode(author)] to the External Archive?") in list("Yes", "No")
		if(choice == "Yes")
			establish_old_db_connection()
			if(!dbcon_old.IsConnected())
				error_message = "Network Error: Connection to the Archive has been severed."
				return 1

			var/list/categories = list("Fiction", "Non-Fiction", "Reference", "Religion")
			var/upload_category = input(usr, "Upload to which category?") as null|anything in categories
			if(!(upload_category in categories) || !can_still_topic() || QDELETED(B) || scanner?.cache != B || !scanner.anchored || !scanner.Adjacent(nano_host()))
				return 1
			var/sqltitle = dbcon_old.Quote(title)
			var/sqlauthor = dbcon_old.Quote(author)
			var/sqlcontent = dbcon_old.Quote(sanitize_stored_document(B.dat))
			var/sqlcategory = dbcon_old.Quote(upload_category)
			var/DBQuery/query = dbcon_old.NewQuery("INSERT INTO library (author, title, content, category) VALUES ([sqlauthor], [sqltitle], [sqlcontent], [sqlcategory])")
			if(!query.Execute())
				error_message = "Network Error: Unable to upload to the Archive. Contact your system Administrator for assistance."
				return 1
			else
				if(B.loc == scanner)
					B.SetName(title)
					B.title = title
					B.author = author
				log_and_message_admins("has uploaded the book titled [title], [length(B.dat)] signs")
				log_game("[usr.name]/[usr.key] has uploaded the book titled [title], [length(B.dat)] signs")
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
		var/requested_sort = href_list["sortby"]
		if(requested_sort in list("author", "title", "category", "id"))
			sort_by = requested_sort
		return 1
	if(href_list["reseterror"])
		if(error_message)
			current_book = null
			scanner = null
			sort_by = "id"
			error_message = ""
		return 1

/datum/nano_module/program/library/proc/view_book(id)
	var/static/regex/valid_book_id = regex(@"^[0-9]{1,10}$")
	if(current_book || !istext(id) || !valid_book_id.Find(id) || valid_book_id.match != id)
		return 0

	establish_old_db_connection()
	if(!dbcon_old.IsConnected())
		error_message = "Network Error: Connection to the Archive has been severed."
		return 1

	var/DBQuery/query = dbcon_old.NewQuery("SELECT id, category, title, author, content FROM library WHERE id=[id]")
	query.Execute()

	while(query.NextRow())
		current_book = list(
			"id" = query.item[1],
			"category" = html_encode(query.item[2]),
			"title" = html_encode(html_decode(query.item[3])),
			"author" = html_encode(html_decode(query.item[4])),
			"content" = sanitize_stored_document(query.item[5])
			)
		break
	return 1
