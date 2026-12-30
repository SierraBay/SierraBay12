/// Max length for Modal Input
#define TGUI_MODAL_INPUT_MAX_LENGTH 1024
/// Max length for Modal Input for names
#define TGUI_MODAL_INPUT_MAX_LENGTH_NAME 64 // Names for generally anything don't go past 32, let alone 64.

#define TGUI_MODAL_OPEN 1
#define TGUI_MODAL_DELEGATE 2
#define TGUI_MODAL_ANSWER 3
#define TGUI_MODAL_CLOSE 4

/// Maximum number of windows that can be suspended/reused
#define TGUI_WINDOW_SOFT_LIMIT 5
/// Maximum number of open windows
#define TGUI_WINDOW_HARD_LIMIT 9

/// Maximum ping timeout allowed to detect zombie windows
#define TGUI_PING_TIMEOUT (4 SECONDS)
/// Used for rate-limiting to prevent DoS by excessively refreshing a TGUI window
#define TGUI_REFRESH_FULL_UPDATE_COOLDOWN (1 SECONDS)

/// Window does not exist
#define TGUI_WINDOW_CLOSED 0
/// Window was just opened, but is still not ready to be sent data
#define TGUI_WINDOW_LOADING 1
/// Window is free and ready to receive data
#define TGUI_WINDOW_READY 2

/// Bounds for acknowledged client-to-server action chunks.
#define TGUI_PAYLOAD_CHUNK_SIZE 1024
#define TGUI_PAYLOAD_QUEUE_LIMIT 4
#define TGUI_PAYLOAD_TIMEOUT (10 SECONDS)

/// Get a window id based on the provided pool index
#define TGUI_WINDOW_ID(index) "tgui-window-[index]"
/// Get a pool index of the provided window id
#define TGUI_WINDOW_INDEX(window_id) text2num(copytext(window_id, 13))

/// Creates a message packet for sending via output()
// This is {"type":type,"payload":payload}, but pre-encoded. This is much faster
// than doing it the normal way.
// To ensure this is correct, this is unit tested in tgui_create_message.
#define TGUI_CREATE_MESSAGE(type, payload) TGUI_CREATE_MESSAGE_JSON(type, json_encode(payload))
#define TGUI_CREATE_MESSAGE_JSON(type, payload_json) ( \
	"%7b%22type%22%3a%22[type]%22%2c%22payload%22%3a[url_encode(payload_json)]%7d" \
)

/// Standard super() call to make sure that the ui_act is sane
#define UI_ACT_CHECK \
	if(..()) {return TRUE}

/// Standard super() call to make sure that the ui_act is sane
/// Except do not trigger the action in the overriden ui_act of parent
#define UI_ACT_CHECK_NO_ACTION \
	if(..(null, null)) {return TRUE}

// [SIERRA-ADD] - TGUI - Per-client asset delivery modes (monotone fallback order).
#define ASSET_DELIVERY_PRIMARY 0
#define ASSET_DELIVERY_MIRROR 1
#define ASSET_DELIVERY_LOCAL 2
// [/SIERRA-ADD]

// Sierra subsystem ordering and reference spelling.
#define TGUI_REF(D) "\ref[D]"
#define SS_INIT_ASSETS SS_INIT_EARLY
#define FIRE_PRIORITY_TGUI 750
