/obj/item/device/holowarrant/show_content(mob/user, forceshow)
	if(!active)
		return
	var/warrant_type = active.fields["arrestsearch"]
	if(warrant_type != "arrest" && warrant_type != "search")
		return
	var/auth = active.fields["auth"]
	var/idauth = active.fields["idauth"]
	var/name_label = "Suspect Name"
	var/charges_label = "Charges"
	if(warrant_type == "search")
		name_label = "Suspect Name /<br>Location"
		charges_label = "Reason"
	var/access_row = ""
	if(warrant_type == "arrest")
		access_row = "<tr><th>Access authorized by</th><td class='[idauth == "Unauthorized" ? "bad" : "ok"]'>[idauth]</td></tr>"
	var/output = {"
		<HTML><HEAD><TITLE>[capitalize(warrant_type)] Warrant: [active.fields["namewarrant"]]</TITLE>
		<style>
			body {margin: 0; padding: 12px 14px; font-family: Verdana, sans-serif; font-size: 12px; color: #bfefff;
				background-color: #0b1a2b; background-image: repeating-linear-gradient(0deg, rgba(120, 220, 255, 0.05) 0px, rgba(120, 220, 255, 0.05) 1px, transparent 1px, transparent 3px);}
			.head {text-align: center; border-bottom: 1px solid #3f8fb5; padding-bottom: 8px;}
			.corp {font-size: 10px; letter-spacing: 4px; color: #7fc8e8;}
			.dept {font-size: 17px; font-weight: bold; color: #e6faff; text-shadow: 0 0 6px #3fb8ff;}
			.system {font-size: 10px; letter-spacing: 1px; color: #7fc8e8;}
			.juris {text-align: center; font-size: 11px; color: #8fb8cc; margin: 8px 0;}
			.nowrap {white-space: nowrap;}
			.stamp-wrap {text-align: center; margin: 10px 0;}
			.stamp {display: inline-block; white-space: nowrap; padding: 3px 12px; font-size: 13px; font-weight: bold; letter-spacing: 2px; border: 2px solid;}
			.arrest {color: #ff6b6b; border-color: #ff6b6b; text-shadow: 0 0 6px #ff3b3b;}
			.search {color: #ffc857; border-color: #ffc857; text-shadow: 0 0 6px #ffa600;}
			table {width: 100%; border-collapse: collapse; font-size: 13px;}
			th {text-align: left; font-weight: normal; color: #7fc8e8; width: 42%; vertical-align: middle; padding: 3px 6px 3px 0;}
			td {color: #e6faff; padding: 3px 0; vertical-align: middle;}
			tr {border-bottom: 1px dotted #24506a;}
			.gap td, .gap th {padding-top: 10px;}
			.ok {color: #6dffa8;}
			.bad {color: #ff6b6b;}
			.foot {margin-top: 12px; text-align: center; font-size: 10px; color: #5f8ea5;}
		</style></HEAD>
		<BODY>
		<div class='head'>
			<div class='corp'>[uppertext(GLOB.using_map.company_name)]</div>
			<div class='dept'>Asset Protection</div>
			<div class='system'>WARRANT TRACKER SYSTEM</div>
		</div>
		<div class='juris'>Issued in the jurisdiction of the [GLOB.using_map.company_name] in<br><span class='nowrap'>[GLOB.using_map.system_name]</span></div>
		<div class='stamp-wrap'><span class='stamp [warrant_type]'>[uppertext(warrant_type)] WARRANT</span></div>
		<table>
			<tr><th>[name_label]</th><td>[active.fields["namewarrant"]]</td></tr>
			<tr><th>Position</th><td>[active.fields["jobwarrant"]]</td></tr>
			<tr><th>[charges_label]</th><td>[active.fields["charges"]]</td></tr>
			<tr class='gap'><th>Authorized by</th><td class='[auth == "Unauthorized" ? "bad" : "ok"]'>[auth]</td></tr>
			[access_row]
		</table>
		<div class='foot'>[GLOB.using_map.station_name] &middot; Warrant #[active.uid]</div>
		</BODY></HTML>
	"}
	show_browser(user, output, "window=[warrant_type] warrant for [active.fields["namewarrant"]]")
