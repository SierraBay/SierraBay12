import {
  Box,
  Button,
  Icon,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { classes } from 'tgui-core/react';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';
import {
  catalogChoices,
  labResultText,
  SlimMeter,
  StatusPill,
} from './primitives';

const SPECTRAL_COLORS: Record<string, string> = {
  red: '#d9534f',
  green: '#4caf50',
  blue: '#3b82f6',
  yellow: '#eab308',
};

const AnalyzerPanel = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const analyzer = data.destroy_data;
  const hasItem = !!analyzer?.has_item;
  const canExtract = !!data.has_disk && !data.disk_read_only;
  const statusTone = !analyzer ? 'bad' : hasItem ? 'good' : 'muted';
  const statusLabel = !analyzer ? 'Offline' : hasItem ? 'Loaded' : 'Standby';

  return (
    <Section
      title="Destructive analyzer"
      buttons={<StatusPill tone={statusTone} label={statusLabel} />}
    >
      <div className="DesignConsole__analyzerBay">
        {hasItem ? (
          <Stack vertical g={0.75}>
            <Stack.Item>
              <Stack align="center" justify="space-between" g={0.75}>
                <Stack.Item grow minWidth={0}>
                  <Box
                    bold
                    fontSize={1.08}
                    style={{ overflowWrap: 'anywhere' }}
                  >
                    {sanitizeText(analyzer.item_name ?? '')}
                  </Box>
                </Stack.Item>
                <Stack.Item>
                  <Button icon="eject" onClick={() => act('eject_item')}>
                    Eject item
                  </Button>
                </Stack.Item>
              </Stack>
            </Stack.Item>

            {!!analyzer.tech_data?.length && (
              <Stack.Item>
                <div className="DesignConsole__chipRow">
                  {analyzer.tech_data.map(({ id, name, level }) => (
                    <span key={id} className="DesignConsole__techChip">
                      <span className="DesignConsole__key">
                        {sanitizeText(name)}
                      </span>
                      <span className="DesignConsole__chipLevel DesignConsole__num">
                        {level}
                      </span>
                    </span>
                  ))}
                </div>
              </Stack.Item>
            )}

            <Stack.Item>
              <Stack g={0.5} wrap>
                <Stack.Item>
                  <Button
                    icon="save"
                    disabled={!canExtract}
                    tooltip={
                      !data.has_disk
                        ? 'Insert a writable disk first'
                        : data.disk_read_only
                          ? 'Inserted disk is read-only'
                          : undefined
                    }
                    onClick={() => act('extract_design')}
                  >
                    Extract design
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button
                    icon="wave-square"
                    disabled={!analyzer.can_spectral || !!data.spectral_active}
                    tooltip={
                      !analyzer.can_spectral
                        ? 'Item type already spectrally analyzed'
                        : undefined
                    }
                    onClick={() => act('start_spectral')}
                  >
                    Spectral analysis
                  </Button>
                </Stack.Item>
                <Stack.Item>
                  <Button.Confirm
                    icon="radiation"
                    color="bad"
                    confirmContent="Destroy item?"
                    onClick={() => act('deconstruct')}
                  >
                    Deconstruct
                  </Button.Confirm>
                </Stack.Item>
              </Stack>
            </Stack.Item>

            {!canExtract && (
              <Stack.Item>
                <Box color="label" fontSize={0.9}>
                  <Icon name="circle-info" mr={0.5} />
                  {!data.has_disk
                    ? 'Extract requires a data disk.'
                    : 'Extract disabled: disk is read-only.'}
                </Box>
              </Stack.Item>
            )}
          </Stack>
        ) : (
          <div className="DesignConsole__emptySlot DesignConsole__emptySlot--tall">
            <Icon
              name={analyzer ? 'microscope' : 'plug-circle-xmark'}
              mr={0.75}
            />
            <span>{analyzer ? 'No item loaded' : 'Analyzer unavailable'}</span>
          </div>
        )}
      </div>

      {!!data.spectral_active && (
        <div className="DesignConsole__spectralPanel">
          <Stack align="center" justify="space-between" g={0.5} mb={0.75}>
            <Stack.Item>
              <Box bold>
                Step {data.spectral_index ?? 0}/{data.spectral_total ?? 0} ·{' '}
                {data.spectral_phase === 'input'
                  ? 'Repeat the sequence'
                  : 'Watch the sequence'}
              </Box>
            </Stack.Item>
            <Stack.Item>
              <Button icon="ban" onClick={() => act('cancel_spectral')}>
                Cancel
              </Button>
            </Stack.Item>
          </Stack>

          {(data.spectral_total ?? 0) > 0 && (
            <Box mb={0.75}>
              <ProgressBar
                value={data.spectral_index ?? 0}
                minValue={0}
                maxValue={data.spectral_total ?? 1}
                color={data.spectral_phase === 'input' ? 'good' : 'average'}
              />
            </Box>
          )}

          {data.spectral_phase === 'playback' && data.spectral_flash && (
            <div
              className="DesignConsole__flashBanner"
              style={{
                borderColor:
                  SPECTRAL_COLORS[data.spectral_flash] ??
                  'var(--color-primary)',
              }}
            >
              <span
                className="DesignConsole__swatch"
                style={{
                  backgroundColor:
                    SPECTRAL_COLORS[data.spectral_flash] ??
                    'var(--color-primary)',
                }}
              />
              <span>{sanitizeText(data.spectral_flash, []).toUpperCase()}</span>
            </div>
          )}

          <div className="DesignConsole__spectralPads">
            {(['red', 'green', 'blue', 'yellow'] as const).map((value) => (
              <Button
                key={value}
                className={classes([
                  'DesignConsole__pad',
                  `is-${value}`,
                  value === data.spectral_flash && 'is-lit',
                ])}
                selected={value === data.spectral_flash}
                disabled={data.spectral_phase !== 'input'}
                onClick={() => act('spectral_choice', { value })}
              >
                <span
                  className="DesignConsole__swatch"
                  style={{ backgroundColor: SPECTRAL_COLORS[value] }}
                />
                <span className="DesignConsole__padLabel">{value}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {!!data.spectral_result_text && (
        <div className="DesignConsole__resultBox">
          <Box
            preserveWhitespace
            style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
          >
            {labResultText(data.spectral_result_text)}
          </Box>
          <Button icon="times" onClick={() => act('clear_spectral')}>
            Dismiss
          </Button>
        </div>
      )}
    </Section>
  );
};

const ResearchReportPanel = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  if (!data.report_tech_data) return null;

  const rows = data.report_tech_data;
  const totalNew = rows.reduce((sum, row) => sum + (row.new_levels || 0), 0);
  const currency = sanitizeText(data.currency_short);

  return (
    <Section
      title="Research report"
      buttons={
        <Stack g={0.5} align="center">
          <Stack.Item>
            <StatusPill
              tone={totalNew > 0 ? 'good' : 'muted'}
              label={`+${totalNew} new`}
            />
          </Stack.Item>
          <Stack.Item>
            <Button onClick={() => act('toggle_report_collapse')}>
              {data.report_collapsed ? 'Expand' : 'Collapse'}
            </Button>
          </Stack.Item>
        </Stack>
      }
    >
      {!data.report_collapsed && (
        <Stack vertical g={0.75}>
          <Stack.Item>
            {rows.length ? (
              <Table className="DesignConsole__table">
                <Table.Row header>
                  <Table.Cell>Technology</Table.Cell>
                  <Table.Cell textAlign="right">Level</Table.Cell>
                  <Table.Cell textAlign="right">Compiled</Table.Cell>
                  <Table.Cell textAlign="right">New</Table.Cell>
                  <Table.Cell textAlign="right">Value</Table.Cell>
                </Table.Row>
                {rows.map(({ name, level, compiled, new_levels, value }) => (
                  <Table.Row key={name} className="candystripe">
                    <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                      {sanitizeText(name)}
                    </Table.Cell>
                    <Table.Cell
                      textAlign="right"
                      className="DesignConsole__num"
                    >
                      {level}
                    </Table.Cell>
                    <Table.Cell
                      textAlign="right"
                      className="DesignConsole__num"
                    >
                      {compiled}
                    </Table.Cell>
                    <Table.Cell
                      textAlign="right"
                      className="DesignConsole__num"
                      color={new_levels ? 'good' : 'label'}
                      bold={!!new_levels}
                    >
                      {new_levels ? `+${new_levels}` : 0}
                    </Table.Cell>
                    <Table.Cell
                      textAlign="right"
                      className="DesignConsole__num"
                    >
                      {value * 15} {currency}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            ) : (
              <div className="DesignConsole__emptySlot">
                No deconstruction data.
              </div>
            )}
          </Stack.Item>
          <Stack.Item>
            <Stack align="center" justify="space-between" g={0.75} wrap>
              <Stack.Item>
                <Box color="label" fontSize={0.9}>
                  {data.can_compile
                    ? 'Ready to print a research report disk.'
                    : 'Deconstruct higher-level items to collect new data.'}
                </Box>
              </Stack.Item>
              <Stack.Item>
                <Button
                  icon="file-export"
                  disabled={!data.can_compile}
                  color={data.can_compile ? 'good' : undefined}
                  onClick={() => act('compile_report')}
                >
                  Compile report ({data.report_value})
                </Button>
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      )}
    </Section>
  );
};

const ArtifactCatalogPanel = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const step = data.catalog_step ?? 0;
  if (
    !data.catalog_active &&
    !data.catalog_files?.length &&
    !data.catalog_result_text
  ) {
    return null;
  }

  return (
    <Section
      title="Artifact catalog"
      buttons={
        data.catalog_active ? (
          <StatusPill tone="info" label={`Step ${step}/3`} />
        ) : undefined
      }
    >
      {data.catalog_active ? (
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Box bold>{sanitizeText(data.catalog_step_name ?? '')}</Box>
            <Box color="label" mt={0.25}>
              {sanitizeText(data.catalog_step_hint ?? '', [])}
            </Box>
          </Stack.Item>
          <Stack.Item>
            <Stack g={0.5} wrap>
              {catalogChoices[step - 1]?.map((name, index) => (
                <Stack.Item key={name}>
                  <Button
                    onClick={() =>
                      act('catalog_choice', {
                        value:
                          step === 3
                            ? ['short', 'medium', 'long'][index]
                            : String(index),
                      })
                    }
                  >
                    {name}
                  </Button>
                </Stack.Item>
              ))}
              <Stack.Item>
                <Button icon="ban" onClick={() => act('cancel_catalog')}>
                  Cancel
                </Button>
              </Stack.Item>
            </Stack>
          </Stack.Item>
        </Stack>
      ) : (
        <Stack vertical g={0.5}>
          {data.catalog_files?.map((file) => (
            <Stack.Item key={file.ref}>
              <Stack align="center" g={0.75}>
                <Stack.Item>
                  <Button
                    icon="book-open"
                    onClick={() => act('start_catalog', { value: file.ref })}
                  >
                    Catalog
                  </Button>
                </Stack.Item>
                <Stack.Item grow minWidth={0}>
                  <Box style={{ overflowWrap: 'anywhere' }}>
                    {sanitizeText(file.name)}
                  </Box>
                </Stack.Item>
              </Stack>
            </Stack.Item>
          ))}
        </Stack>
      )}
      {!!data.catalog_result_text && (
        <div className="DesignConsole__resultBox">
          <Box
            preserveWhitespace
            style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
          >
            {labResultText(data.catalog_result_text)}
          </Box>
          <Button icon="times" onClick={() => act('clear_catalog')}>
            Dismiss
          </Button>
        </div>
      )}
    </Section>
  );
};

const TechLevelsPanel = () => {
  const { data } = useBackend<NtosDesignConsoleData>();
  const trees = data.tech_trees ?? [];

  return (
    <Section
      title="Tech levels"
      buttons={
        trees.length ? (
          <StatusPill tone="info" label={`${trees.length} trees`} />
        ) : undefined
      }
    >
      {!trees.length ? (
        <div className="DesignConsole__emptySlot">
          {data.has_server
            ? 'No technology telemetry reported.'
            : 'Connect to an R&D server to read tech levels.'}
        </div>
      ) : (
        <div className="DesignConsole__meterList">
          {trees.map((tech) => {
            const label = sanitizeText(tech.shortname || tech.name, []);
            const max = tech.maxlevel || 0;
            const maxed = max > 0 && tech.level >= max;
            const tone = maxed ? 'good' : tech.level > 0 ? 'info' : 'bad';
            return (
              <div key={tech.id} className="DesignConsole__meterRow">
                <span className="DesignConsole__meterLabel" title={tech.name}>
                  {label}
                </span>
                <div className="DesignConsole__meterBar">
                  {max > 0 ? (
                    <Stack align="center" g={0.5}>
                      <Stack.Item grow minWidth={0}>
                        <SlimMeter value={tech.level} max={max} tone={tone} />
                      </Stack.Item>
                      <Stack.Item>
                        <span className="DesignConsole__meterReadout DesignConsole__num">
                          {tech.level}/{max}
                        </span>
                      </Stack.Item>
                    </Stack>
                  ) : (
                    <span className="DesignConsole__num">{tech.level}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Section>
  );
};

const LabControlsPanel = () => {
  const { act, data } = useBackend<NtosDesignConsoleData>();
  const deviceLinks = [
    {
      value: 'destroy',
      name: 'Analyzer',
      icon: 'microscope',
      enabled: !!data.has_dest_analyzer,
    },
    {
      value: 'lathe',
      name: 'Protolathe',
      icon: 'industry',
      enabled: !!data.has_protolathe,
    },
    {
      value: 'imprinter',
      name: 'Circuit imprinter',
      icon: 'microchip',
      enabled: !!data.has_circuit_imprinter,
    },
  ];
  const stations = [
    {
      label: 'Robofabricator',
      screen: 'robotics_fabricator',
      icon: 'robot',
      online: !!data.has_robotics_fab,
    },
    {
      label: 'Mech fabricator',
      screen: 'mech_fabricator',
      icon: 'cogs',
      online: !!data.has_mech_fab,
    },
    {
      label: 'Circuit imprinter',
      screen: 'circuit_imprinter',
      icon: 'microchip',
      online: !!data.has_circuit_imprinter,
    },
    {
      label: 'Analyzer',
      screen: null,
      icon: 'microscope',
      online: !!data.has_dest_analyzer,
    },
  ];

  return (
    <Section
      title="Lab equipment"
      buttons={
        <Stack g={0.5}>
          <Stack.Item>
            <Button
              icon="sliders"
              selected={!!data.show_settings}
              onClick={() => act('toggle_settings')}
            >
              Settings
            </Button>
          </Stack.Item>
          <Stack.Item>
            <Button
              icon="link"
              selected={!!data.show_link_menu}
              onClick={() => act('toggle_link_menu')}
            >
              Devices
            </Button>
          </Stack.Item>
        </Stack>
      }
    >
      <div className="DesignConsole__stationList">
        {stations.map((station) => (
          <div key={station.label} className="DesignConsole__stationRow">
            <div className="DesignConsole__stationName">
              <Icon name={station.icon} mr={0.5} />
              <span>{station.label}</span>
            </div>
            <div className="DesignConsole__stationActions">
              <StatusPill
                tone={station.online ? 'good' : 'muted'}
                label={station.online ? 'Online' : 'Offline'}
              />
              {station.screen && (
                <Button
                  disabled={!station.online}
                  onClick={() => act('go_screen', { value: station.screen })}
                >
                  Open
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {!!data.show_settings && (
        <div className="DesignConsole__drawer">
          <div className="DesignConsole__microLabel">Console settings</div>
          <Stack g={0.5} wrap mt={0.5}>
            <Stack.Item>
              <Button icon="lock" onClick={() => act('lock')}>
                Lock console
              </Button>
            </Stack.Item>
            <Stack.Item>
              <Button
                icon="rotate-left"
                color="average"
                onClick={() => act('reset')}
              >
                Reset database
              </Button>
            </Stack.Item>
          </Stack>
        </div>
      )}

      {!!data.show_link_menu && (
        <div className="DesignConsole__drawer">
          <div className="DesignConsole__microLabel">Device links</div>
          <Stack g={0.5} wrap mt={0.5}>
            <Stack.Item>
              <Button icon="link" onClick={() => act('find_device')}>
                Reconnect devices
              </Button>
            </Stack.Item>
            {deviceLinks.map(({ value, name, icon, enabled }) => (
              <Stack.Item key={value}>
                <Button
                  icon={icon}
                  disabled={!enabled}
                  onClick={() => act('disconnect', { value })}
                >
                  Disconnect {name}
                </Button>
              </Stack.Item>
            ))}
          </Stack>
        </div>
      )}
    </Section>
  );
};

export const LabView = () => {
  const { data } = useBackend<NtosDesignConsoleData>();
  const onlineCount = [
    data.has_dest_analyzer,
    data.has_robotics_fab,
    data.has_mech_fab,
    data.has_circuit_imprinter,
  ].filter(Boolean).length;

  return (
    <Stack vertical fill g={0.75}>
      <Stack.Item>
        <div className="DesignConsole__strip">
          <div className="DesignConsole__kpi">
            <span className="DesignConsole__microLabel">Lab link</span>
            <span className="DesignConsole__kpiValue DesignConsole__num">
              {onlineCount}/4 online
            </span>
          </div>
          <div className="DesignConsole__kpi">
            <span className="DesignConsole__microLabel">Analyzer</span>
            <span className="DesignConsole__kpiValue">
              {!data.destroy_data
                ? 'Offline'
                : data.destroy_data.has_item
                  ? 'Item loaded'
                  : 'Ready'}
            </span>
          </div>
          <div className="DesignConsole__kpi">
            <span className="DesignConsole__microLabel">Report yield</span>
            <span className="DesignConsole__kpiValue DesignConsole__num">
              {data.report_value ?? 0} {sanitizeText(data.currency_short)}
            </span>
          </div>
          <div className="DesignConsole__kpi">
            <span className="DesignConsole__microLabel">Tech trees</span>
            <span className="DesignConsole__kpiValue DesignConsole__num">
              {data.tech_trees?.length ?? 0}
            </span>
          </div>
        </div>
      </Stack.Item>

      <Stack.Item grow minHeight={0}>
        <div className="DesignConsole__labGrid">
          <div className="DesignConsole__scrollCol">
            <Stack vertical g={0.75}>
              <Stack.Item>
                <AnalyzerPanel />
              </Stack.Item>
              <Stack.Item>
                <ResearchReportPanel />
              </Stack.Item>
              <Stack.Item>
                <ArtifactCatalogPanel />
              </Stack.Item>
            </Stack>
          </div>
          <div className="DesignConsole__scrollCol">
            <Stack vertical g={0.75}>
              <Stack.Item>
                <TechLevelsPanel />
              </Stack.Item>
              <Stack.Item>
                <LabControlsPanel />
              </Stack.Item>
            </Stack>
          </div>
        </div>
      </Stack.Item>
    </Stack>
  );
};
