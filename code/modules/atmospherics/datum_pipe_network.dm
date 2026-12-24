/datum/pipe_network
	var/static/next_network_id = 0 // [SIERRA-ADD]
	var/id = 0 // [SIERRA-ADD]
	var/list/datum/gas_mixture/gases = list() //All of the gas_mixtures continuously connected in this network
	var/volume = 0	//caches the total volume for atmos machines to use in gas calculations

	var/list/obj/machinery/atmospherics/normal_members = list()
	var/list/obj/machinery/atmospherics/portables_connector/connectors = list() // [SIERRA-ADD]
	var/list/datum/pipeline/line_members = list()
		//membership roster to go through for updates and what not
	var/list/leaks = list()
	var/update = 1
	var/reconcile_seq = 0 // [SIERRA-ADD] - Monotonic counter bumped on each reconcile_air() pass

/datum/pipe_network/New() // [SIERRA-ADD]
	id = ++next_network_id
	..()

/datum/pipe_network/Destroy()
	STOP_PROCESSING_PIPENET(src)
	for(var/datum/pipeline/line_member in line_members)
		line_member.network = null
	for(var/obj/machinery/atmospherics/normal_member in normal_members)
		normal_member.reassign_network(src, null)
	gases.Cut()  // Do not qdel the gases, we don't own them
	leaks.Cut()
	connectors.Cut() // [SIERRA-ADD]
	normal_members.Cut()
	line_members.Cut()
	return ..()

/datum/pipe_network/Process()
	//Equalize gases amongst pipe if called for
	if(update)
		update = 0
		reconcile_air() //equalize_gases(gases)

	//Give pipelines their process call for pressure checking and what not. Have to remove pressure checks for the time being as pipes don't radiate heat - Mport
	//for(var/datum/pipeline/line_member in line_members)
	//	line_member.process()

/datum/pipe_network/proc/build_network(obj/machinery/atmospherics/start_normal, obj/machinery/atmospherics/reference)
	//Purpose: Generate membership roster
	//Notes: Assuming that members will add themselves to appropriate roster in network_expand()

	if(!start_normal)
		qdel(src)
		return
	start_normal.network_expand(src, reference)

	update_network_gases()

	if((length(normal_members)>0)||(length(line_members)>0))
		START_PROCESSING_PIPENET(src)
		return 1
	qdel(src)

/datum/pipe_network/proc/merge(datum/pipe_network/giver)
	if(giver==src) return 0

	normal_members |= giver.normal_members

	line_members |= giver.line_members

	leaks |= giver.leaks

	for(var/obj/machinery/atmospherics/normal_member in giver.normal_members)
		normal_member.reassign_network(giver, src)

	for(var/datum/pipeline/line_member in giver.line_members)
		line_member.network = src

	update_network_gases()
	return 1

/datum/pipe_network/proc/update_network_gases()
	//Go through membership roster and make sure gases is up to date

	gases = list()
	connectors.Cut() // [SIERRA-ADD]
	volume = 0

	for(var/obj/machinery/atmospherics/normal_member in normal_members)
		if(istype(normal_member, /obj/machinery/atmospherics/portables_connector)) // [SIERRA-ADD]
			connectors += normal_member
		var/result = normal_member.return_network_air(src)
		if(result) gases += result

	for(var/datum/pipeline/line_member in line_members)
		gases += line_member.air

	for(var/datum/gas_mixture/air in gases)
		volume += air.volume

/datum/pipe_network/proc/reconcile_air()
	// [SIERRA-EDIT] - Skip counter/connector updates when nothing changed; iterate cached connectors only.
	if(!equalize_gases(gases))
		return
	reconcile_seq++
	for(var/obj/machinery/atmospherics/portables_connector/port as anything in connectors)
		var/obj/machinery/portable_atmospherics/device = port.connected_device
		if(!device || device.destroyed)
			continue
		if(istype(device, /obj/machinery/portable_atmospherics/canister))
			var/obj/machinery/portable_atmospherics/canister/canister = device
			canister.update_pressure_icon()
		if(device.air_contents.temperature > PHORON_MINIMUM_BURN_TEMPERATURE)
			device.wake_atmos_processing()
			port.on = 1
			START_PROCESSING_MACHINE(port, MACHINERY_PROCESS_SELF)
	// [/SIERRA-EDIT]
