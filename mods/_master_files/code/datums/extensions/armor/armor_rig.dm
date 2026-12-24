// Sealing supplies a fixed bio rating independently of the stored armor values.
/datum/extension/armor/rig/get_value(key)
	if(key == "bio" && sealed)
		return 100 * ce_get_heat_protection_mult()
	return ..()
