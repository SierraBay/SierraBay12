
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

Ползунки громкости для разных каналов: админская музыка, эмбиент, погода, оповещения, джукбоксы с бумбоксами и плеерами, инструменты

Где: Character Setup → Global, вкладка OOC → Sound Volume, вкладка Preferences → Sound Volume

Как работает:
- звуки на каналах идут через `sound_to_volume()`, ползунок выбирается по каналу;
- одиночные звуки без канала получают ползунок явно;
- sound token (джукбоксы, инструменты) масштабируются в `PrivUpdateListener()` по своему `preference`.
<!--
  Что он делает, что добавляет: что, куда, зачем и почему - всё здесь.
  А также любая полезная информация.
-->

### Изменения *кор кода*

- `code/game/sound.dm`: `/proc/playsound()`, `/mob/proc/playsound_local()`, `/client/proc/playtitlemusic()`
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
<!--
  Если вы редактировали какие-либо процедуры или переменные в кор коде,
  они должны быть указаны здесь.
  Нужно указать и файл, и процедуры/переменные.

  Изменений нет - напиши "Отсутствуют"
-->

### Оверрайды

- `mods/sound_volume/code/sound_token.dm`: `/datum/sound_token/proc/PrivUpdateListener()`, `/datum/sound_token/instrument/preference`
- `mods/sound_volume/code/stat_panel.dm`: `/stat_client_preference/Click()`
- `mods/sound_volume/code/sound_volume.dm`: `/datum/client_preference/proc/changed()`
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
- `mods/weather/code/weather_turfs/_weather_core.dm`: `update_sound()` - проверка Play weather ambience
- `mods/music_player/code/music_player.dm`: плеер играет с настройкой `play_jukeboxes`
- `mods/music_player/code/music_prefs.dm`: `/datum/sound_token/var/preference`, `play_jukeboxes`; `play_pmps` удалена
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
