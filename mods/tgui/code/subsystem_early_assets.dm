/// Initializes any assets that need to be loaded ASAP.
/// This houses early TGUI/asset metadata such as icon_ref_map, which may be loaded
/// before regular assets initialize.
SUBSYSTEM_DEF(early_assets)
	name = "Early Assets"
	init_order = SS_INIT_EARLY_ASSETS
	flags = SS_NO_FIRE

/datum/controller/subsystem/early_assets/Initialize(start_uptime)
	var/old_atom_init_stage
	if(SSatoms)
		old_atom_init_stage = SSatoms.atom_init_stage
		SSatoms.atom_init_stage = INITIALIZATION_INNEW_REGULAR

	for(var/datum/asset/asset_type as anything in typesof(/datum/asset))
		if(asset_type == initial(asset_type._abstract) || is_abstract(asset_type))
			continue
		if(!initial(asset_type.early))
			continue

		if(!load_asset_datum(asset_type))
			stack_trace("Could not initialize early asset [asset_type]!")

		CHECK_TICK

	if(SSatoms)
		SSatoms.atom_init_stage = old_atom_init_stage
	return
