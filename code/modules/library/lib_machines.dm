/* Library Machines
 *
 * Contains:
 *		Library Scanner
 *		Book Binder
 */

/*
 * Library Scanner
 */
/obj/machinery/libraryscanner
	name = "scanner"
	icon = 'icons/obj/library.dmi'
	icon_state = "bigscanner"
	anchored = TRUE
	density = TRUE
	var/obj/item/book/cache		// Last scanned book

/obj/machinery/libraryscanner/use_tool(obj/item/O, mob/living/user, list/click_params)
	if(istype(O, /obj/item/book))
		user.unEquip(O, src)
		return TRUE

	return ..()

/obj/machinery/libraryscanner/interface_interact(mob/user)
	interact(user)
	return TRUE

/obj/machinery/libraryscanner/interact(mob/user)
	tgui_interact(user)

/obj/machinery/libraryscanner/Topic(href, href_list)
	if(..())
		close_browser(usr, "window=scanner")
		onclose(usr, "scanner")
		return

	if(href_list["scan"])
		for(var/obj/item/book/B in contents)
			cache = B
			break
	if(href_list["clear"])
		cache = null
	if(href_list["eject"])
		for(var/obj/item/book/B in contents)
			B.dropInto(loc)
	src.add_fingerprint(usr)
	src.updateUsrDialog()

/*
 * Book binder
 */
/obj/machinery/bookbinder
	name = "Book Binder"
	icon = 'icons/obj/library.dmi'
	icon_state = "binder"
	anchored = TRUE
	density = TRUE
	var/binding

/obj/machinery/bookbinder/use_tool(obj/item/O, mob/living/user, list/click_params)
	if(istype(O, /obj/item/paper))
		if(!user.unEquip(O, src))
			return TRUE
		if (binding)
			to_chat(user, SPAN_WARNING("\The [src] is currently busy printing a book."))
			return TRUE

		user.visible_message(
			SPAN_NOTICE("\The [user] loads some paper into \the [src]."),
			SPAN_NOTICE("You load some paper into \the [src].")
		)
		visible_message(SPAN_NOTICE("\The [src] begins to hum as it warms up its printing drums."))
		binding = TRUE
		sleep(rand(200,400))
		visible_message(SPAN_NOTICE("\The [src] whirs as it prints and binds a new book."))
		binding = FALSE
		var/obj/item/book/B = new(loc)
		B.dat = O:info
		B.SetName("Print Job #" + "[rand(100, 999)]")
		B.icon_state = "book[rand(1,7)]"
		qdel(O)
		return TRUE

	return ..()

/obj/machinery/libraryscanner/tgui_state(mob/user)
	return GLOB.tgui_physical_state

/obj/machinery/libraryscanner/tgui_interact(mob/user, datum/tgui/ui)
	ui = SStgui.try_update_ui(user, src, ui)
	if(!ui)
		ui = new(user, src, "LibraryScanner", "Library Scanner")
		ui.open()

/obj/machinery/libraryscanner/tgui_data(mob/user, datum/tgui/ui, datum/tgui_state/state)
	var/obj/item/book/loaded = locate(/obj/item/book) in contents
	return list(
		"has_book" = !!loaded,
		"book_title" = loaded?.title,
		"has_cache" = !!cache,
		"cache_title" = cache?.title,
		"cache_author" = cache?.author,
	)

/obj/machinery/libraryscanner/tgui_act(action, list/params, datum/tgui/ui, datum/tgui_state/state)
	. = ..()
	if(.)
		return

	switch(action)
		if("scan")
			for(var/obj/item/book/B in contents)
				cache = B
				break
			add_fingerprint(ui.user)
			return TRUE
		if("clear")
			cache = null
			add_fingerprint(ui.user)
			return TRUE
		if("eject")
			for(var/obj/item/book/B in contents)
				B.dropInto(loc)
			add_fingerprint(ui.user)
			return TRUE
