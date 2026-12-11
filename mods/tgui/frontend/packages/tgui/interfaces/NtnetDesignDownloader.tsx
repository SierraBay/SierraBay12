import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  Input,
  NoticeBox,
  ProgressBar,
  Section,
  Stack,
  Tabs,
} from 'tgui-core/components';
import { BooleanLike } from 'tgui-core/react';

import { useBackend } from '../backend';
import { NTOSData, NtosWindow } from '../layouts/NtosWindow';

type DesignEntry = {
  design_ref: string;
  name: string;
  desc: string | null;
  size: number;
  banned: BooleanLike;
};

type QueuedDownload = {
  path: string;
  name: string;
};

type NtnetDesignDownloaderData = NTOSData & {
  backdoor_access?: BooleanLike;
  server_online: BooleanLike;
  error: string | null;
  downloadname: string | null;
  downloadsize: number;
  downloadspeed: number;
  downloadcompletion: number;
  disk_size: number;
  disk_used: number;
  show_desc_menu: BooleanLike;
  search_query: string;
  all_categories: string[];
  selected_category: string | null;
  possible_designs: DesignEntry[];
  downloads_queue: QueuedDownload[];
};

const rowDivider =
  '1px solid color-mix(in srgb, currentColor 10%, transparent)';
const fileSizeStyle = {
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
} as const;
const nameStyle = { overflowWrap: 'anywhere' } as const;

export const NtnetDesignDownloader = () => {
  const { act, data } = useBackend<NtnetDesignDownloaderData>();
  const {
    server_online,
    error,
    downloadname,
    downloadsize = 0,
    downloadspeed = 0,
    downloadcompletion = 0,
    disk_size = 0,
    disk_used = 0,
    show_desc_menu,
    search_query = '',
    all_categories = [],
    selected_category,
    possible_designs = [],
    downloads_queue = [],
  } = data;

  const [searchInput, setSearchInput] = useState(search_query);

  useEffect(() => {
    setSearchInput(search_query);
  }, [search_query]);

  const submitSearch = (query: string) => {
    const trimmed = query.trim();
    if (trimmed) {
      act('PRG_searchdesign', { query: trimmed });
    } else {
      act('PRG_clearsearch');
    }
  };

  return (
    <NtosWindow width={600} height={700}>
      <NtosWindow.Content>
        <Stack fill vertical>
          <Stack.Item>
            <Section>
              <Stack align="center" justify="space-between">
                <Stack.Item grow>
                  <Box fontSize="16px">Репозиторий NTNet</Box>
                  <Box mt="4px" color={server_online ? 'label' : 'bad'}>
                    {server_online ? 'Сервер на связи' : 'Сервер недоступен'}
                  </Box>
                </Stack.Item>
                <Stack.Item width="180px">
                  <Stack justify="space-between" mb="4px">
                    <Stack.Item color="label">Диск</Stack.Item>
                    <Stack.Item style={fileSizeStyle}>
                      {disk_used} / {disk_size} GQ
                    </Stack.Item>
                  </Stack>
                  <ProgressBar
                    empty
                    height="4px"
                    minHeight="4px"
                    style={{ display: 'block' }}
                    value={disk_used}
                    maxValue={Math.max(1, disk_size)}
                    color="var(--color-label)"
                  />
                </Stack.Item>
              </Stack>
            </Section>
          </Stack.Item>

          {Boolean(error) && (
            <Stack.Item>
              <NoticeBox danger>
                <Stack align="center">
                  <Stack.Item grow>{error}</Stack.Item>
                  <Stack.Item>
                    <Button onClick={() => act('PRG_reseterror')}>
                      Закрыть
                    </Button>
                  </Stack.Item>
                </Stack>
              </NoticeBox>
            </Stack.Item>
          )}

          {Boolean(downloadname) && (
            <Stack.Item>
              <Section>
                <Stack align="center" g="8px" mb="4px">
                  <Stack.Item color="label">Загрузка</Stack.Item>
                  <Stack.Item grow minWidth={0} style={nameStyle}>
                    {downloadname}
                  </Stack.Item>
                  <Stack.Item>
                    <Button
                      color="transparent"
                      onClick={() => act('PRG_abortdownload')}
                    >
                      Отменить
                    </Button>
                  </Stack.Item>
                </Stack>
                <ProgressBar
                  empty
                  height="8px"
                  minHeight="8px"
                  style={{ display: 'block' }}
                  value={downloadcompletion}
                  maxValue={Math.max(1, downloadsize)}
                />
                <Stack justify="space-between" mt="4px" color="label">
                  <Stack.Item style={fileSizeStyle}>
                    {downloadcompletion} / {downloadsize} GQ
                  </Stack.Item>
                  <Stack.Item style={fileSizeStyle}>
                    {downloadspeed} GQ/s
                  </Stack.Item>
                </Stack>
              </Section>
            </Stack.Item>
          )}

          {!server_online ? (
            <Stack.Item grow>
              <Section fill scrollable>
                <Box p="12px" maxWidth="420px" color="label">
                  Публичный сервер чертежей не отвечает. Обратитесь в научный
                  отдел для проверки оборудования.
                </Box>
              </Section>
            </Stack.Item>
          ) : (
            <>
              <Stack.Item>
                <Section>
                  <Stack align="center" wrap g="4px">
                    <Stack.Item grow basis="160px">
                      <Input
                        fluid
                        placeholder="Поиск по названию"
                        value={searchInput}
                        onInput={(_e, value) => setSearchInput(value)}
                        onChange={(_e, value) => submitSearch(value)}
                      />
                    </Stack.Item>
                    <Stack.Item>
                      <Button onClick={() => submitSearch(searchInput)}>
                        Найти
                      </Button>
                    </Stack.Item>
                    {Boolean(search_query || searchInput) && (
                      <Stack.Item>
                        <Button
                          color="transparent"
                          onClick={() => {
                            setSearchInput('');
                            act('PRG_clearsearch');
                          }}
                        >
                          Сбросить
                        </Button>
                      </Stack.Item>
                    )}
                    {!search_query && Boolean(selected_category) && (
                      <Stack.Item>
                        <Button
                          color="transparent"
                          tooltip="Скачать все чертежи категории"
                          onClick={() =>
                            act('PRG_downloadcategory', {
                              category: selected_category,
                            })
                          }
                        >
                          Скачать всё
                        </Button>
                      </Stack.Item>
                    )}
                    <Stack.Item>
                      <Button
                        color="transparent"
                        onClick={() => act('show_desc_menu')}
                      >
                        {show_desc_menu
                          ? 'Скрыть описания'
                          : 'Показать описания'}
                      </Button>
                    </Stack.Item>
                  </Stack>
                </Section>
              </Stack.Item>

              {!search_query && all_categories.length > 0 && (
                <Stack.Item>
                  <Tabs
                    style={{
                      flexWrap: 'wrap',
                      maxHeight: '96px',
                      overflowY: 'auto',
                    }}
                  >
                    {all_categories.map((category) => (
                      <Tabs.Tab
                        key={category}
                        selected={selected_category === category}
                        onClick={() => act('select_category', { category })}
                      >
                        {category}
                      </Tabs.Tab>
                    ))}
                  </Tabs>
                </Stack.Item>
              )}

              <Stack.Item grow minHeight={0}>
                <Section fill scrollable>
                  {possible_designs.length > 0 ? (
                    possible_designs.map((design, index) => (
                      <Stack
                        key={design.design_ref}
                        align="center"
                        g="12px"
                        py="4px"
                        minHeight="32px"
                        style={{ borderTop: index ? rowDivider : undefined }}
                      >
                        <Stack.Item grow minWidth={0} style={nameStyle}>
                          <Box>{design.name}</Box>
                          {Boolean(design.banned) && (
                            <Box color="bad" mt="4px">
                              Запрещён
                            </Box>
                          )}
                          {Boolean(show_desc_menu && design.desc) && (
                            <Box color="label" mt="4px">
                              {design.desc}
                            </Box>
                          )}
                        </Stack.Item>
                        <Stack.Item
                          color="label"
                          textAlign="right"
                          style={fileSizeStyle}
                        >
                          {design.size} GQ
                        </Stack.Item>
                        <Stack.Item>
                          <Button
                            color="transparent"
                            disabled={Boolean(design.banned)}
                            tooltip={
                              design.banned ? 'Чертёж запрещён' : design.name
                            }
                            onClick={() =>
                              act('PRG_downloadfile', {
                                design_ref: design.design_ref,
                              })
                            }
                          >
                            Скачать
                          </Button>
                        </Stack.Item>
                      </Stack>
                    ))
                  ) : (
                    <Box p="8px" color="label" style={nameStyle}>
                      {search_query
                        ? `По запросу «${search_query}» ничего не найдено`
                        : selected_category
                          ? `В категории «${selected_category}» нет чертежей`
                          : 'Выберите категорию или найдите чертёж по названию'}
                    </Box>
                  )}
                </Section>
              </Stack.Item>
            </>
          )}

          {downloads_queue.length > 0 && (
            <Stack.Item>
              <Section title={`Очередь загрузки (${downloads_queue.length})`}>
                <Box maxHeight="96px" style={{ overflowY: 'auto' }}>
                  {downloads_queue.map((item, index) => (
                    <Stack
                      key={item.path}
                      align="center"
                      g="12px"
                      minHeight="28px"
                      style={{ borderTop: index ? rowDivider : undefined }}
                    >
                      <Stack.Item grow minWidth={0} style={nameStyle}>
                        {item.name}
                      </Stack.Item>
                      <Stack.Item>
                        <Button
                          color="transparent"
                          tooltip={`Убрать из очереди: ${item.name}`}
                          onClick={() =>
                            act('PRG_removequeued', { design_ref: item.path })
                          }
                        >
                          Убрать
                        </Button>
                      </Stack.Item>
                    </Stack>
                  ))}
                </Box>
              </Section>
            </Stack.Item>
          )}
        </Stack>
      </NtosWindow.Content>
    </NtosWindow>
  );
};
