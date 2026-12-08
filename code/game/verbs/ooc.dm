// [SIERRA-EDIT] - SSINPUT
// /client/verb/ooc(message as text) // SIERRA-EDIT - ORIGINAL
/client/verb/ooc(message = "" as text)
// [/SIERRA-EDIT]
	set name = "OOC"
	set category = "OOC"

	// [SIERRA-ADD]
	if(!message)
		message = input(mob, "", "ooc \"text\"") as text|null
	// [/SIERRA-ADD]
	sanitize_and_communicate(/singleton/communication_channel/ooc, src, message)

// [SIERRA-EDIT] - SSINPUT
// /client/verb/looc(message as text) // SIERRA-EDIT - ORIGINAL
/client/verb/looc(message = "" as text)
// [/SIERRA-EDIT]
	set name = "LOOC"
	set desc = "Local OOC, seen only by those in view. Remember: Just because you see someone that doesn't mean they see you."
	set category = "OOC"

	// [SIERRA-ADD]
	if(!message)
		message = input(mob, "", "looc \"text\"") as text|null
	// [/SIERRA-ADD]
	sanitize_and_communicate(/singleton/communication_channel/ooc/looc, src, message)
