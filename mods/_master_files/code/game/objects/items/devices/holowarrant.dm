/obj/item/device/holowarrant/show_content(mob/user, forceshow)
	if(!active)
		return
	var/warrant_type = active.fields["arrestsearch"]
	if(warrant_type != "arrest" && warrant_type != "search")
		return
	var/is_search = warrant_type == "search"
	var/accent = is_search ? "#e3ad52" : "#e0636c"
	var/auth = active.fields["auth"]
	var/idauth = active.fields["idauth"]
	var/job = active.fields["jobwarrant"]
	var/job_suffix = (job && !(job in list("-", "N/A"))) ? "<span class='job'> - [job]</span>" : ""
	var/access_row = ""
	var/notice = ""
	if(is_search)
		notice = {"<div class='notice'>
			<p>This Warrant authorizes the Security Officer(s) bearing it to conduct a one-time lawful search of the Suspect's person, belongings and premises, or of the Department named above, for any items connected to the suspected offense, as part of an ongoing investigation.</p>
			<p>The Suspect and Department staff are expected to cooperate fully. Anyone who resists or obstructs the search, or attempts to flee, must be taken into custody immediately.</p>
			<p>All seized items must be logged and taken to Evidence.</p>
		</div>"}
	else
		access_row = "<div class='f'><span class='l'>Access authorized by</span><span[idauth == "Unauthorized" ? " class='bad'" : ""]>[idauth]</span></div>"
		notice = {"<div class='notice'>
			<p>This Warrant serves as authorization and notice for the arrest of the Suspect named above for the crime(s) listed. The Security Officer(s) bearing it are authorized by the Issuer to detain the Suspect and escort them to the Brig for processing.</p>
			<p>The Suspect is expected to comply with the Officers' instructions. Resisting arrest, attempting to flee or helping the Suspect to do so is a separate offense and may lead to the use of force.</p>
		</div>"}
	var/output = {"
		<HTML><HEAD><TITLE>[capitalize(warrant_type)] Warrant: [active.fields["namewarrant"]]</TITLE>
		<style>
			html, body {height: 100%;}
			body {margin: 0; font-family: Bahnschrift, 'Segoe UI', sans-serif; color: #e2eff6;
				background-color: #0b1520; background-image: repeating-linear-gradient(0deg, rgba(170, 215, 240, 0.035) 0 1px, transparent 1px 3px);}
			.win {position: relative; box-sizing: border-box; min-height: 100%; display: flex; flex-direction: column;}
			.strip {flex: none; height: 4px; background: repeating-linear-gradient(90deg, rgba(190, 228, 245, 0.4) 0 6px, transparent 6px 13px);}
			.logo {position: absolute; left: 50%; top: 50%; margin: -125px 0 0 -125px; opacity: 0.035;}
			.main {position: relative; padding: 14px 22px 12px; display: flex; flex-direction: column; gap: 12px;}
			.head {display: flex; justify-content: space-between; align-items: last baseline; gap: 16px; padding-bottom: 10px; border-bottom: 1px solid rgba(170, 215, 235, 0.3);}
			.hl {display: flex; flex-direction: column; min-width: 0;}
			.l {font-size: 12px; color: #93b4c4;}
			.org {line-height: 1.1; margin-bottom: 3px;}
			.title {font-size: 30px; font-weight: 600; line-height: 1; color: [accent];}
			.num {flex: none; font-size: 34px; font-weight: 300; line-height: 1;}
			.f {display: flex; flex-direction: column; gap: 2px; font-size: 15px; line-height: 1.3;}
			.grid {display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px 20px;}
			.name {font-size: 22px; font-weight: 600; line-height: 1.15;}
			.job {font-weight: 400;}
			.bad {color: #e0636c;}
			.notice {padding-top: 12px; border-top: 1px solid rgba(170, 215, 235, 0.22); display: flex; flex-direction: column; gap: 6px; font-size: 12px; line-height: 1.5; color: #c0d6e1;}
			.notice p {margin: 0;}
			.foot {position: relative; margin-top: auto; padding: 0 22px 10px; display: flex; justify-content: space-between; align-items: baseline; gap: 16px; font-size: 12px; color: #93b4c4;}
			.foot span:last-child {flex: none;}
		</style></HEAD>
		<BODY><div class='win'>
		<svg width="250" height="250" viewBox="0 0 132 132" class="logo" aria-hidden="true"><path d="M18 62 L31 13 H103 L109 33 M115 59 L125 80 L66 121 L22 89" fill="none" stroke="#cfe8f3" stroke-width="3.5"></path><circle cx="15" cy="76" r="8" fill="#cfe8f3"></circle><circle cx="112" cy="46" r="8.5" fill="#cfe8f3"></circle><g fill="#cfe8f3"><path d="M38.5 51.2 L46 62.2 V76 H38.5 Z"></path><path d="M39.3 50.5 H43 L60.4 76 H56.7 Z"></path><path d="M45.5 50.5 H49 L66.4 76 H62.9 Z"></path><path d="M58.6 50.5 H66.6 V74.1 L58.6 62.35 Z"></path><rect x="68.6" y="50.5" width="28.4" height="3.6"></rect><rect x="68.6" y="54.9" width="28.4" height="3.6"></rect><rect x="78.6" y="59.3" width="8" height="16.7"></rect></g></svg>
		<div class='strip'></div>
		<div class='main'>
			<div class='head'>
				<div class='hl'><span class='l org'>[GLOB.using_map.company_name] Asset Protection</span><span class='title'>[capitalize(warrant_type)] warrant</span></div>
				<span class='num'>#[active.uid]</span>
			</div>
			<div class='f'>
				<span class='l'>[is_search ? "Suspect name / location" : "Suspect name"]</span>
				<span class='name'>[active.fields["namewarrant"]][job_suffix]</span>
			</div>
			<div class='f'><span class='l'>[is_search ? "Reason" : "Charges"]</span><span>[active.fields["charges"]]</span></div>
			<div class='grid'>
				<div class='f'><span class='l'>Authorized by</span><span[auth == "Unauthorized" ? " class='bad'" : ""]>[auth]</span></div>
				[access_row]
			</div>
			[notice]
		</div>
		<div class='foot'><span>Jurisdiction: [GLOB.using_map.company_name], [GLOB.using_map.system_name]</span><span>[GLOB.using_map.station_name]</span></div>
		<div class='strip'></div>
		</div></BODY></HTML>
	"}
	show_browser(user, output, "window=holowarrant;size=655x633")
