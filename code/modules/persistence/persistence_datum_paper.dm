/datum/persistent/paper
	name = "paper"
	entries_expire_at = 50
	has_admin_data = TRUE
	var/paper_type = /obj/item/paper
	var/requires_noticeboard = TRUE

/datum/persistent/paper/CheckTurfContents(turf/T, list/tokens)
	if(requires_noticeboard && !(locate(/obj/structure/noticeboard) in T))
		new /obj/structure/noticeboard(T)
	. = ..()

/datum/persistent/paper/CreateEntryInstance(turf/creating, list/tokens)
	var/obj/structure/noticeboard/board = locate() in creating
	if(requires_noticeboard && LAZYLEN(board.notices) >= board.max_notices)
		return
	var/obj/item/paper/paper = new paper_type(creating)
	var/title = tokens["title"]
	title = istext(title) ? sanitizeSafe(html_decode(title), max_length = 0) : null
	paper.set_content(sanitize_stored_document(tokens["message"]), title, parse_pencode = FALSE)
	paper.last_modified_ckey = ckey(tokens["author"])
	if(requires_noticeboard)
		board.add_paper(paper)
	SSpersistence.track_value(paper, type)
	return paper

/datum/persistent/paper/GetEntryAge(atom/entry)
	var/obj/item/paper/paper = entry
	return paper.age

/datum/persistent/paper/CompileEntry(atom/entry, write_file)
	. = ..()
	var/obj/item/paper/paper = entry
	.["author"] =  paper.last_modified_ckey || "unknown"
	.["message"] = paper.info || ""
	.["title"] =   paper.name || "paper"

/datum/persistent/paper/GetAdminDataStringFor(thing, can_modify, mob/user)
	var/obj/item/paper/paper = thing
	var/color = sanitize_hexcolor(paper.color, "#ffffff")
	var/name = html_encode(html_decode(paper.name))
	var/author = html_encode(paper.last_modified_ckey)
	if(can_modify)
		. = "<td style='background-color:[color]'>[paper.info]</td><td>[name]</td><td>[author]</td><td><a href='byond://?src=\ref[src];caller=\ref[user];remove_entry=\ref[thing]'>Destroy</a></td>"
	else
		. = "<td colspan='2' style='background-color:[color]'>[paper.info]</td><td>[name]</td><td>[author]</td>"

/datum/persistent/paper/RemoveValue(atom/value)
	var/obj/structure/noticeboard/board = value.loc
	if(istype(board))
		board.remove_paper(value)
	qdel(value)
