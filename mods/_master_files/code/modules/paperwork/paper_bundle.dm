#define MAX_PAPER_BUNDLE_PAGES 30

/obj/item/paper_bundle/insert_sheet_at(mob/user, index, obj/item/sheet)
	if (!can_add_pages(user, 1))
		return

	var/page_count = length(pages)
	. = ..()
	if (length(pages) > page_count)
		update_icon()

/obj/item/paper_bundle/proc/can_add_pages(mob/user, count)
	if (length(pages) + count <= MAX_PAPER_BUNDLE_PAGES)
		return TRUE
	USE_FEEDBACK_FAILURE("A paper bundle can hold at most [MAX_PAPER_BUNDLE_PAGES] pages.")
	return FALSE

/obj/item/paper_bundle/proc/merge_paper_bundle(obj/item/paper_bundle/bundle, mob/user)
	if (bundle == src || !can_add_pages(user, length(bundle.pages)))
		return

	for (var/obj/item/sheet as anything in bundle.pages)
		sheet.forceMove(src)
		sheet.add_fingerprint(user)
		pages.Add(sheet)

	to_chat(user, SPAN_NOTICE("You add \the [bundle.name] to [(name == "paper bundle") ? "the paper bundle" : name]."))
	qdel(bundle)
	update_icon()

#undef MAX_PAPER_BUNDLE_PAGES
