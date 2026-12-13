/obj/machinery/libraryscanner/interact(mob/user)
	tgui_interact(user)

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
