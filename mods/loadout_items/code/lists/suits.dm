/datum/gear/suit/fancy_jackets
	display_name = "fancy jackets selection"
	path = /obj/item/clothing/suit

/datum/gear/suit/fancy_jackets/New()
	..()
	var/fancy_jackets = list()
	fancy_jackets += /obj/item/clothing/suit/storage/drive_jacket
	fancy_jackets += /obj/item/clothing/suit/storage/toggle/the_jacket
	fancy_jackets += /obj/item/clothing/suit/storage/brand_jacket
	fancy_jackets += /obj/item/clothing/suit/storage/brand_orange_jacket
	fancy_jackets += /obj/item/clothing/suit/storage/brand_rjacket
	fancy_jackets += /obj/item/clothing/suit/storage/hooded/faln_jacket
	fancy_jackets += /obj/item/clothing/suit/storage/leon_jacket
	fancy_jackets += /obj/item/clothing/suit/storage/toggle/longjacket
	fancy_jackets += /obj/item/clothing/suit/storage/tgbomber
	fancy_jackets += /obj/item/clothing/suit/storage/tequila_blazer
	fancy_jackets += /obj/item/clothing/suit/storage/kinema_bomber
	gear_tweaks += new/datum/gear_tweak/path/specified_types_list(fancy_jackets)

/datum/gear/suit/old_pullover
	display_name = "old pullover sweater"
	path = /obj/item/clothing/suit/storage/old_pullover

/datum/gear/suit/fancy_coats
	display_name = "coats selection"
	path = /obj/item/clothing/suit

/datum/gear/suit/fancy_coats/New()
	..()
	var/fancy_coats = list()
	fancy_coats += /obj/item/clothing/suit/storage/long_coat
	fancy_coats += /obj/item/clothing/suit/storage/gentlecoat
	fancy_coats += /obj/item/clothing/suit/storage/tailcoat
	fancy_coats += /obj/item/clothing/suit/storage/furcoat
	fancy_coats += /obj/item/clothing/suit/storage/furcoat/brown
	fancy_coats += /obj/item/clothing/suit/storage/piratecoat
	fancy_coats += /obj/item/clothing/suit/storage/jensencoat
	fancy_coats += /obj/item/clothing/suit/storage/toggle/blackcoat
	fancy_coats += /obj/item/clothing/suit/storage/belted_trenchcoat
	fancy_coats += /obj/item/clothing/suit/storage/belted_trenchcoat/brown
	fancy_coats += /obj/item/clothing/suit/storage/victorian_coat
	fancy_coats += /obj/item/clothing/suit/storage/victorian_coat/red
	gear_tweaks += new/datum/gear_tweak/path/specified_types_list(fancy_coats)

/datum/gear/suit/kimono
	display_name = "kimono selection"
	path = /obj/item/clothing/suit/storage/kimono

/datum/gear/suit/kimono/New()
	..()
	var/kim = list()
	kim += /obj/item/clothing/suit/storage/kimono
	kim += /obj/item/clothing/suit/storage/kimono/blue
	kim += /obj/item/clothing/suit/storage/kimono/red_short
	kim += /obj/item/clothing/suit/storage/kimono/black
	kim += /obj/item/clothing/suit/storage/kimono/pink
	gear_tweaks += new/datum/gear_tweak/path/specified_types_list(kim)

/datum/gear/suit/sierra_medcoat
	display_name = "medical suit selection"
	path = /obj/item/clothing/suit
	flags = GEAR_HAS_NO_CUSTOMIZATION

/datum/gear/suit/sierra_medcoat/New()
	..()
	var/medicoats = list()
	medicoats["first responder jacket"] = /obj/item/clothing/suit/storage/toggle/fr_jacket
	medicoats["first responder jacket (high-visibility)"] = /obj/item/clothing/suit/storage/toggle/fr_jacket/highvis
	medicoats["EMS jacket"] = /obj/item/clothing/suit/storage/toggle/fr_jacket/ems
	medicoats["surgical apron"] = /obj/item/clothing/suit/surgicalapron
	medicoats["medical jacket"] = /obj/item/clothing/suit/storage/toggle/fr_jacket/emrs
	gear_tweaks += new/datum/gear_tweak/path(medicoats)

//Aurora stuff
/datum/gear/suit/avalon_coats
	display_name = "avalon coats selection"
	path = /obj/item/clothing/suit/storage/dominia

/datum/gear/suit/avalon_coats/New()
	..()
	var/avalon_coats = list()
	avalon_coats["Avalon greatcoat"] = /obj/item/clothing/suit/storage/dominia
	avalon_coats["Avalon greatcoat (golden trim)"] = /obj/item/clothing/suit/storage/dominia/gold
	avalon_coats["Avalon greatcoat (black trim)"] = /obj/item/clothing/suit/storage/dominia/black
	avalon_coats["Avalon coat"] = /obj/item/clothing/suit/storage/dominia/coat
	avalon_coats["Avalon coat (golden trim)"] = /obj/item/clothing/suit/storage/dominia/coat/gold
	avalon_coats["Avalon coat (black trim)"] = /obj/item/clothing/suit/storage/dominia/coat/black
	avalon_coats["Avalon consular's greatcoat (black trim)"] = /obj/item/clothing/suit/storage/dominia/consular
	avalon_coats["Avalon consular's coat (black trim)"] = /obj/item/clothing/suit/storage/dominia/consular/coat
	avalon_coats["Avalon consular's greatcoat (red trim)"] = /obj/item/clothing/suit/storage/dominia/consular/red
	avalon_coats["Avalon consular's coat (red trim)"] = /obj/item/clothing/suit/storage/dominia/consular/coat/red
	gear_tweaks += new/datum/gear_tweak/path(avalon_coats)

/datum/gear/suit/blazer
	display_name = "blazer selection"
	path = /obj/item/clothing/suit/storage/toggle/color/blazer
	flags = GEAR_HAS_COLOR_SELECTION

/datum/gear/suit/blazer/New()
	. = ..()
	var/list/options = list()
	options["blazer"] = /obj/item/clothing/suit/storage/toggle/color/blazer
	options["long blazer"] = /obj/item/clothing/suit/storage/toggle/color/blazer/long
	gear_tweaks += new/datum/gear_tweak/path(options)

/datum/gear/suit/cyan_jacket
	display_name = "stylish cyan jacket"
	path = /obj/item/clothing/suit/storage/toggle/cyan_jacket

/datum/gear/suit/pink_jacket
	display_name = "black n pink jacket"
	path = /obj/item/clothing/suit/storage/toggle/pink_jacket

/datum/gear/suit/veryshort_jacket
	display_name = "very short jacket colour selection"
	path = /obj/item/clothing/suit/storage/veryshort_jacket

/datum/gear/suit/veryshort_jacket/New()
	..()
	var/jackets = list()
	jackets["short orange jacket"] = /obj/item/clothing/suit/storage/veryshort_jacket
	jackets["short turquoise jacket"] = /obj/item/clothing/suit/storage/veryshort_jacket/green
	gear_tweaks += new/datum/gear_tweak/path(jackets)

// Assamblee robes

/datum/gear/suit/asambleerobes
	display_name = "Robes selection"
	path = /obj/item/clothing/suit/storage/hooded/asamblee
	allowed_factions = list(FACTION_ASSAMBLEE)

/datum/gear/suit/asambleerobes/New()
	..()
	var/asarobes = list()
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/blackc
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/blackr
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/stargazer
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/red
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/gold
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/silver
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/gray
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/darkr
	asarobes += /obj/item/clothing/suit/storage/hooded/asamblee/femine
	gear_tweaks += new/datum/gear_tweak/path/specified_types_list(asarobes)

/datum/gear/suit/punk_jacket
	display_name = "leather jacket selection"
	path = /obj/item/clothing/suit/storage/punk_jacket

/datum/gear/suit/punk_jacket/New()
	..()
	var/punk_jacket = list()
	punk_jacket["classic leather jacket"] = /obj/item/clothing/suit/storage/punk_jacket
	punk_jacket["punk jacket"] = /obj/item/clothing/suit/storage/punk_jacket/edgy
	gear_tweaks += new/datum/gear_tweak/path(punk_jacket)

/datum/gear/suit/great_coat
	display_name = "coat, big, colorable"
	path = /obj/item/clothing/suit/storage/piratecoat/padless
	flags = GEAR_HAS_COLOR_SELECTION

/datum/gear/suit/varsity_jacket
	display_name = "varsity jacket selection"
	path = /obj/item/clothing/suit/storage/varsity_jacket
	flags = GEAR_HAS_TYPE_SELECTION
