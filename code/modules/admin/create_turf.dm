var/global/create_turf_html = null
/datum/admins/proc/create_turf(mob/user)
	if (!create_turf_html)
		var/turfjs = null
		turfjs = jointext(typesof(/turf), ";")
		create_turf_html = file2text('html/create_object.html')
		create_turf_html = replacetext(create_turf_html, "null /* object types */", "\"[turfjs]\"")

	// [SIERRA-EDIT] - HREF_SECURITY
	var/html = replacetext(create_turf_html, "/* ref src */", "\ref[src]")
	html = replacetext(html, "/* href token */", HrefTokenFormField())
	show_browser(user, html, "window=create_turf;size=425x530")
	// [/SIERRA-EDIT]
