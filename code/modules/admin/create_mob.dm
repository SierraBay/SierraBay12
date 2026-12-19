var/global/create_mob_html = null
/datum/admins/proc/create_mob(mob/user)
	if (!create_mob_html)
		var/mobjs = null
		mobjs = jointext(typesof(/mob), ";")
		create_mob_html = file2text('html/create_object.html')
		create_mob_html = replacetext(create_mob_html, "null /* object types */", "\"[mobjs]\"")

	// [SIERRA-EDIT] - HREF_SECURITY
	var/html = replacetext(create_mob_html, "/* ref src */", "\ref[src]")
	html = replacetext(html, "/* href token */", HrefTokenFormField())
	show_browser(user, html, "window=create_mob;size=425x530")
	// [/SIERRA-EDIT]
