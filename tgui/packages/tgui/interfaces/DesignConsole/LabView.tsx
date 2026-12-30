import {
  Box,
  Button,
  Divider,
  ProgressBar,
  Section,
  Stack,
  Table,
} from 'tgui-core/components';
import { classes } from 'tgui-core/react';

import { useBackend } from '../../backend';
import { sanitizeText } from '../../sanitize';
import type { NtosDesignConsoleData } from '../NtosDesignConsole';
import { catalogChoices, labResultText } from './primitives';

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

  return (
    <Section
      title="Destructive analyzer"
      buttons={
        <Box
          color={!analyzer ? 'bad' : hasItem ? 'good' : 'label'}
          bold={hasItem || !analyzer}
        >
          {!analyzer ? 'Offline' : hasItem ? 'Loaded' : 'Ready'}
        </Box>
      }
    >
      {hasItem ? (
        <Stack vertical g={0.75}>
          <Stack.Item>
            <Stack align="center" justify="space-between" g={0.75}>
              <Stack.Item grow minWidth={0}>
                <Box bold style={{ overflowWrap: 'anywhere' }}>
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
              <Box color="label">
                {analyzer.tech_data
                  .map(({ name, level }) => `${sanitizeText(name)} ${level}`)
                  .join(' · ')}
              </Box>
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
              <Box color="label" fontSize="11px">
                {!data.has_disk
                  ? 'Extract requires a data disk.'
                  : 'Extract disabled: disk is read-only.'}
              </Box>
            </Stack.Item>
          )}
        </Stack>
      ) : (
        <Box color="label" italic py={0.75}>
          {analyzer ? 'No item loaded.' : 'Analyzer unavailable.'}
        </Box>
      )}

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
                <span>{value}</span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {!!data.spectral_result_text && (
        <Box mt={0.75} className="DesignConsole__resultBox">
          <Box
            preserveWhitespace
            style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
          >
            {labResultText(data.spectral_result_text)}
          </Box>
          <Button icon="times" onClick={() => act('clear_spectral')}>
            Dismiss
          </Button>
        </Box>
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
        <Stack g={0.75} align="center">
          {totalNew > 0 && (
            <Stack.Item>
              <Box color="good" bold>
                +{totalNew} new
              </Box>
            </Stack.Item>
          )}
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
              <Table>
                <Table.Row header>
                  <Table.Cell>Technology</Table.Cell>
                  <Table.Cell textAlign="right">Lvl</Table.Cell>
                  <Table.Cell textAlign="right">Comp.</Table.Cell>
                  <Table.Cell textAlign="right">New</Table.Cell>
                  <Table.Cell textAlign="right">Value</Table.Cell>
                </Table.Row>
                {rows.map(({ name, level, compiled, new_levels, value }) => (
                  <Table.Row key={name} className="candystripe">
                    <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                      {sanitizeText(name)}
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      {level}
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      {compiled}
                    </Table.Cell>
                    <Table.Cell
                      collapsing
                      textAlign="right"
                      color={new_levels ? 'good' : 'label'}
                      bold={!!new_levels}
                    >
                      {new_levels ? `+${new_levels}` : 0}
                    </Table.Cell>
                    <Table.Cell collapsing textAlign="right">
                      {value * 15} {currency}
                    </Table.Cell>
                  </Table.Row>
                ))}
              </Table>
            ) : (
              <Box color="label" italic>
                No deconstruction data.
              </Box>
            )}
          </Stack.Item>
          <Stack.Item>
            <Stack align="center" justify="space-between" g={0.75} wrap>
              <Stack.Item>
                <Box color="label" fontSize="11px">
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
                  Compile report ({data.report_value ?? 0})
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
          <Box color="label">Step {step}/3</Box>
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
        <Table>
          {data.catalog_files?.map((file) => (
            <Table.Row key={file.ref} className="candystripe">
              <Table.Cell collapsing>
                <Button
                  icon="book-open"
                  onClick={() => act('start_catalog', { value: file.ref })}
                >
                  Catalog
                </Button>
              </Table.Cell>
              <Table.Cell style={{ overflowWrap: 'anywhere' }}>
                {sanitizeText(file.name)}
              </Table.Cell>
            </Table.Row>
          ))}
        </Table>
      )}
      {!!data.catalog_result_text && (
        <Box mt={0.75} className="DesignConsole__resultBox">
          <Box
            preserveWhitespace
            style={{ flex: 1, minWidth: 0, overflowWrap: 'anywhere' }}
          >
            {labResultText(data.catalog_result_text)}
          </Box>
          <Button icon="times" onClick={() => act('clear_catalog')}>
            Dismiss
          </Button>
        </Box>
      )}
    </Section>
  );
};

const TechLevelsPanel = () => {
  const { data } = useBackend<NtosDesignConsoleData>();
  const trees = data.tech_trees ?? [];

  return (
    <Section title={trees.length ? `Tech levels (${trees.length})` : 'Tech levels'}>
      {!trees.length ? (
        <Box color="label" italic>
          {data.has_server
            ? 'No technology telemetry reported.'
            : 'Connect to an R&D server to read tech levels.'}
        </Box>
      ) : (
        <Table>
          {trees.map((tech) => {
            const label = sanitizeText(tech.shortname || tech.name, []);
            const max = tech.maxlevel || 0;
            const maxed = max > 0 && tech.level >= max;
            const barColor = maxed
              ? 'good'
              : tech.level > 0
                ? undefined
                : 'bad';
            return (
              <Table.Row key={tech.id} className="candystripe">
                <Table.Cell collapsing pr={1}>
                  <span title={tech.name}>{label}</span>
                </Table.Cell>
                <Table.Cell>
                  {max > 0 ? (
                    <ProgressBar
                      value={tech.level}
                      minValue={0}
                      maxValue={max}
                      color={barColor}
                    />
                  ) : (
                    <Box color="label" fontSize="11px">
                      —
                    </Box>
                  )}
                </Table.Cell>
                <Table.Cell collapsing pl={1} textAlign="right" bold>
                  {max > 0 ? `${tech.level}/${max}` : tech.level}
                </Table.Cell>
              </Table.Row>
            );
          })}
        </Table>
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
      online: !!data.has_robotics_fab,
    },
    {
      label: 'Mech fabricator',
      screen: 'mech_fabricator',
      online: !!data.has_mech_fab,
    },
    {
      label: 'Circuit imprinter',
      screen: 'circuit_imprinter',
      online: !!data.has_circuit_imprinter,
    },
    {
      label: 'Analyzer',
      screen: null,
      online: !!data.has_dest_analyzer,
    },
  ];

  return (
    <Section
      title="Lab equipment"
      buttons={
        <Stack g={0.4}>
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
      <Table>
        {stations.map((station) => (
          <Table.Row key={station.label} className="candystripe">
            <Table.Cell>{station.label}</Table.Cell>
            <Table.Cell
              collapsing
              textAlign="right"
              pr={1}
              color={station.online ? 'good' : 'bad'}
              bold={station.online}
            >
              {station.online ? 'Online' : 'Offline'}
            </Table.Cell>
            <Table.Cell collapsing textAlign="right">
              {station.screen && (
                <Button
                  disabled={!station.online}
                  onClick={() => act('go_screen', { value: station.screen })}
                >
                  Open
                </Button>
              )}
            </Table.Cell>
          </Table.Row>
        ))}
      </Table>

      {!!data.show_settings && (
        <>
          <Divider />
          <Box color="label" mb={0.5} fontSize="11px">
            Console settings
          </Box>
          <Stack g={0.5} wrap>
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
        </>
      )}

      {!!data.show_link_menu && (
        <>
          <Divider />
          <Box color="label" mb={0.5} fontSize="11px">
            Device links
          </Box>
          <Stack g={0.5} wrap>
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
        </>
      )}
    </Section>
  );
};

export const LabView = () => (
  <Stack fill g={0.75}>
    <Stack.Item grow basis={0} minWidth={0} minHeight={0}>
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
    </Stack.Item>
    <Stack.Item grow basis={0} minWidth="320px" minHeight={0}>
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
    </Stack.Item>
  </Stack>
);
