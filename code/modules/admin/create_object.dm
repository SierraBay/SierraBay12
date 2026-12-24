var/global/create_object_html = null

/datum/admins/proc/create_object(mob/user)
	if (!create_object_html)
		var/objectjs = null
		objectjs = jointext(typesof(/obj), ";")
		create_object_html = file2text('html/create_object.html')
		create_object_html = replacetext(create_object_html, "null /* object types */", "\"[objectjs]\"")

	// [SIERRA-EDIT] - HREF_SECURITY
	var/html = replacetext(create_object_html, "/* ref src */", "\ref[src]")
	html = replacetext(html, "/* href token */", HrefTokenFormField())
	show_browser(user, html, "window=create_object;size=425x530")
	// [/SIERRA-EDIT]
