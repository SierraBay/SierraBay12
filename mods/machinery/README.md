
#### Список PRов:

- https://github.com/SierraBay/SierraBay12/pull/797
- https://github.com/SierraBay/SierraBay12/pull/1847
- https://github.com/SierraBay/SierraBay12/pull/5168
- https://github.com/SierraBay/SierraBay12/pull/5304
<!--
  Ссылки на PRы, связанные с модом:
  - Создание
  - Большие изменения
-->

<!-- Название мода. Не важно на русском или на английском. -->
## Машинерия

ID мода: MACHINERY
<!--
  Название модпака прописными буквами, СОЕДИНЁННЫМИ_ПОДЧЁРКИВАНИЕМ,
  которое ты будешь использовать для обозначения файлов.
-->

### Описание мода

Машина, что генерирует гравитацию на главном корабле карты. Добавляет ему провода и более знакомое игрокам Infinity Sierra поведение.

Электрохромные двери (windoor & glass airlock): поляризуются мотком кабеля. При закрытой панели ID задаётся мультитулом (`tint_id`), а провод снимается кусачками. При открытой панели мультитул и кусачки работают с проводами самого шлюза.

Телепортер пад и проектор: для сборки нужны блюспейс-кристаллы и детали. Эффекты взаимодействия с БОХом и емаг.

Блюспейс-силки не телепортируют людей с БОХом и ядерным диском. Можно емагнуть...
<!--
  Что он делает, что добавляет: что, куда, зачем и почему - всё здесь.
  А также любая полезная информация.
-->

### Изменения *кор кода*

- `code/datums/helper_datums/teleport.dm`: `/singleton/teleport/teleport_blacklist` (добавлен trash bag of holding)
- `code/game/machinery/teleporter/console.dm`: `/obj/machinery/computer/teleporter/set_target()` (шанс интерлюда зависит от дальности)
<!--
  Если вы редактировали какие-либо процедуры или переменные в кор коде,
  они должны быть указаны здесь.
  Нужно указать и файл, и процедуры/переменные.

  Изменений нет - напиши "Отсутствуют"
-->

### Оверрайды

- `mods/_master_files/code/modules/events/gravity.dm`:
  - `/datum/event/gravity/announceWhen`
  - `/datum/event/gravity/generator_tripped` (новая переменная)
  - `/datum/event/gravity/start()`
  - `/datum/event/gravity/announce()`
  - `/datum/event/gravity/end()`
- `mods/_master_files/code/modules/power/gravitygenerator.dm`:
  - `/obj/machinery/gravity_generator/use_power`
  - `/obj/machinery/gravity_generator/unacidable`
  - `/obj/machinery/gravity_generator/light_color`
  - `/obj/machinery/gravity_generator/ex_act()`
  - `/obj/machinery/gravity_generator/emp_act()`
  - `/obj/machinery/gravity_generator/bullet_act()`
- `mods/machinery/code/telepads.dm`:
  - `/obj/machinery/tele_pad/set_broken()`
  - `/obj/machinery/tele_pad/power_change()`
  - `/obj/machinery/tele_pad/emag_act()`
  - `/obj/machinery/tele_pad/try_teleport()`
  - `/obj/machinery/tele_projector/set_broken()`
  - `/obj/machinery/tele_projector/power_change()`
  - `/obj/machinery/computer/teleporter/set_active()`
  - `/obj/machinery/computer/teleporter/emag_act()`
  - `/obj/machinery/computer/teleporter/get_antag_interactions_info()`
- `mods/machinery/code/windoor_tint.dm`:
  - `/obj/machinery/door/polarized`, `tint_id`, `tinted`, `/obj/machinery/door/airlock/tint_glass`, `tint_mask` (новые переменные)
  - `/obj/machinery/door/set_density()`
  - `/obj/machinery/door/examine()`
  - `/obj/machinery/door/airlock/use_tool()`
  - `/obj/machinery/door/airlock/Destroy()`
  - `/obj/machinery/door/airlock/on_update_icon()`
  - `/obj/machinery/door/airlock/set_airlock_overlays()`
  - `/obj/machinery/door/window/set_airlock_overlays()`
  - `/obj/machinery/door/airlock/do_animate()`
  - `/obj/machinery/button/windowtint/activate()`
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

- Отсутствуют
<!--
  Будь то немодульный файл или модульный файл, который не содержится в папке,
  принадлежащей этому конкретному моду, он должен быть упомянут здесь.
  Хорошими примерами являются иконки или звуки, которые используются одновременно
  несколькими модулями, или что-либо подобное.
-->

### Авторы:

Сумасандаран Самалан Бабан
GarryFlint - Electrochromic doors
Userbaza - доработка телепорт-машинерии
<!--
  Здесь находится твой никнейм
  Если работал совместно - никнеймы тех, кто помогал.
  В случае порта чего-либо должна быть ссылка на источник.
-->
