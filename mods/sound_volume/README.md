
#### Список PRов:

- https://github.com/SierraBay/SierraBay12/pull/5278
<!--
  Ссылки на PRы, связанные с модом:
  - Создание
  - Большие изменения
-->

<!-- Название мода. Не важно на русском или на английском. -->
## Громкость звука

ID мода: SOUND_VOLUME
<!--
  Название модпака прописными буквами, СОЕДИНЁННЫМИ_ПОДЧЁРКИВАНИЕМ,
  которое ты будешь использовать для обозначения файлов.
-->

### Описание мода

Ползунки громкости для разных каналов. Порядок в группе (`sort_order`): музыка лобби, админская музыка, тревоги, оповещения, эмбиент, погода, инструменты, джукбоксы с бумбоксами и плеерами, музыка, залитая игроками (только Yes/No)

Где: Character Setup → Global, вкладка OOC → Sound Volume, вкладка Preferences → Sound Volume

Как работает:
- звуки на каналах идут через `sound_to_volume()`, ползунок выбирается по каналу;
- одиночные звуки без канала получают ползунок явно: `sound_to_volume(..., volume_type)` или `playsound(..., volume_type = ...)`, во втором случае проверяется и его Yes/No;
- sound token (джукбоксы, инструменты) масштабируются в `PrivUpdateListener()` по своему `preference`;
- все переключения Yes/No (окна, статпанель, верб Toggle Preference) проходят через `/client/proc/set_preference()`: там Yes при ползунке на 0 возвращает громкость по умолчанию и новая громкость применяется сразу.

«Play uploaded music» стоит в группе под джукбоксами, без ползунка (`slider = FALSE`, громкость берётся от ползунка джукбоксов). Она выключает треки, залитые игроками на кассеты, и в плеерах, и в джукбоксах. При No файл клиенту не отправляется. У кого была выключена удалённая «Play music players», у того выключается и она: плееры играли только залитые кассеты.
<!--
  Что он делает, что добавляет: что, куда, зачем и почему - всё здесь.
  А также любая полезная информация.
-->

### Изменения *кор кода*

- `code/game/sound.dm`: `/proc/playsound()` (аргумент `volume_type`), `/mob/proc/playsound_local()`, `/client/proc/playtitlemusic()`
- `code/game/machinery/alarm.dm`: `/obj/machinery/alarm/Process()` (воздушная тревога), `/obj/machinery/firealarm/proc/alarm()`
- `code/game/machinery/rotating_alarm.dm`: `/obj/machinery/rotating_alarm/proc/start_alarm_sound()`
- `code/game/gamemodes/endgame/nuclear_explosion/nuclear_explosion.dm`: `/datum/universal_state/nuclear_explosion/proc/start_cinematic_intro()`, `/datum/universal_state/nuclear_explosion/malf/start_cinematic_intro()` - сирена перед взрывом
- `code/controllers/subsystems/ticker.dm`: `/hook/roundstart/proc/PlayWelcomeSound()`
- `code/game/movietitles.dm`: `/client/proc/RollCredits()`
- `code/modules/admin/verbs/playsound.dm`: `/client/proc/play_sound()`
- `code/modules/client/preference_setup/global/05_settings.dm`: `/datum/category_item/player_setup_item/player_global/settings/content()`
- `code/modules/client/preferences_toggle.dm`: `/mob/Stat()`
- `code/modules/client/preference_setup/global/preferences.dm`: `/datum/client_preference/play_lobby_music/changed()`
- `code/modules/mob/living/life.dm`: `/mob/living/proc/handle_weather_ambience()`
- `code/modules/mob/new_player/new_player.dm`: `/mob/new_player/verb/next_lobby_track()`
- `code/modules/weather/weather_effects.dm`: `/obj/abstract/weather_system/proc/lightning_strike()`
- `code/procs/announce.dm`: `/datum/announcement/proc/Announce()`
- `code/datums/sound_player.dm`: `/datum/sound_token/proc/PrivUpdateListeners()` - позиция пересчитывается каждому слушателю (после громкости или паузы всем уходили координаты последнего), `/datum/sound_token/proc/PrivRemoveListener()` - слушатель убирается из `listener_status`
- `code/datums/observation/moved.dm`: `/singleton/observ/moved/unregister()` - передача движений от контейнера не снимается, пока у объекта есть другие подписчики (плеер в руках переставал следовать за несущим)
<!--
  Если вы редактировали какие-либо процедуры или переменные в кор коде,
  они должны быть указаны здесь.
  Нужно указать и файл, и процедуры/переменные.

  Изменений нет - напиши "Отсутствуют"
-->

### Оверрайды

- `mods/sound_volume/code/sound_token.dm`: `/datum/sound_token/proc/PrivUpdateListener()`, `/datum/sound_token/instrument/preference`
- `mods/sound_volume/code/sound_volume.dm`: `/client/proc/set_preference()`, `/datum/client_preference/play_admin_midis/changed()`, `/datum/client_preference/play_ambiance/changed()`
<!--
  Если ты добавлял новый модульный оверрайд, его нужно указать здесь.
  Здесь указываются оверрайды в твоём моде и папке `_master_files`

  Изменений нет - напиши "Отсутствуют"
-->

### Дефайны

- Отсутствуют
<!--
  Если требовалось добавить какие-либо дефайны, укажи файлы,
  в которые ты их добавил, а также перечисли имена.
  И то же самое, если ты используешь дефайны, определённые другим модом.

  Не используешь - напиши "Отсутствуют"
-->

### Используемые файлы, не содержащиеся в модпаке

- `mods/hallucination_overhaul/code/hallucinations_station.dm`: `send_fake_announcement()` - ползунок оповещений
- `mods/hallucination_overhaul/code/hallucinations_audio.dm`: `/datum/hallucination/facility_warning/fire_alarm/start()` - ползунок и настройка тревог
- `mods/weather/code/weather_turfs/_weather_core.dm`: `update_sound()` - проверка Play weather ambience
- `mods/music_player/code/music_player.dm`: плеер играет с настройкой `play_jukeboxes` и передаёт токену `uploaded` трека
- `mods/music_player/code/music_prefs.dm`: `/datum/sound_token/var/preference` и `PlayLoopingSound(..., preference)` (через него сигнал уровня тревоги получает настройку Play alarms); `play_jukeboxes` теперь и для плееров, `play_pmps` удалена, её No переносится в `/datum/client_preference/play_uploaded_music` (оверрайд `/datum/category_item/player_setup_item/player_global/settings/sanitize_preferences()`); `/datum/jukebox_track/var/uploaded`, `/datum/sound_token/var/uploaded`, `/datum/sound_token/proc/RecheckListener()` (им пользуется `update_tokens()`)
- `mods/music_player/code/subtypes_tape.dm`, `mods/music_player/code/music_writer.dm`: трек, залитый игроком, помечается `uploaded`
<!--
  Будь то немодульный файл или модульный файл, который не содержится в папке,
  принадлежащей этому конкретному моду, он должен быть упомянут здесь.
  Хорошими примерами являются иконки или звуки, которые используются одновременно
  несколькими модулями, или что-либо подобное.
-->

### Авторы:

GarryFlint
<!--
  Здесь находится твой никнейм
  Если работал совместно - никнеймы тех, кто помогал.
  В случае порта чего-либо должна быть ссылка на источник.
-->
