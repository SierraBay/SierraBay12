
#### Список PRов:

- https://github.com/SierraBay/SierraBay12/pull/1562
- https://github.com/SierraBay/SierraBay12/pull/1643
- https://github.com/SierraBay/SierraBay12/pull/1650
- https://github.com/SierraBay/SierraBay12/pull/1761
- https://github.com/SierraBay/SierraBay12/pull/1856
- https://github.com/SierraBay/SierraBay12/pull/2230
- https://github.com/SierraBay/SierraBay12/pull/2262
- https://github.com/SierraBay/SierraBay12/pull/4175
<!--
  Ссылки на PRы, связанные с модом:
  - Создание
  - Большие изменения
-->

<!-- Название мода. Не важно на русском или на английском. -->
## Предметы лодаута

ID мода: LOADOUT_ITEMS
<!--
  Название модпака прописными буквами, СОЕДИНЁННЫМИ_ПОДЧЁРКИВАНИЕМ,
  которое ты будешь использовать для обозначения файлов.
-->

### Описание мода

Модулярно добавленные в билд предметы для лодаута.
<!--
  Что он делает, что добавляет: что, куда, зачем и почему - всё здесь.
  А также любая полезная информация.
-->

### Изменения *кор кода*

- `code/controllers/subsystems/jobs.dm`:
  - `/datum/controller/subsystem/jobs/proc/equip_custom_loadout`
<!--
  Если вы редактировали какие-либо процедуры или переменные в кор коде,
  они должны быть указаны здесь.
  Нужно указать и файл, и процедуры/переменные.

  Изменений нет - напиши "Отсутствуют"
-->

### Оверрайды

- `mods/_master_files/code/modules/clothing/spacesuits/spacesuits.dm`:
  - `/obj/item/clothing/suit/space/var/valid_accessory_slots`
- `mods/loadout_items/code/head.dm`:
  - `/obj/item/clothing/head/iccgn/service/item_icons` - фикс смещения спрайта
<!--
  Если ты добавлял новый модульный оверрайд, его нужно указать здесь.
  Здесь указываются оверрайды в твоём моде и папке `_master_files`

  Изменений нет - напиши "Отсутствуют"
-->

### Дефайны

- `code/__defines/~mods/~master_defines.dm`:
  - `ACCESSORY_SLOT_OVER`
<!--
  Если требовалось добавить какие-либо дефайны, укажи файлы,
  в которые ты их добавил, а также перечисли имена.
  И то же самое, если ты используешь дефайны, определённые другим модом.

  Не используешь - напиши "Отсутствуют"
-->

### Используемые файлы, не содержащиеся в модпаке

- `maps\sierra\loadout\loadout_gloves.dm`
- `maps\torch\icons\obj\obj_accessories_solgov.dmi`
- `maps\torch\icons\mob\unathi\onmob_accessories_solgov_unathi.dmi`
- `maps\torch\icons\mob\onmob_accessories_solgov.dmi`
- `maps\torch\icons\obj\obj_under_solgov.dmi`
- `maps\torch\icons\mob\onmob_under_solgov.dmi`
- `maps\torch\icons\mob\unathi\onmob_under_solgov_unathi.dmi`
- `maps\sierra\icons\obj\clothing\obj_under.dmi`
- `maps\sierra\icons\mob\onmob\onmob_under.dmi`
- `maps\sierra\icons\obj\clothing\obj_suit.dmi`
- `maps\sierra\icons\mob\onmob\onmob_suit.dmi`

<!--
  Будь то немодульный файл или модульный файл, который не содержится в папке,
  принадлежащей этому конкретному моду, он должен быть упомянут здесь.
  Хорошими примерами являются иконки или звуки, которые используются одновременно
  несколькими модулями, или что-либо подобное.
-->

### Авторы:

- UEDHighCommand
- BrunoSamoyed (новый спрайт плаща)
- Часть предметов портирована с билда Aurora
- chichmuch (парик)
- Userbaza (порт с [SS220 Paradise](https://github.com/ss220-space/Paradise): федоры, чёрное пальто, тренчи с поясом, штаны с завышенной талией, бельё, сумка для одежды)
- Порт с [Sector Frontier 14](https://github.com/Lua-Frontier/sector-frontier-14-ds), спрайты CC-BY-SA 3.0:
  - Evgenimation, BrennNight (свитер-платье)
  - Hyenh (розовое кимоно, хакама, белое ги)
  - [tgstation](https://github.com/tgstation/tgstation) (бомберы varsity, из них NT, ГКК, ЦПСС и ВЛР перерисованы; одежда Tequila & Sunset и Kinema Motorwear)
  - [The World Server](https://github.com/GeneriedJenelle/The-World-Server-Redux) (викторианские пальто)
- Корпоративная форма, спрайты CC-BY-SA 3.0:
  - [VOREStation](https://github.com/VOREStation/VOREStation) (Vey-Med, Xion; Xynergy, Free Trade Union и Slate Sisters перекрашены)
  - [Aurora](https://github.com/Aurorastation/Aurora.3) (Einstein Engines)
  - Baystation12 (костюмы Gilthari и SIBI, халаты Vey-Med, Xion и Ward-Takahashi, перекрашены)
<!--
  Здесь находится твой никнейм
  Если работал совместно - никнеймы тех, кто помогал.
  В случае порта чего-либо должна быть ссылка на источник.
-->
