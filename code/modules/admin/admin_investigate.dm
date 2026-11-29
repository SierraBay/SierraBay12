//By Carnwennan

//This system was made as an alternative to all the in-game lists and variables used to log stuff in-game.
//lists and variables are great. However, they have several major flaws:
//Firstly, they use memory. TGstation has one of the highest memory usage of all the ss13 branches.
//Secondly, they are usually stored in an object. This means that they aren't centralised. It also means that
//the data is lost when the object is deleted! This is especially annoying for things like the singulo engine!
#define INVESTIGATE_DIR "data/investigate/"

//SYSTEM
/proc/investigate_subject2file(subject)
	var/static/list/valid_subjects = list("singulo", "telesci", "hallucinations", "images", "gravity")
	if(!(subject in valid_subjects))
		return
	return file("[INVESTIGATE_DIR][subject].html")

/hook/startup/proc/resetInvestigate()
	investigate_reset()
	return 1

/proc/investigate_reset()
	if(fdel(INVESTIGATE_DIR))	return 1
	return 0

/atom/proc/investigate_log(message, subject)
	if(!message)	return
	var/F = investigate_subject2file(subject)
	if(!F)	return
	// show_browser() passes a file through as-is, so the page carries its own header
	if(!fexists(F))
		to_file(F, "<!doctype html><meta charset=utf-8>")
	to_file(F, "<small>[time_stamp()] \ref[src] ([x],[y],[z])</small> || [html_encode("[src]")] [message]<br>")

//ADMINVERBS
// [SIERRA-EDIT] - HALLUCINATION_OVERHAUL - (Added hallucination investigation log category)
/client/proc/investigate_show( subject in list("hrefs","notes","singulo","telesci","hallucinations","images") ) // [SIERRA-EDIT] - PENCODE_IMAGES - added "images"
	set name = "Investigate"
	set category = "Admin"
	if(usr?.client != src || !check_rights(R_ADMIN|R_DEBUG, TRUE, src))
		return
	switch(subject)
		if("singulo", "telesci", "hallucinations", "images")			//general one-round-only stuff // [SIERRA-EDIT] - PENCODE_IMAGES - added "images"
			var/F = investigate_subject2file(subject)
			if(!F)
				to_chat(src, SPAN_WARNING("Error: admin_investigate: [INVESTIGATE_DIR][subject] is an invalid path or cannot be accessed."))
				return
			show_browser(src, F,"window=investigate[subject];size=800x300")

		if("hrefs")				//persistant logs and stuff
			if (GLOB.href_logfile)
				var/href_log = file2text(GLOB.href_logfile)
				show_browser(src, "<pre>[html_encode(href_log || "")]</pre>", "window=investigate[subject];size=800x300")
			else
				to_chat(src, SPAN_WARNING("Error: admin_investigate: Href Logging [config.log_hrefs ? "failed to start" : "is disabled"]."))
// [/SIERRA-EDIT] - HALLUCINATION_OVERHAUL
