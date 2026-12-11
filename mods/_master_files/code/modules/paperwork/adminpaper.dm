/obj/item/paper/admin
	/// Physical fax machine where a secure transmission was drafted.
	var/obj/machinery/photocopier/faxmachine/source_fax

/obj/item/paper/admin/adminbrowse()
	generateInteractions()
	return ..()

/// Check the destination and machine cooldown before modifying or closing the draft.
/obj/item/paper/admin/proc/prepare_fax_send(mob/user)
	if (!length(destinations))
		return FALSE
	if (source_fax && !source_fax.try_start_fax_send(user))
		return FALSE

	if (headerOn)
		info = header + info
	if (footerOn)
		info += footer
	updateinfolinks()
	close_browser(user, "window=[name]")
	return TRUE
