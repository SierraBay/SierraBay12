
/*****************************************
*
* FUNCTION AND VAR DECLARATIONS
*
******************************************/

//DEBUG STUFF
var escaper = encodeURIComponent || escape;
var decoder = decodeURIComponent || unescape;
window.onerror = function(msg, url, line, col, error) {
	if (document.location.href.indexOf("proc=debug") <= 0) {
		var extra = !col ? '' : ' | column: ' + col;
		extra += !error ? '' : ' | error: ' + error;
		extra += !navigator.userAgent ? '' : ' | user agent: ' + navigator.userAgent;
		var debugLine = 'Error: ' + msg + ' | url: ' + url + ' | line: ' + line + extra;
		window.location = '?_src_=chat&proc=debug&param[error]='+escaper(debugLine);
	}
	return true;
};

//Globals
window.status = 'Output';
var $messages, $subTheme, $subOptions, $subFont, $selectedSub, $contextMenu, $filterMessages, $last_message;
var opts = {
	//General
	'messageCount': 0, //A count...of messages...
	'messageLimit': (window.navigator.msSaveBlob ? 2053 : 20000), //A limit...for the messages...
	'scrollSnapTolerance': 10, //If within x pixels of bottom
	'clickTolerance': 10, //Keep focus if outside x pixels of mousedown position on mouseup
	'imageRetryDelay': 50, //how long between attempts to reload images (in ms)
	'imageRetryLimit': 50, //how many attempts should we make?
	'popups': 0, //Amount of popups opened ever
	'wasd': false, //Is the user in wasd mode?
	'priorChatHeight': 0, //Thing for height-resizing detection
	'restarting': false, //Is the round restarting?
	'iconsize': 12,

	//Options menu
	'selectedSubLoop': null, //Contains the interval loop for closing the selected sub menu
	'suppressSubClose': false, //Whether or not we should be hiding the selected sub menu
	'highlightTerms': [],
	'highlightLimit': 5,
	'highlightColor': '#FFFF00', //The color of the highlighted message
	'pingDisabled': false, //Has the user disabled the ping counter

	//Ping display
	'lastPang': 0, //Timestamp of the last response from the server.
	'pangLimit': 35000,
	'pingTime': 0, //Timestamp of when ping sent
	'pongTime': 0, //Timestamp of when ping received
	'noResponse': false, //Tracks the state of the previous ping request
	'noResponseCount': 0, //How many failed pings?

	//Clicks
	'mouseDownX': null,
	'mouseDownY': null,
	'preventFocus': false, //Prevents switching focus to the game window

	//Client Connection Data
	'clientDataLimit': 5,
	'clientData': [],

	'font': 'Arial',
	'messageCombining': true,
	'renderingWorkaround': false

};

function clamp(val, min, max) {
	return Math.max(min, Math.min(val, max))
}

//Polyfill for fucking date now because of course IE8 and below don't support it
if (!Date.now) {
	Date.now = function now() {
		return new Date().getTime();
	};
}
//Polyfill for trim() (IE8 and below)
if (typeof String.prototype.trim !== 'function') {
	String.prototype.trim = function () {
		return this.replace(/^\s+|\s+$/g, '');
	};
}

// Linkify the contents of a node, within its parent.
function linkify(parent, insertBefore, text) {
	var start = 0;
	var match;
	var regex = /(?:https?:\/\/|www\.)[^\s<>"'.]+\.[^\s<>"']*[-A-Za-z0-9+&@#\/%?=~_|$!:,.;()]/ig;
	while ((match = regex.exec(text)) !== null) {
		var href = match[0];
		if (!/^https?:\/\//i.test(match[0])) {
			href = "http://" + match[0];
		}
		if (!chatWebLink.test(href)) {
			continue;
		}
		parent.insertBefore(document.createTextNode(text.substring(start, match.index)), insertBefore);

		// add the link
		var link = document.createElement("a");
		link.href = href;
		link.textContent = match[0];
		parent.insertBefore(link, insertBefore);

		start = regex.lastIndex;
	}
	if (start !== 0) {
		// add the remaining text and remove the original text node
		parent.insertBefore(document.createTextNode(text.substring(start)), insertBefore);
		parent.removeChild(insertBefore);
	}
}

// Recursively linkify the children of a given node.
function linkify_node(node) {
	var children = node.childNodes;
	// work backwards to avoid the risk of looping forever on our own output
	for (var i = children.length - 1; i >= 0; --i) {
		var child = children[i];
		if (child.nodeType === 3) { // TEXT_NODE, including legacy IE without Node.
			// text is to be linkified
			linkify(node, child, child.nodeValue);
		} else if (child.nodeType === 1 && child.nodeName.toLowerCase() !== "a") {
			// do not linkify existing links
			linkify_node(child);
		}
	}
}

function byondDecode(message) {
	// Basically we url_encode twice server side so we can manually read the encoded version and actually do UTF-8.
	// The replace for + is because FOR SOME REASON, BYOND replaces spaces with a + instead of %20, and a plus with %2b.
	// Marvelous.
	message = message.replace(/\+/g, "%20");
	try {
		// This is a workaround for the above not always working when BYOND's shitty url encoding breaks. (byond bug id:2399401)
		if (decodeURIComponent) {
			message = decodeURIComponent(message);
		} else {
			throw new Error("Easiest way to trigger the fallback")
		}
	} catch (err) {
		message = unescape(message);
	}
	return message;
}

var chatTags = ' a b big blockquote br caption center code dd del div dl dt em font h1 h2 h3 h4 h5 h6 hr i img kbd li ol p pre s small span strike strong sub sup table tbody td th thead tr tt u ul wbr ';
var chatColor = /^(?:#?[0-9a-f]{3,8}|[a-z]{1,24}|rgba?\([0-9.% ,]+\))$/i;
var chatLength = /^\d{1,4}(?:\.\d{1,3})?(?:px|em|rem|%)?$/i;
var chatFont = /^[a-z0-9 ,"'-]{1,80}$/i;
var chatWebLink = /^https?:\/\/[^\s\\<>"'\x00-\x1f]+$/i;
var chatTopicLink = /^(?:byond:\/\/)?\?[^\s\\<>"'\x00-\x1f]+$/i;
var chatImage = /^(?:[a-z0-9_-][a-z0-9_.-]*\.(?:png|gif|jpe?g|webp)|data:image\/(?:png|gif|jpeg|webp);base64,[a-z0-9+/]+={0,2})$/i;
var chatEntities = {
	amp: '&',
	apos: "'",
	gt: '>',
	lt: '<',
	quot: '"',
	nbsp: '\u00a0',
	ensp: '\u2002',
	emsp: '\u2003',
	ndash: '\u2013',
	mdash: '\u2014',
	hellip: '\u2026'
};
var chatStyle = {
	color: chatColor,
	background: chatColor,
	'background-color': chatColor,
	'border-color': chatColor,
	'font-family': chatFont,
	'font-size': /^(?:\d{1,3}(?:\.\d{1,2})?(?:px|pt|em|rem|%)|x-small|small|medium|large|x-large)$/i,
	'font-style': /^(?:normal|italic|oblique)$/i,
	'font-weight': /^(?:normal|bold|[1-9]00)$/i,
	'line-height': chatLength,
	'text-align': /^(?:left|center|right|justify)$/i,
	'text-decoration': /^(?:none|underline|line-through|overline)$/i,
	'vertical-align': /^(?:baseline|middle|top|bottom|text-top|text-bottom)$/i,
	'white-space': /^(?:normal|nowrap|pre|pre-line|pre-wrap)$/i,
	width: chatLength,
	height: chatLength,
	'min-height': chatLength,
	'max-width': chatLength,
	'image-rendering': /^(?:auto|pixelated|crisp-edges)$/i,
	'-ms-interpolation-mode': /^(?:nearest-neighbor|bicubic)$/i
};

function sanitizeChatStyle(style) {
	var declarations = style.split(';');
	var result = [];
	for (var i = 0; i < declarations.length; i++) {
		var colon = declarations[i].indexOf(':');
		if (colon < 0) {
			continue;
		}
		var name = declarations[i].slice(0, colon).trim().toLowerCase();
		var value = declarations[i].slice(colon + 1).trim();
		if (Object.prototype.hasOwnProperty.call(chatStyle, name) && chatStyle[name].test(value)) {
			result.push(name + ':' + value);
		}
	}
	return result.join(';');
}

function sanitizeChatAttributes(tag, source) {
	var attributes = /(?:^|\s+)([a-z][a-z0-9_-]*)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>`]+))/ig;
	var attribute;
	var result = [];
	while ((attribute = attributes.exec(source)) !== null) {
		var name = attribute[1].toLowerCase();
		var value = attribute[2] || attribute[3] || attribute[4] || '';
		// Decode complete entities only, so literal URL query separators are preserved.
		value = value.replace(/&(?:#([0-9]+)|#x([0-9a-f]+)|([a-z][a-z0-9]+));/gi, function(entity, decimal, hex, named) {
			if (named) {
				var key = named.toLowerCase();
				return Object.prototype.hasOwnProperty.call(chatEntities, key) ? chatEntities[key] : entity;
			}
			var codepoint = decimal ? parseInt(decimal, 10) : parseInt(hex, 16);
			if (!codepoint || codepoint > 0x10ffff || (codepoint >= 0xd800 && codepoint <= 0xdfff)) {
				return '\ufffd';
			}
			if (codepoint <= 0xffff) {
				return String.fromCharCode(codepoint);
			}
			codepoint -= 0x10000;
			return String.fromCharCode(0xd800 + (codepoint >> 10), 0xdc00 + (codepoint & 0x3ff));
		});
		if (name === 'style') {
			value = sanitizeChatStyle(value);
			if (!value) {
				continue;
			}
		} else if (!(
			(name === 'href' && tag === 'a' && (chatWebLink.test(value) || chatTopicLink.test(value))) ||
			(name === 'src' && tag === 'img' && chatImage.test(value)) ||
			((name === 'width' || name === 'height') && /^(?:img|table|td|th)$/.test(tag) && chatLength.test(value)) ||
			(name === 'color' && tag === 'font' && chatColor.test(value)) ||
			(name === 'size' && tag === 'font' && /^[+-]?[1-7]$/.test(value)) ||
			(name === 'face' && tag === 'font' && chatFont.test(value)) ||
			((name === 'colspan' || name === 'rowspan') && /^(?:td|th)$/.test(tag) && /^[1-9]\d?$/.test(value)) ||
			(name === 'align' && /^(?:left|center|right|justify)$/.test(value)) ||
			(name === 'data-count' && /^\d+$/.test(value)) ||
			(name === 'class' && /^[a-z0-9_ -]{1,256}$/i.test(value)) ||
			name === 'title' || (name === 'alt' && tag === 'img')
		)) {
			continue;
		}
		result.push(' ' + name + '="' + value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;') + '"');
	}
	return result.join('');
}

function sanitizeChatMarkup(markup) {
	// Reconstruct from known tags before inserting anything into Trident or WebView2.
	// A detached HTML parser may still fetch resources while parsing an untrusted fragment.
	var tokens = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-z][a-z0-9]*)(?=[\s\/>])((?:[^<>"']|"[^"]*"|'[^']*')*)>|</ig;
	var result = [];
	var start = 0;
	var token;
	while ((token = tokens.exec(markup)) !== null) {
		result.push(markup.slice(start, token.index));
		if (token[2]) {
			var tag = token[2].toLowerCase();
			if (chatTags.indexOf(' ' + tag + ' ') !== -1) {
				result.push('<' + token[1] + tag + (token[1] ? '' : sanitizeChatAttributes(tag, token[3])) + '>');
			}
		} else if (token[0] === '<') {
			result.push('&lt;');
		}
		start = tokens.lastIndex;
	}
	result.push(markup.slice(start));
	return result.join('');
}

function isHighlightColor(color) {
	return /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6})$/i.test(color);
}

function highlightTextNodes(el, patterns) {
	// Walk backwards because replacing a text node can add several children.
	for (var i = el.childNodes.length - 1; i >= 0; i--) {
		var child = el.childNodes[i];
		if (child.nodeType === 1) {
			if (!/^(script|style|textarea|title)$/i.test(child.nodeName)) {
				highlightTextNodes(child, patterns);
			}
		} else if (child.nodeType === 3) {
			highlightTextNode(child, patterns);
		}
	}
}

function highlightTextNode(node, patterns) {
	var text = node.data;
	var words = /[^ ]+/g;
	var word;
	var fragment;
	var start = 0;

	while ((word = words.exec(text)) !== null) {
		// The first matching term takes precedence within each word.
		for (var i = 0; i < patterns.length; i++) {
			var pattern = patterns[i];
			pattern.lastIndex = 0;
			var match = pattern.exec(word[0]);
			if (!match) {
				continue;
			}
			if (!fragment) {
				fragment = document.createDocumentFragment();
			}
			do {
				var index = word.index + match.index;
				fragment.appendChild(document.createTextNode(text.substring(start, index)));
				var highlight = document.createElement('span');
				highlight.className = 'highlight';
				highlight.style.backgroundColor = opts.highlightColor;
				highlight.appendChild(document.createTextNode(match[0]));
				fragment.appendChild(highlight);
				start = index + match[0].length;
			} while ((match = pattern.exec(word[0])) !== null);
			break;
		}
	}

	if (fragment) {
		fragment.appendChild(document.createTextNode(text.substring(start)));
		node.parentNode.replaceChild(fragment, node);
	}
}

function highlightTerms(el) {
	var patterns = [];
	for (var i = 0; i < opts.highlightTerms.length; i++) {
		var term = opts.highlightTerms[i];
		if (term) {
			patterns.push(new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi'));
		}
	}
	if (patterns.length) {
		highlightTextNodes(el, patterns);
	}
}

function iconError(E) {
	var that = this;
	setTimeout(function() {
		var attempts = $(that).data('reload_attempts');
		if (typeof attempts === 'undefined' || !attempts) {
			attempts = 1;
		}
		if (attempts > opts.imageRetryLimit)
			return;
		var src = that.src;
		that.src = null;
		that.src = src+'#'+attempts;
		$(that).data('reload_attempts', ++attempts);
	}, opts.imageRetryDelay);
}

function updateIconsSize(html) {
	$(html).find(".icon").not('.text_tag').css({'height': opts.iconsize, 'width': opts.iconsize});
}

//Send a message to the client
function output(message, flag) {
	if (typeof message !== 'string') {
		return;
	}
	if (typeof flag === 'undefined') {
		flag = '';
	}

	if (flag !== 'internal')
		opts.lastPang = Date.now();

	var entry = document.createElement('div');
	entry.innerHTML = sanitizeChatMarkup(byondDecode(message).trim());

	//The behemoth of filter-code (for Admin message filters)
	//Note: This is proooobably hella inefficient
	var filteredOut = false;
	if (opts.hasOwnProperty('showMessagesFilters') && !opts.showMessagesFilters['All'].show) {
		//Get this filter type (defined by class on message)
		var messageHtml = $(entry).children(),
			messageClass = messageHtml.attr('class') || '',
			childClass = messageHtml.children().attr('class') || '';
		if (opts.hasOwnProperty('filterHideAll') && opts.filterHideAll) {
			if (messageClass.split(/\s+/).indexOf('internal') === -1) {
				filteredOut = 'All';
			}
		} else {
			//If the element or it's child have any classes
			if (messageClass || childClass) {
				var messageClasses = (messageClass + ' ' + childClass).trim().split(/\s+/);
				for (var i = 0; i < messageClasses.length; i++) { //Every class
					var thisClass = messageClasses[i];
					$.each(opts.showMessagesFilters, function(key, val) { //Every filter
						if (key !== 'All' && val.show === false && typeof val.match != 'undefined') {
							for (var i = 0; i < val.match.length; i++) {
								var matchClass = val.match[i];
								if (matchClass == thisClass) {
									filteredOut = key;
									break;
								}
							}
						}
						if (filteredOut) return false;
					});
					if (filteredOut) break;
				}
			} else {
				if (!opts.showMessagesFilters['Misc'].show) {
					filteredOut = 'Misc';
				}
			}
		}
	}

	//Stuff we do along with appending a message
	var atBottom = false;
	if (!filteredOut) {
		var bodyHeight = $('body').height();
		var messagesHeight = $messages.outerHeight();
		var scrollPos = $('body,html').scrollTop();

		//Should we snap the output to the bottom?
		if (bodyHeight + scrollPos >= messagesHeight - opts.scrollSnapTolerance) {
			atBottom = true;
			if ($('#newMessages').length) {
				$('#newMessages').remove();
			}
		//If not, put the new messages box in
		} else {
			if ($('#newMessages').length) {
				var messages = $('#newMessages .number').text();
				messages = parseInt(messages);
				messages++;
				$('#newMessages .number').text(messages);
				if (messages == 2) {
					$('#newMessages .messageWord').append('s');
				}
			} else {
				$messages.after('<a href="#" id="newMessages"><span class="number">1</span> new <span class="messageWord">message</span> <i class="icon-double-angle-down"></i></a>');
			}
		}
	}

	opts.messageCount++;

	//Pop the top message off if history limit reached
	if (opts.messageCount >= opts.messageLimit) {
		$messages.children('div.entry:first-child').remove();
		opts.messageCount--; //I guess the count should only ever equal the limit
	}

	// Create the element - if combining is off, we use it, and if it's on, we
	// might discard it bug need to check its text content. Some messages vary
	// only in HTML markup, have the same text content, and should combine.
	var trimmed_message = entry.textContent || entry.innerText || "";
	var to_linkify = $(entry).find(".linkify");
	for (var i = 0; i < to_linkify.length; ++i) {
		linkify_node(to_linkify[i]);
	}

	var handled = false;
	if (opts.messageCombining) {
		var lastmessages = $messages.children('div.entry:last-child').last();
		if (lastmessages.length && $last_message && $last_message == trimmed_message) {
			var badge = lastmessages.children('.r').last();
			if (badge.length) {
				badge = badge.detach();
				badge.text(parseInt(badge.text()) + 1);
			} else {
				badge = $('<span/>', {'class': 'r', 'text': 2});
			}
			if (entry.lastChild && entry.lastChild.nodeName.toLowerCase() === 'br') {
				entry.replaceChild(document.createTextNode('\u2002'), entry.lastChild);
			}
			lastmessages.empty();
			while (entry.firstChild) {
				lastmessages[0].appendChild(entry.firstChild);
			}
			lastmessages.append(badge);
			badge.animate({
				"font-size": "0.9em"
			}, 100, function() {
				badge.animate({
					"font-size": "0.7em"
				}, 100);
			});
			opts.messageCount--;
			handled = true;
		}
	}

	if (!handled) {
		//Actually append the message
		entry.className = 'entry';

		if (filteredOut) {
			entry.className += ' hidden';
			entry.setAttribute('data-filter', filteredOut);
		}


		$last_message = trimmed_message;
		$messages[0].appendChild(entry);

		updateIconsSize(entry);

		$(entry).find("img.icon").error(iconError);

		//Actually do the snap
		//Stuff we can do after the message shows can go here, in the interests of responsiveness
		if (opts.highlightTerms && opts.highlightTerms.length > 0) {
			highlightTerms(entry);
		}
	}

	if (!filteredOut && atBottom) {
		$('body,html').scrollTop($messages.outerHeight());
	}
}

function internalOutput(message, flag)
{
	output(escaper(message), flag)
}

//Runs a route within byond, client or server side. Consider this "ehjax" for byond.
function runByond(uri) {
	window.location = uri;
}

function setCookie(cname, cvalue, exdays) {
	cvalue = escaper(cvalue);
	var d = new Date();
	d.setTime(d.getTime() + (exdays*24*60*60*1000));
	var expires = 'expires='+d.toUTCString();
	document.cookie = cname + '=' + cvalue + '; ' + expires + "; path=/";
}

function getCookie(cname) {
	var name = cname + '=';
	var ca = document.cookie.split(';');
	for(var i=0; i < ca.length; i++) {
	var c = ca[i];
	while (c.charAt(0)==' ') c = c.substring(1);
		if (c.indexOf(name) === 0) {
			return decoder(c.substring(name.length,c.length));
		}
	}
	return '';
}

function rgbToHex(R,G,B) {return toHex(R)+toHex(G)+toHex(B);}
function toHex(n) {
	n = parseInt(n,10);
	if (isNaN(n)) return "00";
	n = Math.max(0,Math.min(n,255));
	return "0123456789ABCDEF".charAt((n-n%16)/16) + "0123456789ABCDEF".charAt(n%16);
}

function setTheme(theme) {
	if (theme === 'white') {
		document.getElementById("sheetofstyles").href = "browserOutput_white.css";
		runByond('?_src_=chat&proc=swaptolightmode');
	} else if (theme === 'dark') {
		document.getElementById("sheetofstyles").href = "browserOutput.css";
		runByond('?_src_=chat&proc=swaptodarkmode');
	}

	setCookie('theme', theme, 365);
	internalOutput('<span class="internal boldnshit">Set theme: '+theme+'</span>', 'internal');
}

function handleClientData(ckey, ip, compid) {
	//byond sends player info to here
	var currentData = {'ckey': ckey, 'ip': ip, 'compid': compid};
	if (opts.clientData && !$.isEmptyObject(opts.clientData)) {
		runByond('?_src_=chat&proc=analyzeClientData&param[cookie]='+JSON.stringify({'connData': opts.clientData}));

		for (var i = 0; i < opts.clientData.length; i++) {
			var saved = opts.clientData[i];
			if (currentData.ckey == saved.ckey && currentData.ip == saved.ip && currentData.compid == saved.compid) {
				return; //Record already exists
			}
		}
		//Lets make sure we obey our limit (can connect from server with higher limit)
		while (opts.clientData.length >= opts.clientDataLimit) {
			opts.clientData.shift();
		}
	} else {
		runByond('?_src_=chat&proc=analyzeClientData&param[cookie]=none');
	}

	//Update the cookie with current details
	opts.clientData.push(currentData);
	setCookie('connData', JSON.stringify(opts.clientData), 365);
}

//Server calls this on ehjax response
//Or, y'know, whenever really
function ehjaxCallback(data) {
	opts.lastPang = Date.now();
	if (data == 'softPang') {
		return;
	} else if (data == 'pang') {
		opts.pingCounter = 0; //reset
		opts.pingTime = Date.now();
		runByond('?_src_=chat&proc=ping');

	} else if (data == 'pong') {
		if (opts.pingDisabled) {return;}
		opts.pongTime = Date.now();
		var pingDuration = Math.ceil((opts.pongTime - opts.pingTime) / 2);
		$('#pingMs').text(pingDuration+'ms');
		pingDuration = Math.min(pingDuration, 255);
		var red = pingDuration;
		var green = 255 - pingDuration;
		var blue = 0;
		var hex = rgbToHex(red, green, blue);
		$('#pingDot').css('color', '#'+hex);

	} else if (data == 'roundrestart') {
		opts.restarting = true;
		internalOutput('<div class="connectionClosed internal restarting">The connection has been closed because the server is restarting. Please wait while you automatically reconnect.</div>', 'internal');
	} else {
		//Oh we're actually being sent data instead of an instruction
		var dataJ;
		try {
			dataJ = $.parseJSON(data);
		} catch (e) {
			//But...incorrect :sadtrombone:
			window.onerror('JSON: '+e+'. '+data, 'browserOutput.html', 327);
			return;
		}
		data = dataJ;

		if (data.clientData) {
			if (opts.restarting) {
				opts.restarting = false;
				$('.connectionClosed.restarting:not(.restored)').addClass('restored').text('The round restarted and you successfully reconnected!');
			}
			if (!data.clientData.ckey && !data.clientData.ip && !data.clientData.compid) {
				//TODO: Call shutdown perhaps
				return;
			} else {
				handleClientData(data.clientData.ckey, data.clientData.ip, data.clientData.compid);
			}
		}
	}
}

function createPopup(contents, width) {
	opts.popups++;
	$('body').append('<div class="popup" id="popup'+opts.popups+'" style="width: '+width+'px;">'+contents+' <a href="#" class="close"><i class="icon-remove"></i></a></div>');

	//Attach close popup event
	var $popup = $('#popup'+opts.popups);
	var height = $popup.outerHeight();
	$popup.css({'height': height+'px', 'margin': '-'+(height/2)+'px 0 0 -'+(width/2)+'px'});

	$popup.on('click', '.close', function(e) {
		e.preventDefault();
		$popup.remove();
	});
}

function toggleWasd(state) {
	opts.wasd = (state == 'on' ? true : false);
}

function subSlideUp() {
	$(this).removeClass('scroll');
	$(this).css('height', '');
}

function startSubLoop() {
	if (opts.selectedSubLoop) {
		clearInterval(opts.selectedSubLoop);
	}
	return setInterval(function() {
		if (!opts.suppressSubClose && $selectedSub.is(':visible')) {
			$selectedSub.slideUp('fast', subSlideUp);
			clearInterval(opts.selectedSubLoop);
		}
	}, 5000); //every 5 seconds
}

function handleToggleClick($sub, $toggle) {
	if ($selectedSub !== $sub && $selectedSub.is(':visible')) {
		$selectedSub.slideUp('fast', subSlideUp);
	}
	$selectedSub = $sub
	if ($selectedSub.is(':visible')) {
		$selectedSub.slideUp('fast', subSlideUp);
		clearInterval(opts.selectedSubLoop);
	} else {
		$selectedSub.slideDown('fast', function() {
			var windowHeight = $(window).height();
			var toggleHeight = $toggle.outerHeight();
			var priorSubHeight = $selectedSub.outerHeight();
			var newSubHeight = windowHeight - toggleHeight;
			$(this).height(newSubHeight);
			if (priorSubHeight > (windowHeight - toggleHeight)) {
				$(this).addClass('scroll');
			}
		});
		opts.selectedSubLoop = startSubLoop();
	}
}

function saveBlob(blob, fileName) {
	if (window.navigator.msSaveBlob) {
		window.navigator.msSaveBlob(blob, fileName);
		return;
	}
	return window.showSaveFilePicker({
		types: [{
			description: 'HTML',
			accept: {'text/html': ['.html']},
		}],
		suggestedName: fileName
	})
	.then(function(fileHandle) {
		return fileHandle.createWritable();
	})
	.then(function(writable) {
		return writable.write(blob)
			.then(function() {
				return writable;
			});
	})
	.then(function(writable) {
		return writable.close();
	});
}

/*****************************************
*
* DOM READY
*
******************************************/

if (typeof $ === 'undefined') {
	var div = document.getElementById('loading').childNodes[1];
	div += '<br><br>ERROR: Jquery did not load.';
}

$(function() {
	$messages = $('#messages');
	$subTheme = $('#subTheme');
	$subOptions = $('#subOptions');
	$subFont = $('#subFont');
	$selectedSub = $subOptions;

	//Hey look it's a controller loop!
	setInterval(function() {
		if (opts.lastPang + opts.pangLimit < Date.now() && !opts.restarting) { //Every pingLimit
				if (!opts.noResponse) { //Only actually append a message if the previous ping didn't also fail (to prevent spam)
					opts.noResponse = true;
					opts.noResponseCount++;
					internalOutput('<div class="connectionClosed internal" data-count="'+opts.noResponseCount+'">You are either AFK, experiencing lag or the connection has closed.</div>', 'internal');
				}
		} else if (opts.noResponse) { //Previous ping attempt failed ohno
				$('.connectionClosed[data-count="'+opts.noResponseCount+'"]:not(.restored)').addClass('restored').text('Your connection has been restored (probably)!');
				opts.noResponse = false;
		}
	}, 2000); //2 seconds


	/*****************************************
	*
	* LOAD SAVED CONFIG
	*
	******************************************/
	var savedConfig = {
		fontsize: getCookie('fontsize'),
		iconsize: getCookie('iconsize'),
		lineheight: getCookie('lineheight'),
		'spingDisabled': getCookie('pingdisabled'),
		'shighlightTerms': getCookie('highlightterms'),
		'shighlightColor': getCookie('highlightcolor'),
		'sfont': getCookie('font'),
		'smessagecombining': getCookie('messagecombining'),
		'srenderingWorkaround': getCookie('renderingWorkaround'),
		'stheme': getCookie('theme')
	};

	if (savedConfig.fontsize) {
		$messages.css('font-size', savedConfig.fontsize);
		internalOutput('<span class="internal boldnshit">Loaded font size setting of: '+savedConfig.fontsize+'</span>', 'internal');
	}
	if (savedConfig.iconsize) {
		opts.iconsize = savedConfig.iconsize;
		updateIconsSize($messages);
		internalOutput('<span class="internal boldnshit">Loaded icon size setting of: '+savedConfig.iconsize+'</span>', 'internal');
	}
	if (savedConfig.lineheight) {
		$("body").css('line-height', savedConfig.lineheight);
		internalOutput('<span class="internal boldnshit">Loaded line height setting of: '+savedConfig.lineheight+'</span>', 'internal');
	}
	if(savedConfig.stheme){
		setTheme(savedConfig.stheme);
	}
	if (savedConfig.spingDisabled) {
		if (savedConfig.spingDisabled == 'true') {
			opts.pingDisabled = true;
			$('#ping').hide();
		}
		internalOutput('<span class="internal boldnshit">Loaded ping display of: '+(opts.pingDisabled ? 'hidden' : 'visible')+'</span>', 'internal');
	}
	if (savedConfig.shighlightTerms) {
		var savedTerms;
		try {
			savedTerms = $.parseJSON(savedConfig.shighlightTerms);
		} catch (error) {
			savedTerms = [];
		}
		if ($.isArray(savedTerms)) {
			var actualTerms = [];
			for (var i = 0; i < opts.highlightLimit && i < savedTerms.length; i++) {
				if (typeof savedTerms[i] === 'string' && savedTerms[i]) {
					opts.highlightTerms[i] = savedTerms[i];
					actualTerms.push(savedTerms[i]);
				}
			}
			if (actualTerms.length) {
				var termsText = actualTerms.join(', ').replace(/&/g, '&amp;').replace(/</g, '&lt;');
				internalOutput('<span class="internal boldnshit">Loaded highlight strings of: ' + termsText + '</span>', 'internal');
			}
		}
	}
	if (isHighlightColor(savedConfig.shighlightColor)) {
		opts.highlightColor = savedConfig.shighlightColor;
		internalOutput('<span class="internal boldnshit">Loaded highlight color of: '+savedConfig.shighlightColor+'</span>', 'internal');
	}
	if (savedConfig.sfont) {
		$('body').css({'font-family': savedConfig.sfont});
		internalOutput('<span class="internal boldnshit">Loaded font: '+savedConfig.sfont+'</span>', 'internal');
	}

	if (savedConfig.smessagecombining) {
		if (savedConfig.smessagecombining == 'false') {
			opts.messageCombining = false;
		} else {
			opts.messageCombining = true;
		}
	}
	if (savedConfig.srenderingWorkaround == 'true') {
		opts.renderingWorkaround = false;
	} else if (savedConfig.srenderingWorkaround == 'false') {
		opts.renderingWorkaround = true;
	}
	$('body').toggleClass('renderingWorkaround', opts.renderingWorkaround);
	(function() {
		var dataCookie = getCookie('connData');
		if (dataCookie) {
			var dataJ;
			try {
				dataJ = $.parseJSON(dataCookie);
			} catch (e) {
				window.onerror('JSON '+e+'. '+dataCookie, 'browserOutput.html', 434);
				return;
			}
			opts.clientData = dataJ;
		}
	})();


	/*****************************************
	*
	* BASE CHAT OUTPUT EVENTS
	*
	******************************************/

	$('body').on('click', 'a', function(e) {
		e.preventDefault();
	});

	$('body').on('mousedown', function(e) {
		var $target = $(e.target);

		if ($contextMenu && opts.hasOwnProperty('contextMenuTarget') && opts.contextMenuTarget) {
			hideContextMenu();
			return false;
		}

		if ($target.is('a') || $target.parent('a').length || $target.is('input') || $target.is('textarea')) {
			opts.preventFocus = true;
		} else {
			opts.preventFocus = false;
			opts.mouseDownX = e.pageX;
			opts.mouseDownY = e.pageY;
		}
	});

	$messages.on('mousedown', function(e) {
		if ($selectedSub && $selectedSub.is(':visible')) {
			$selectedSub.slideUp('fast', subSlideUp);
			clearInterval(opts.selectedSubLoop);
		}
	});

	$('body').on('mouseup', function(e) {
		if (!opts.preventFocus &&
			(e.pageX >= opts.mouseDownX - opts.clickTolerance && e.pageX <= opts.mouseDownX + opts.clickTolerance) &&
			(e.pageY >= opts.mouseDownY - opts.clickTolerance && e.pageY <= opts.mouseDownY + opts.clickTolerance)
		) {
			opts.mouseDownX = null;
			opts.mouseDownY = null;
			runByond('byond://winset?mapwindow.map.focus=true');
		}
	});

	$messages.on('click', 'a', function(e) {
		e.preventDefault();
		var href = this.getAttribute('href') || '';
		if (chatTopicLink.test(href)) {
			$(this).addClass('visited');
			runByond(href);
		} else if (chatWebLink.test(href)) {
			$(this).addClass('visited');
			runByond('?action=openLink&link='+escaper(href));
		}
	});

	//Fuck everything about this event. Will look into alternatives.
	$('body').on('keydown', function(e) {
		if (e.target.nodeName == 'INPUT' || e.target.nodeName == 'TEXTAREA') {
			return;
		}

		if (e.ctrlKey || e.altKey || e.shiftKey) { //Band-aid "fix" for allowing ctrl+c copy paste etc. Needs a proper fix.
			return;
		}

		e.preventDefault()

		var k = e.which;
		// Hardcoded because else there would be no feedback message.
		if (k == 113) { // F2
			runByond('byond://winset?screenshot=auto');
			internalOutput('Screenshot taken', 'internal');
		}

		var c = "";
		switch (k) {
			case 8:
				c = 'BACK';
			case 9:
				c = 'TAB';
			case 13:
				c = 'ENTER';
			case 19:
				c = 'PAUSE';
			case 27:
				c = 'ESCAPE';
			case 33: // Page up
				c = 'NORTHEAST';
			case 34: // Page down
				c = 'SOUTHEAST';
			case 35: // End
				c = 'SOUTHWEST';
			case 36: // Home
				c = 'NORTHWEST';
			case 37:
				c = 'WEST';
			case 38:
				c = 'NORTH';
			case 39:
				c = 'EAST';
			case 40:
				c = 'SOUTH';
			case 45:
				c = 'INSERT';
			case 46:
				c = 'DELETE';
			case 93: // That weird thing to the right of alt gr.
				c = 'APPS';

			default:
				c = String.fromCharCode(k);
		}

		if (c.length == 0) {
			if (!e.shiftKey) {
				c = c.toLowerCase();
			}
			runByond('byond://winset?mapwindow.map.focus=true;mainwindow.input.text='+c);
			return false;
		} else {
			runByond('byond://winset?mapwindow.map.focus=true');
			return false;
		}
	});

	//Mildly hacky fix for scroll issues on mob change (interface gets resized sometimes, messing up snap-scroll)
	$(window).on('resize', function(e) {
		if ($(this).height() !== opts.priorChatHeight) {
			$('body,html').scrollTop($messages.outerHeight());
			opts.priorChatHeight = $(this).height();
		}
	});


	/*****************************************
	*
	* OPTIONS INTERFACE EVENTS
	*
	******************************************/

	$('body').on('click', '#newMessages', function(e) {
		var messagesHeight = $messages.outerHeight();
		$('body,html').scrollTop(messagesHeight);
		$('#newMessages').remove();
		runByond('byond://winset?mapwindow.map.focus=true');
	});

	$('#toggleOptions').click(function(e) {
		handleToggleClick($subOptions, $(this));
	});

	$('#toggleTheme').click(function(e) {
		handleToggleClick($subTheme, $(this));
	});

	$('#toggleFont').click(function(e) {
		handleToggleClick($subFont, $(this));
	});

	$('.sub, .toggle').mouseenter(function() {
		opts.suppressSubClose = true;
	});

	$('.sub, .toggle').mouseleave(function() {
		opts.suppressSubClose = false;
	});

	$('#setWhiteTheme').click(function() {
		setTheme('white');
		savedConfig.stheme = 'white';
	})

	$('#setDarkTheme').click(function() {
		setTheme('dark');
		savedConfig.stheme = 'dark';
	})

	$('#decreaseFont').click(function(e) {
		savedConfig.fontsize = Math.max(parseInt(savedConfig.fontsize || 13) - 1, 1) + 'px';
		$messages.css({'font-size': savedConfig.fontsize});
		setCookie('fontsize', savedConfig.fontsize, 365);
		internalOutput('<span class="internal boldnshit">Font size set to '+savedConfig.fontsize+'</span>', 'internal');
	});

	$('#increaseFont').click(function(e) {
		savedConfig.fontsize = (parseInt(savedConfig.fontsize || 13) + 1) + 'px';
		$messages.css({'font-size': savedConfig.fontsize});
		setCookie('fontsize', savedConfig.fontsize, 365);
		internalOutput('<span class="internal boldnshit">Font size set to '+savedConfig.fontsize+'</span>', 'internal');
	});

	$('#decreaseIcon').click(function(e) {
		savedConfig.iconsize = Math.max((parseInt(savedConfig.iconsize) || 12) - 1, 1);
		updateIconsSize($messages);
		setCookie('iconsize', savedConfig.iconsize, 365);
		opts.iconsize = savedConfig.iconsize;
		internalOutput('<span class="internal boldnshit">Icon size set to '+savedConfig.iconsize+'</span>', 'internal');
	})

	$('#increaseIcon').click(function(e) {
		savedConfig.iconsize = (parseInt(savedConfig.iconsize || 12) + 1);
		updateIconsSize($messages);
		setCookie('iconsize', savedConfig.iconsize, 365);
		opts.iconsize = savedConfig.iconsize;
		internalOutput('<span class="internal boldnshit">Icon size set to '+savedConfig.iconsize+'</span>', 'internal');
	})

	$('#decreaseLineHeight').click(function(e) {
		savedConfig.lineheight = Math.max(parseFloat(savedConfig.lineheight || 1.2) - 0.1, 0.1).toFixed(1);
		$("body").css({'line-height': savedConfig.lineheight});
		setCookie('lineheight', savedConfig.lineheight, 365);
		internalOutput('<span class="internal boldnshit">Line height set to '+savedConfig.lineheight+'</span>', 'internal');
	});

	$('#increaseLineHeight').click(function(e) {
		savedConfig.lineheight = (parseFloat(savedConfig.lineheight || 1.2) + 0.1).toFixed(1);
		$("body").css({'line-height': savedConfig.lineheight});
		setCookie('lineheight', savedConfig.lineheight, 365);
		internalOutput('<span class="internal boldnshit">Line height set to '+savedConfig.lineheight+'</span>', 'internal');
	});

	$('#togglePing').click(function(e) {
		if (opts.pingDisabled) {
			$('#ping').slideDown('fast');
			opts.pingDisabled = false;
		} else {
			$('#ping').slideUp('fast');
			opts.pingDisabled = true;
		}
		setCookie('pingdisabled', (opts.pingDisabled ? 'true' : 'false'), 365);
	});

	$('#saveLog').click(function(e) {
		// Requires IE 10+ to issue download commands. Just opening a popup
		// window will cause Ctrl+S to save a blank page, ignoring innerHTML.
		if (!window.Blob) {
			output('<span class="big red">This function is only supported on IE 10 and up. Upgrade if possible.</span>', 'internal');
			return;
		}

		$.ajax({
			type: 'GET',
			url: 'browserOutput_white.css',
			success: function(styleData) {
				var history = $messages[0].cloneNode(true);
				$(history).find('a[href]').each(function() {
					if (!chatWebLink.test(this.getAttribute('href'))) {
						this.removeAttribute('href');
					}
				});
				var blob = new Blob(['<!doctype html><head><meta charset="utf-8"><title>Chat Log</title><style>', styleData, '</style></head><body>', history.innerHTML, '</body>']);

				var fname = 'SS13 Chat Log';
				var date = new Date(), month = date.getMonth(), day = date.getDay(), hours = date.getHours(), mins = date.getMinutes(), secs = date.getSeconds();
				fname += ' ' + date.getFullYear() + '-' + (month < 10 ? '0' : '') + month + '-' + (day < 10 ? '0' : '') + day;
				fname += ' ' + (hours < 10 ? '0' : '') + hours + (mins < 10 ? '0' : '') + mins + (secs < 10 ? '0' : '') + secs;
				fname += '.html';

				saveBlob(blob, fname);
			}
		});
	});

	$('#highlightTerm').click(function(e) {
		if ($('.popup .highlightTerm').is(':visible')) {return;}
		var termInputs = '';
		for (var i = 0; i < opts.highlightLimit; i++) {
			termInputs += '<div><input type="text" name="highlightTermInput'+i+'" id="highlightTermInput'+i+'" class="highlightTermInput'+i+'" maxlength="255" /></div>';
		}
		var popupContent = '<div class="head">String Highlighting</div>' +
			'<div class="highlightPopup" id="highlightPopup">' +
				'<div>Choose up to '+opts.highlightLimit+' strings that will highlight the line when they appear in chat.</div>' +
				'<form id="highlightTermForm">' +
					termInputs +
					'<div><input type="text" name="highlightColor" id="highlightColor" class="highlightColor" maxlength="7" /></div>' +
					'<div><input type="submit" name="highlightTermSubmit" id="highlightTermSubmit" class="highlightTermSubmit" value="Save" /></div>' +
				'</form>' +
			'</div>';
		createPopup(popupContent, 250);
		var $popup = $('#popup'+opts.popups);
		for (var i = 0; i < opts.highlightLimit; i++) {
			$popup.find('#highlightTermInput'+i).val(opts.highlightTerms[i] || '');
		}
		$popup.find('#highlightColor').val(opts.highlightColor).css('background-color', opts.highlightColor);
	});

	$('body').on('keyup', '#highlightColor', function() {
		var color = $('#highlightColor').val();
		color = color.trim();
		if (!isHighlightColor(color)) return;
		$('#highlightColor').css('background-color', color);
	});

	$('body').on('submit', '#highlightTermForm', function(e) {
		e.preventDefault();

		var count = 0;
		while (count < opts.highlightLimit) {
			var term = $('#highlightTermInput'+count).val();
			if (term) {
				term = term.trim();
				if (term === '') {
					opts.highlightTerms[count] = null;
				} else {
					opts.highlightTerms[count] = term.toLowerCase();
				}
			} else {
				opts.highlightTerms[count] = null;
			}
			count++;
		}

		var color = $('#highlightColor').val();
		color = color.trim();
		if (!isHighlightColor(color)) {
			opts.highlightColor = '#FFFF00';
		} else {
			opts.highlightColor = color;
		}
		var $popup = $('#highlightPopup').closest('.popup');
		$popup.remove();

		setCookie('highlightterms', JSON.stringify(opts.highlightTerms), 365);
		setCookie('highlightcolor', opts.highlightColor, 365);
	});

	$('#clearMessages').click(function() {
		$messages.empty();
		opts.messageCount = 0;
	});

	$('#fontInputSpan').hover(function() {
		$('#fontInput').removeClass('hidden');
	}, function() {
		$('#fontInput').addClass('hidden');
	});

	$('#fontInput').change(function() {
		var newFont = $('#fontInput').val() || 'Verdana, sans-serif';
		$('body').css({'font-family': newFont});
		setCookie('font', newFont, 365);
		opts.font = newFont;
		internalOutput('<span class="internal boldnshit">Font set to: '+newFont+'</span>', 'internal');
	});

	$('#toggleCombine').click(function(e) {
		opts.messageCombining = !opts.messageCombining;
		setCookie('messagecombining', (opts.messageCombining ? 'true' : 'false'), 365);
	});

	$('#renderingWorkaround').click(function(e) {
		opts.renderingWorkaround = !opts.renderingWorkaround;
		$('body').toggleClass('renderingWorkaround', opts.renderingWorkaround);
		setCookie('renderingWorkaround', (opts.renderingWorkaround ? 'true' : 'false'), 36);
		internalOutput('<span class="internal boldnshit">WINE (Linux/macOS) rendering workaround set to '+opts.renderingWorkaround+'</span>', 'internal');
	});

	$('img.icon').error(iconError);




	/*****************************************
	*
	* KICK EVERYTHING OFF
	*
	******************************************/

	runByond('?_src_=chat&proc=doneLoading');
	if ($('#loading').is(':visible')) {
		$('#loading').remove();
	}
	$('#userBar').show();
	opts.priorChatHeight = $(window).height();
});
